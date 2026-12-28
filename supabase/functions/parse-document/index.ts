import { JSZip } from "https://deno.land/x/jszip@0.11.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';

  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

// Parse PDF file - extract text content
async function parsePdf(arrayBuffer: ArrayBuffer): Promise<string> {
  // Convert to Uint8Array for processing
  const bytes = new Uint8Array(arrayBuffer);
  const text = new TextDecoder('latin1').decode(bytes);
  
  // Extract text from PDF streams
  const extractedParts: string[] = [];
  
  // Method 1: Extract text between BT (Begin Text) and ET (End Text) operators
  const btEtRegex = /BT\s([\s\S]*?)ET/g;
  let match;
  
  while ((match = btEtRegex.exec(text)) !== null) {
    const block = match[1];
    
    // Extract text from Tj operator (show text)
    const tjMatches = block.match(/\(([^)]*)\)\s*Tj/g);
    if (tjMatches) {
      for (const tj of tjMatches) {
        const textMatch = tj.match(/\(([^)]*)\)/);
        if (textMatch) {
          extractedParts.push(decodePdfText(textMatch[1]));
        }
      }
    }
    
    // Extract text from TJ operator (show text with positioning)
    const tjArrayRegex = /\[(.*?)\]\s*TJ/g;
    let tjArrayMatch;
    while ((tjArrayMatch = tjArrayRegex.exec(block)) !== null) {
      const arr = tjArrayMatch[1];
      const textParts = arr.match(/\(([^)]*)\)/g);
      if (textParts) {
        const lineText = textParts
          .map(p => decodePdfText(p.slice(1, -1)))
          .join('');
        extractedParts.push(lineText);
      }
    }
  }

  // Method 2: If BT/ET extraction yields little, try stream decompression
  if (extractedParts.join('').trim().length < 100) {
    // Try to find and extract raw text content patterns
    const textPatterns = text.match(/\(([^\\)]{3,})\)/g);
    if (textPatterns) {
      for (const tp of textPatterns) {
        const inner = tp.slice(1, -1);
        // Filter out binary/control sequences
        if (/^[\x20-\x7e\s]{3,}$/.test(inner) && !/^[A-Z]{2,}\s/.test(inner)) {
          extractedParts.push(decodePdfText(inner));
        }
      }
    }
  }

  let result = extractedParts
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/([.!?])\s/g, '$1\n')
    .trim();

  // If native extraction failed, use Anthropic Claude to extract text
  if (result.length < 200) {
    console.log('Native PDF extraction yielded little text, using Anthropic Claude for extraction');
    const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
    if (ANTHROPIC_API_KEY) {
      const base64 = uint8ArrayToBase64(bytes);
      
      try {
        const aiResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'x-api-key': ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'claude-sonnet-5-5',
            max_tokens: 8192,
            messages: [
              {
                role: 'user',
                content: [
                  {
                    type: 'document',
                    source: {
                      type: 'base64',
                      media_type: 'application/pdf',
                      data: base64,
                    },
                  },
                  {
                    type: 'text',
                    text: 'Extract ALL text content from this PDF document. Return only the extracted text, preserving paragraphs and structure. Do not add any commentary.',
                  },
                ],
              },
            ],
          }),
        });

        if (aiResponse.ok) {
          const aiData = await aiResponse.json();
          const aiText = ((aiData.content || []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join(""));
          if (aiText && aiText.length > result.length) {
            result = aiText;
          }
        }
      } catch (e) {
        console.warn('Anthropic PDF extraction failed:', e);
      }
    }
  }

  if (result.length < 10) {
    throw new Error('Could not extract meaningful text from PDF. The file may be image-based or encrypted.');
  }

  return result;
}

function decodePdfText(text: string): string {
  return text
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

// Parse DOCX file (it's a ZIP containing XML)
async function parseDocx(arrayBuffer: ArrayBuffer): Promise<string> {
  const zip = new JSZip();
  await zip.loadAsync(arrayBuffer);
  
  const documentXml = await zip.file("word/document.xml")?.async("string");
  if (!documentXml) {
    throw new Error("Invalid DOCX file: missing document.xml");
  }
  
  let text = documentXml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<w:tab[^>]*\/>/g, '\t')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  
  return text;
}

// Parse CSV file
function parseCsv(text: string): string {
  const lines = text.split('\n').filter(line => line.trim());
  
  if (lines.length === 0) {
    return '';
  }
  
  const firstLine = lines[0].toLowerCase();
  const hasHeader = firstLine.includes('post') || firstLine.includes('content') || firstLine.includes('text');
  
  const dataLines = hasHeader ? lines.slice(1) : lines;
  
  const posts = dataLines.map((line, index) => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    values.push(current.trim());
    
    const content = values.find(v => v && v.length > 0) || '';
    
    return `Post ${index + 1}: ${content}`;
  }).filter(post => post.length > 10);
  
  return posts.join('\n\n');
}

/** Who is calling. The same block in every function that checks its caller; the rules are in caller_may() in the database.
 *  job: only our own servers (service key) or a scheduled job (x-job-key). member / workspace / publish: a signed-in person too. */
async function callerMay(req: Request, need: 'job' | 'member' | 'workspace' | 'publish', workspaceId?: string | null): Promise<boolean> {
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authorization = req.headers.get('Authorization') ?? '';
  if (authorization === `Bearer ${service}`) return true;
  const ask = async (fn: string, key: string, bearer: string, args: unknown) => {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) console.error(`${fn} failed:`, res.status, body);
    return res.ok && body === true;
  };
  const jobKey = req.headers.get('x-job-key');
  if (jobKey) return ask('is_job_key', service, `Bearer ${service}`, { _key: jobKey });
  if (need === 'job' || !authorization) return false;
  return ask('caller_may', Deno.env.get('SUPABASE_ANON_KEY')!, authorization, { _need: need, _workspace_id: workspaceId ?? null });
}
const notAllowed = () => new Response(
  JSON.stringify({ success: false, error: 'You do not have permission to do this' }),
  { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }
  if (!(await callerMay(req, 'member'))) return notAllowed();

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return new Response(
        JSON.stringify({ success: false, error: 'No file provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Parsing file: ${file.name}, type: ${file.type}, size: ${file.size}`);
    
    const fileName = file.name.toLowerCase();
    let content = '';
    
    if (fileName.endsWith('.pdf')) {
      const arrayBuffer = await file.arrayBuffer();
      content = await parsePdf(arrayBuffer);
      console.log('PDF parsed successfully, length:', content.length);
    } else if (fileName.endsWith('.docx')) {
      const arrayBuffer = await file.arrayBuffer();
      content = await parseDocx(arrayBuffer);
      console.log('DOCX parsed successfully');
    } else if (fileName.endsWith('.csv')) {
      const text = await file.text();
      content = parseCsv(text);
      console.log('CSV parsed successfully');
    } else if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
      content = await file.text();
      console.log('Text file read successfully');
    } else {
      return new Response(
        JSON.stringify({ success: false, error: 'Unsupported file type. Use .pdf, .docx, .csv, .txt, or .md' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, content }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error parsing document:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to parse document';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
