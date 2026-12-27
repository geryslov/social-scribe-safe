import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const LINKEDIN_CLIENT_ID = Deno.env.get('LINKEDIN_CLIENT_ID')!;
const LINKEDIN_CLIENT_SECRET = Deno.env.get('LINKEDIN_CLIENT_SECRET')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

/** publish-scheduled-posts calls with the service key; a person needs a publishing role in every workspace involved. */
async function mayPublish(authorization: string, workspaceIds: (string | null)[]): Promise<boolean> {
  if (authorization === `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`) return true;
  if (!authorization) return false;
  const caller = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: authorization } } });
  for (const id of new Set(workspaceIds)) {
    const { data, error } = await caller.rpc('user_can_publish_linkedin', { _workspace_id: id });
    if (error) console.error('Permission check failed:', error);
    if (data !== true) return false;
  }
  return true;
}

interface PublisherTokenData {
  id: string;
  linkedin_access_token: string;
  linkedin_refresh_token: string | null;
  linkedin_token_expires_at: string;
}

async function refreshTokenIfNeeded(publisherData: PublisherTokenData): Promise<string> {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const expiresAt = new Date(publisherData.linkedin_token_expires_at);
  const now = new Date();
  
  if (expiresAt.getTime() - now.getTime() > 5 * 60 * 1000) {
    return publisherData.linkedin_access_token;
  }

  if (!publisherData.linkedin_refresh_token) {
    throw new Error('Token expired and no refresh token available');
  }

  console.log('Refreshing LinkedIn access token...');

  const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: publisherData.linkedin_refresh_token,
      client_id: LINKEDIN_CLIENT_ID,
      client_secret: LINKEDIN_CLIENT_SECRET,
    }),
  });

  if (!tokenResponse.ok) {
    const errorText = await tokenResponse.text();
    console.error('Token refresh failed:', errorText);
    await supabase.from('publishers').update({ linkedin_connected: false } as Record<string, unknown>).eq('id', publisherData.id);
    throw new Error('Token refresh failed, please reconnect LinkedIn');
  }

  const tokenData = await tokenResponse.json();
  const newExpiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

  await supabase.from('publisher_tokens').upsert({
    publisher_id: publisherData.id,
    linkedin_access_token: tokenData.access_token,
    linkedin_refresh_token: tokenData.refresh_token || publisherData.linkedin_refresh_token,
    linkedin_token_expires_at: newExpiresAt,
  } as Record<string, unknown>, { onConflict: 'publisher_id' });

  return tokenData.access_token;
}

async function uploadImageToLinkedIn(accessToken: string, personUrn: string, mediaUrl: string): Promise<string> {
  // 1. Register upload
  const registerResponse = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': '202401',
    },
    body: JSON.stringify({
      registerUploadRequest: {
        recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
        owner: personUrn,
        serviceRelationships: [{
          relationshipType: 'OWNER',
          identifier: 'urn:li:userGeneratedContent',
        }],
      },
    }),
  });

  if (!registerResponse.ok) {
    const errText = await registerResponse.text();
    console.error('Register upload failed:', errText);
    throw new Error('Failed to register image upload with LinkedIn');
  }

  const registerData = await registerResponse.json();
  const uploadUrl = registerData.value.uploadMechanism['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'].uploadUrl;
  const asset = registerData.value.asset;

  // 2. Download the file from storage
  console.log('Downloading media from:', mediaUrl);
  const fileResponse = await fetch(mediaUrl);
  if (!fileResponse.ok) throw new Error('Failed to download media file from storage');
  const fileBuffer = await fileResponse.arrayBuffer();

  // 3. Upload binary to LinkedIn
  const uploadResponse = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/octet-stream',
    },
    body: fileBuffer,
  });

  if (!uploadResponse.ok) {
    const errText = await uploadResponse.text();
    console.error('Image upload to LinkedIn failed:', errText);
    throw new Error('Failed to upload image to LinkedIn');
  }

  console.log('Image uploaded to LinkedIn, asset:', asset);
  return asset;
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

/**
 * Plain text as LinkedIn's Posts API wants it. An unescaped reserved character can cut the
 * post short without an error. A # that starts a word stays bare, so it is still a hashtag.
 */
const escapeCommentary = (text: string) =>
  text.replace(/[\\|{}@[\]()<>*_~]|(?<=[\p{L}\p{N}_/])#|#(?!\p{N}*\p{L})/gu, '\\$&');

/** Edits the text of a post ThoughtOS published, or deletes it from LinkedIn. The row and its results stay. */
async function changePublished(req: Request, body: Record<string, unknown>): Promise<Response> {
  const { action, postId } = body;
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if ((action !== 'edit' && action !== 'delete') || !postId) return json(400, { error: 'Unknown request' });
  if (action === 'edit' && !text) return json(400, { error: 'The post needs some text' });
  if (text.length > 3000) return json(400, { error: 'LinkedIn allows up to 3,000 characters' });

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const authorization = req.headers.get('Authorization') ?? '';
  // A signed-in person only: nothing automatic changes a live post.
  const { data: auth } = await supabase.auth.getUser(authorization.replace(/^Bearer /, ''));
  const user = auth?.user;

  const { data: post } = await supabase
    .from('posts')
    .select('id, workspace_id, publisher_name, content, status, publish_method, linkedin_post_urn, linkedin_deleted_at')
    .eq('id', postId)
    .maybeSingle();
  if (!user || !post || !(await mayPublish(authorization, [post.workspace_id]))) {
    return json(403, { error: 'You are not allowed to change this post' });
  }
  if (post.linkedin_deleted_at) return json(409, { error: 'This post was already deleted from LinkedIn. Refresh the page.' });
  const urn = post.linkedin_post_urn ?? '';
  if (post.publish_method !== 'linkedin_api' || !/^urn:li:(share|ugcPost):\d+$/.test(urn)) {
    return json(400, { error: 'Only posts published through ThoughtOS can be changed' });
  }
  if (action === 'edit' && body.previousText !== post.content) {
    return json(409, { error: 'This post changed since you opened it. Copy your text, then refresh the page.' });
  }

  // Posts keep the writer's name, not an id.
  const { data: writers } = await supabase
    .from('publishers')
    .select('id, linkedin_connected')
    .eq('workspace_id', post.workspace_id)
    .eq('name', post.publisher_name);
  if (writers?.length !== 1) return json(400, { error: `ThoughtOS cannot tell which writer is ${post.publisher_name}` });
  const { data: tokens } = await supabase
    .from('publisher_tokens')
    .select('linkedin_access_token, linkedin_refresh_token, linkedin_token_expires_at')
    .eq('publisher_id', writers[0].id)
    .maybeSingle();
  const reconnect = () => json(400, { error: `${post.publisher_name} needs to connect LinkedIn again in ThoughtOS` });
  if (!writers[0].linkedin_connected || !tokens?.linkedin_access_token) return reconnect();
  let accessToken: string;
  try {
    accessToken = await refreshTokenIfNeeded({ id: writers[0].id, ...tokens });
  } catch (error) {
    console.error('No usable token:', error);
    return reconnect();
  }

  const id = encodeURIComponent(urn);
  const headers = { 'Authorization': `Bearer ${accessToken}`, 'X-Restli-Protocol-Version': '2.0.0' };
  const versioned = { ...headers, 'LinkedIn-Version': '202610' };
  let response: Response;
  let gone = false;
  try {
    if (action === 'edit') {
      response = await fetch(`https://api.linkedin.com/rest/posts/${id}`, {
        method: 'POST',
        headers: { ...versioned, 'X-RestLi-Method': 'PARTIAL_UPDATE', 'Content-Type': 'application/json' },
        body: JSON.stringify({ patch: { $set: { commentary: escapeCommentary(text) } } }),
      });
    } else {
      response = await fetch(`https://api.linkedin.com/rest/posts/${id}`, { method: 'DELETE', headers: { ...versioned, 'X-RestLi-Method': 'DELETE' } });
      // These posts were created through /v2/ugcPosts, and some of those can only be deleted there.
      if ([400, 403, 404, 422].includes(response.status)) {
        console.error('Posts API refused the delete:', response.status, await response.clone().text());
        const older = await fetch(`https://api.linkedin.com/v2/ugcPosts/${id}`, { method: 'DELETE', headers });
        // Already deleted is the result that was asked for, but only when both APIs say so.
        gone = response.status === 404 && older.status === 404;
        response = older;
      }
    }
  } catch (error) {
    console.error('LinkedIn did not answer:', error);
    return json(502, { error: 'LinkedIn did not answer. It is safe to try again.' });
  }

  if (!response.ok && !gone) {
    console.error(`LinkedIn ${action} failed:`, response.status, await response.text());
    if (response.status === 401) {
      await supabase.from('publishers').update({ linkedin_connected: false }).eq('id', writers[0].id);
      return reconnect();
    }
    if (action === 'edit' && response.status === 404) return json(404, { error: 'LinkedIn no longer has this post' });
    if (response.status >= 500) return json(502, { error: 'LinkedIn had a problem. It is safe to try again.' });
    return json(400, { error: `LinkedIn refused (${response.status}). Nothing was changed.` });
  }

  const change = action === 'edit' ? { content: text } : { linkedin_deleted_at: new Date().toISOString(), linkedin_deleted_by: user.id };
  const { data: saved, error: saveError } = await supabase.from('posts').update(change).eq('id', post.id).select('id');
  if (saveError || !saved?.length) {
    console.error('LinkedIn changed but the row was not saved:', saveError);
    return json(500, { error: 'Done on LinkedIn, but ThoughtOS did not save it. Try again to save it here too.' });
  }
  if (action === 'edit') {
    const { error: historyError } = await supabase.from('post_edit_history').insert({
      post_id: post.id,
      edited_by: user.id,
      edited_by_email: user.email ?? 'Unknown',
      previous_content: post.content,
      new_content: text,
      previous_status: post.status,
      new_status: post.status,
    });
    if (historyError) console.error('Edit history not saved:', historyError);
  }
  return json(200, { success: true, alreadyGone: gone });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    if (body.action !== undefined) return await changePublished(req, body);
    const { publisherId, content, postId, mediaUrl } = body;

    console.log('linkedin-post invoked with:', { publisherId, postId, hasContent: !!content, hasMedia: !!mediaUrl });

    if (!publisherId || !content || !postId) {
      return new Response(
        JSON.stringify({ error: 'publisherId, content, and postId are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: publisher, error: publisherError } = await supabase
      .from('publishers')
      .select('id, name, workspace_id, linkedin_member_id, linkedin_connected')
      .eq('id', publisherId)
      .single();

    if (publisherError || !publisher) {
      console.error('Publisher not found:', publisherError);
      return new Response(
        JSON.stringify({ error: 'Publisher not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: post } = await supabase.from('posts').select('workspace_id').eq('id', postId).maybeSingle();
    if (!post) {
      return new Response(
        JSON.stringify({ error: 'Post not found. Refresh the page and try again.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!(await mayPublish(req.headers.get('Authorization') ?? '', [publisher.workspace_id, post.workspace_id]))) {
      return new Response(
        JSON.stringify({ error: 'You are not allowed to publish for this writer' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch tokens from secure table
    const { data: tokens } = await supabase
      .from('publisher_tokens')
      .select('linkedin_access_token, linkedin_refresh_token, linkedin_token_expires_at')
      .eq('publisher_id', publisherId)
      .single();

    if (!publisher.linkedin_connected || !tokens?.linkedin_access_token || !publisher.linkedin_member_id) {
      return new Response(
        JSON.stringify({ error: 'LinkedIn is not connected for this publisher' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const accessToken = await refreshTokenIfNeeded({
      id: publisher.id,
      linkedin_access_token: tokens.linkedin_access_token,
      linkedin_refresh_token: tokens.linkedin_refresh_token,
      linkedin_token_expires_at: tokens.linkedin_token_expires_at,
    });

    const personUrn = `urn:li:person:${publisher.linkedin_member_id}`;

    // Determine if we have media to upload
    let shareMediaCategory = 'NONE';
    let mediaEntries: unknown[] = [];

    if (mediaUrl) {
      const isVideo = /\.(mp4|mov)$/i.test(mediaUrl);
      if (isVideo) {
        // Video upload via LinkedIn is complex (multi-part), skip for now and fall back to NONE
        console.log('Video upload to LinkedIn not yet supported, posting as text only');
      } else {
        // Image upload
        const asset = await uploadImageToLinkedIn(accessToken, personUrn, mediaUrl);
        shareMediaCategory = 'IMAGE';
        mediaEntries = [{
          status: 'READY',
          media: asset,
        }];
      }
    }

    const linkedinPostPayload: Record<string, unknown> = {
      author: personUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: { text: content },
          shareMediaCategory,
          ...(mediaEntries.length > 0 ? { media: mediaEntries } : {}),
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
      },
    };

    console.log('Posting to LinkedIn:', JSON.stringify(linkedinPostPayload, null, 2));

    const postResponse = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        'LinkedIn-Version': '202401',
      },
      body: JSON.stringify(linkedinPostPayload),
    });

    if (!postResponse.ok) {
      const errorText = await postResponse.text();
      console.error('LinkedIn post failed:', postResponse.status, errorText);
      
      if (postResponse.status === 401) {
        await supabase.from('publishers').update({ linkedin_connected: false } as Record<string, unknown>).eq('id', publisherId);
        return new Response(
          JSON.stringify({ error: 'LinkedIn authorization expired, please reconnect' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: `LinkedIn API error: ${errorText}` }),
        { status: postResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const postData = await postResponse.json();
    console.log('LinkedIn post response:', JSON.stringify(postData, null, 2));

    const linkedinPostUrn = postData.id;
    const linkedinPostUrl = linkedinPostUrn 
      ? `https://www.linkedin.com/feed/update/${linkedinPostUrn}`
      : null;

    const publishedAt = new Date().toISOString();

    const { data: updateData, error: updateError } = await supabase
      .from('posts')
      .update({
        status: 'done',
        published_at: publishedAt,
        linkedin_post_url: linkedinPostUrl,
        linkedin_post_urn: linkedinPostUrn,
        publish_method: 'linkedin_api',
      })
      .eq('id', postId)
      .select('id');

    if (updateError) {
      console.error('Failed to update post record:', updateError, 'postId=', postId);
    } else if (!updateData || updateData.length === 0) {
      console.warn('Update matched 0 rows for postId=', postId, '- attempting fallback match by publisher + content');
      const { data: fallback, error: fallbackErr } = await supabase
        .from('posts')
        .update({
          status: 'done',
          published_at: publishedAt,
          linkedin_post_url: linkedinPostUrl,
          linkedin_post_urn: linkedinPostUrn,
          publish_method: 'linkedin_api',
        })
        .eq('publisher_name', publisher.name)
        .eq('content', content)
        .is('linkedin_post_urn', null)
        .select('id');
      if (fallbackErr) console.error('Fallback update failed:', fallbackErr);
      else console.log('Fallback update matched', fallback?.length ?? 0, 'rows');
    } else {
      console.log('Post row updated:', updateData[0].id);
    }

    return new Response(
      JSON.stringify({ success: true, linkedinPostUrl, linkedinPostUrn }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('LinkedIn post error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
