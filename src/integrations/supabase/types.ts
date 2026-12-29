export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      comment_reactors: {
        Row: {
          actor_avatar_url: string | null
          actor_headline: string | null
          actor_name: string
          actor_profile_url: string | null
          actor_urn: string
          created_at: string
          engagement_comment_id: string
          id: string
          reacted_at: string | null
          reaction_type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn: string
          created_at?: string
          engagement_comment_id: string
          id?: string
          reacted_at?: string | null
          reaction_type?: string
          workspace_id: string
        }
        Update: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn?: string
          created_at?: string
          engagement_comment_id?: string
          id?: string
          reacted_at?: string | null
          reaction_type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reactors_engagement_comment_id_fkey"
            columns: ["engagement_comment_id"]
            isOneToOne: false
            referencedRelation: "engagement_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_reactors_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_replies: {
        Row: {
          actor_avatar_url: string | null
          actor_headline: string | null
          actor_name: string
          actor_profile_url: string | null
          actor_urn: string
          created_at: string
          engagement_comment_id: string
          id: string
          replied_at: string | null
          reply_text: string | null
          reply_urn: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn: string
          created_at?: string
          engagement_comment_id: string
          id?: string
          replied_at?: string | null
          reply_text?: string | null
          reply_urn: string
          workspace_id: string
        }
        Update: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn?: string
          created_at?: string
          engagement_comment_id?: string
          id?: string
          replied_at?: string | null
          reply_text?: string | null
          reply_urn?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_replies_engagement_comment_id_fkey"
            columns: ["engagement_comment_id"]
            isOneToOne: false
            referencedRelation: "engagement_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_replies_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      document_comments: {
        Row: {
          content: string
          created_at: string
          document_id: string
          id: string
          user_email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          document_id: string
          id?: string
          user_email: string
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          document_id?: string
          id?: string
          user_email?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_comments_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_edit_history: {
        Row: {
          document_id: string
          edited_at: string
          edited_by: string | null
          edited_by_email: string
          id: string
          new_content: string
          new_status: string | null
          new_title: string | null
          previous_content: string
          previous_status: string | null
          previous_title: string | null
        }
        ComputedFields: never
        Insert: {
          document_id: string
          edited_at?: string
          edited_by?: string | null
          edited_by_email: string
          id?: string
          new_content: string
          new_status?: string | null
          new_title?: string | null
          previous_content: string
          previous_status?: string | null
          previous_title?: string | null
        }
        Update: {
          document_id?: string
          edited_at?: string
          edited_by?: string | null
          edited_by_email?: string
          id?: string
          new_content?: string
          new_status?: string | null
          new_title?: string | null
          previous_content?: string
          previous_status?: string | null
          previous_title?: string | null
        }
        Relationships: []
      }
      document_sections: {
        Row: {
          appendix: string | null
          content: string
          created_at: string
          document_id: string
          id: string
          publisher_id: string | null
          section_number: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appendix?: string | null
          content: string
          created_at?: string
          document_id: string
          id?: string
          publisher_id?: string | null
          section_number: number
          status?: string
          updated_at?: string
        }
        Update: {
          appendix?: string | null
          content?: string
          created_at?: string
          document_id?: string
          id?: string
          publisher_id?: string | null
          section_number?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_sections_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_sections_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          appendix: string | null
          approved_at: string | null
          approved_by: string | null
          content: string
          created_at: string
          created_by: string
          file_name: string | null
          file_url: string | null
          id: string
          notes: string | null
          original_content: string
          publisher_id: string | null
          publisher_ids: string[]
          status: string
          title: string
          updated_at: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          appendix?: string | null
          approved_at?: string | null
          approved_by?: string | null
          content: string
          created_at?: string
          created_by: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          notes?: string | null
          original_content: string
          publisher_id?: string | null
          publisher_ids?: string[]
          status?: string
          title: string
          updated_at?: string
          workspace_id?: string | null
        }
        Update: {
          appendix?: string | null
          approved_at?: string | null
          approved_by?: string | null
          content?: string
          created_at?: string
          created_by?: string
          file_name?: string | null
          file_url?: string | null
          id?: string
          notes?: string | null
          original_content?: string
          publisher_id?: string | null
          publisher_ids?: string[]
          status?: string
          title?: string
          updated_at?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_auto_like_runs: {
        Row: {
          error_message: string | null
          id: string
          post_excerpt: string | null
          post_id: string | null
          post_url: string | null
          publisher_id: string
          run_at: string
          status: string
          target_id: string | null
          target_name: string | null
          trigger: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          id?: string
          post_excerpt?: string | null
          post_id?: string | null
          post_url?: string | null
          publisher_id: string
          run_at?: string
          status: string
          target_id?: string | null
          target_name?: string | null
          trigger?: string
          workspace_id: string
        }
        Update: {
          error_message?: string | null
          id?: string
          post_excerpt?: string | null
          post_id?: string | null
          post_url?: string | null
          publisher_id?: string
          run_at?: string
          status?: string
          target_id?: string | null
          target_name?: string | null
          trigger?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_auto_like_runs_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "engagement_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_auto_like_runs_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_auto_like_runs_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "engagement_targets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_auto_like_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_comments: {
        Row: {
          comment_text: string
          created_at: string
          created_by: string | null
          engagement_fetched_at: string | null
          error_message: string | null
          id: string
          linkedin_comment_urn: string | null
          post_id: string
          posted_at: string | null
          publisher_id: string
          reaction_count: number
          reactions_breakdown: NonNullable<Json>
          reply_count: number
          status: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          comment_text: string
          created_at?: string
          created_by?: string | null
          engagement_fetched_at?: string | null
          error_message?: string | null
          id?: string
          linkedin_comment_urn?: string | null
          post_id: string
          posted_at?: string | null
          publisher_id: string
          reaction_count?: number
          reactions_breakdown?: NonNullable<Json>
          reply_count?: number
          status?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          created_by?: string | null
          engagement_fetched_at?: string | null
          error_message?: string | null
          id?: string
          linkedin_comment_urn?: string | null
          post_id?: string
          posted_at?: string | null
          publisher_id?: string
          reaction_count?: number
          reactions_breakdown?: NonNullable<Json>
          reply_count?: number
          status?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "engagement_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_comments_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_comments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_folders: {
        Row: {
          auto_like: boolean
          auto_sync: boolean
          created_at: string
          created_by: string | null
          id: string
          name: string
          position: number
          publisher_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          auto_like?: boolean
          auto_sync?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          position?: number
          publisher_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          auto_like?: boolean
          auto_sync?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          position?: number
          publisher_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_folders_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_folders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_posts: {
        Row: {
          comments_count: number
          content: string | null
          created_at: string
          id: string
          is_commented: boolean
          is_liked: boolean
          liked_at: string | null
          likes_count: number
          linkedin_post_url: string
          linkedin_post_urn: string | null
          post_metadata: NonNullable<Json>
          published_at: string | null
          shares_count: number
          target_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          is_commented?: boolean
          is_liked?: boolean
          liked_at?: string | null
          likes_count?: number
          linkedin_post_url: string
          linkedin_post_urn?: string | null
          post_metadata?: NonNullable<Json>
          published_at?: string | null
          shares_count?: number
          target_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          comments_count?: number
          content?: string | null
          created_at?: string
          id?: string
          is_commented?: boolean
          is_liked?: boolean
          liked_at?: string | null
          likes_count?: number
          linkedin_post_url?: string
          linkedin_post_urn?: string | null
          post_metadata?: NonNullable<Json>
          published_at?: string | null
          shares_count?: number
          target_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_posts_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "engagement_targets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_posts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_sync_runs: {
        Row: {
          details: Json | null
          failed: number
          finished_at: string | null
          id: string
          new_posts: number
          skipped: number
          started_at: string
          synced: number
          total_targets: number
          trigger: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          details?: Json | null
          failed?: number
          finished_at?: string | null
          id?: string
          new_posts?: number
          skipped?: number
          started_at?: string
          synced?: number
          total_targets?: number
          trigger?: string
          workspace_id?: string | null
        }
        Update: {
          details?: Json | null
          failed?: number
          finished_at?: string | null
          id?: string
          new_posts?: number
          skipped?: number
          started_at?: string
          synced?: number
          total_targets?: number
          trigger?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "engagement_sync_runs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_target_comments: {
        Row: {
          comment_metadata: NonNullable<Json>
          comment_text: string | null
          comment_url: string | null
          comment_urn: string | null
          commented_at: string | null
          created_at: string
          dedup_key: string
          id: string
          parent_post_author_headline: string | null
          parent_post_author_name: string | null
          parent_post_author_url: string | null
          parent_post_content: string | null
          parent_post_published_at: string | null
          parent_post_url: string | null
          parent_post_urn: string | null
          reactions_count: number
          target_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          comment_metadata?: NonNullable<Json>
          comment_text?: string | null
          comment_url?: string | null
          comment_urn?: string | null
          commented_at?: string | null
          created_at?: string
          dedup_key: string
          id?: string
          parent_post_author_headline?: string | null
          parent_post_author_name?: string | null
          parent_post_author_url?: string | null
          parent_post_content?: string | null
          parent_post_published_at?: string | null
          parent_post_url?: string | null
          parent_post_urn?: string | null
          reactions_count?: number
          target_id: string
          workspace_id: string
        }
        Update: {
          comment_metadata?: NonNullable<Json>
          comment_text?: string | null
          comment_url?: string | null
          comment_urn?: string | null
          commented_at?: string | null
          created_at?: string
          dedup_key?: string
          id?: string
          parent_post_author_headline?: string | null
          parent_post_author_name?: string | null
          parent_post_author_url?: string | null
          parent_post_content?: string | null
          parent_post_published_at?: string | null
          parent_post_url?: string | null
          parent_post_urn?: string | null
          reactions_count?: number
          target_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_target_comments_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "engagement_targets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_target_comments_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      engagement_targets: {
        Row: {
          auto_like: boolean
          auto_sync: boolean
          avatar_url: string | null
          company_name: string | null
          created_at: string
          created_by: string | null
          enriched_at: string | null
          enrichment_status: string | null
          first_name: string | null
          folder_id: string | null
          headline: string | null
          id: string
          is_active: boolean
          last_comments_fetched_at: string | null
          last_fetched_at: string | null
          last_name: string | null
          linkedin_url: string
          linkedin_username: string | null
          name: string
          notes: string | null
          publisher_id: string
          title: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          auto_like?: boolean
          auto_sync?: boolean
          avatar_url?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          enriched_at?: string | null
          enrichment_status?: string | null
          first_name?: string | null
          folder_id?: string | null
          headline?: string | null
          id?: string
          is_active?: boolean
          last_comments_fetched_at?: string | null
          last_fetched_at?: string | null
          last_name?: string | null
          linkedin_url: string
          linkedin_username?: string | null
          name: string
          notes?: string | null
          publisher_id: string
          title?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          auto_like?: boolean
          auto_sync?: boolean
          avatar_url?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          enriched_at?: string | null
          enrichment_status?: string | null
          first_name?: string | null
          folder_id?: string | null
          headline?: string | null
          id?: string
          is_active?: boolean
          last_comments_fetched_at?: string | null
          last_fetched_at?: string | null
          last_name?: string | null
          linkedin_url?: string
          linkedin_username?: string | null
          name?: string
          notes?: string | null
          publisher_id?: string
          title?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_targets_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "engagement_folders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_targets_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_targets_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      follower_history: {
        Row: {
          created_at: string | null
          follower_count: number
          id: string
          publisher_id: string
          snapshot_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          follower_count?: number
          id?: string
          publisher_id: string
          snapshot_date: string
        }
        Update: {
          created_at?: string | null
          follower_count?: number
          id?: string
          publisher_id?: string
          snapshot_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "follower_history_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
        ]
      }
      linkedin_posts: {
        Row: {
          comments: number | null
          content: string | null
          created_at: string | null
          engagement_rate: number | null
          fetched_at: string | null
          id: string
          impressions: number | null
          linkedin_post_urn: string
          published_at: string | null
          publisher_id: string
          reactions: number | null
          reshares: number | null
        }
        ComputedFields: never
        Insert: {
          comments?: number | null
          content?: string | null
          created_at?: string | null
          engagement_rate?: number | null
          fetched_at?: string | null
          id?: string
          impressions?: number | null
          linkedin_post_urn: string
          published_at?: string | null
          publisher_id: string
          reactions?: number | null
          reshares?: number | null
        }
        Update: {
          comments?: number | null
          content?: string | null
          created_at?: string | null
          engagement_rate?: number | null
          fetched_at?: string | null
          id?: string
          impressions?: number | null
          linkedin_post_urn?: string
          published_at?: string | null
          publisher_id?: string
          reactions?: number | null
          reshares?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "linkedin_posts_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
        ]
      }
      post_analytics_history: {
        Row: {
          comments: number | null
          created_at: string | null
          id: string
          impressions: number | null
          post_id: string
          reactions: number | null
          reshares: number | null
          snapshot_date: string
          unique_impressions: number | null
        }
        ComputedFields: never
        Insert: {
          comments?: number | null
          created_at?: string | null
          id?: string
          impressions?: number | null
          post_id: string
          reactions?: number | null
          reshares?: number | null
          snapshot_date: string
          unique_impressions?: number | null
        }
        Update: {
          comments?: number | null
          created_at?: string | null
          id?: string
          impressions?: number | null
          post_id?: string
          reactions?: number | null
          reshares?: number | null
          snapshot_date?: string
          unique_impressions?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "post_analytics_history_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_comments: {
        Row: {
          author_avatar_url: string | null
          author_headline: string | null
          author_name: string | null
          author_profile_url: string | null
          author_urn: string | null
          commented_at: string | null
          content: string | null
          created_at: string | null
          id: string
          linkedin_comment_urn: string | null
          parent_comment_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_avatar_url?: string | null
          author_headline?: string | null
          author_name?: string | null
          author_profile_url?: string | null
          author_urn?: string | null
          commented_at?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          linkedin_comment_urn?: string | null
          parent_comment_id?: string | null
          post_id: string
        }
        Update: {
          author_avatar_url?: string | null
          author_headline?: string | null
          author_name?: string | null
          author_profile_url?: string | null
          author_urn?: string | null
          commented_at?: string | null
          content?: string | null
          created_at?: string | null
          id?: string
          linkedin_comment_urn?: string | null
          parent_comment_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_edit_history: {
        Row: {
          edited_at: string
          edited_by: string | null
          edited_by_email: string
          id: string
          new_content: string
          new_status: string | null
          post_id: string
          previous_content: string
          previous_status: string | null
        }
        ComputedFields: never
        Insert: {
          edited_at?: string
          edited_by?: string | null
          edited_by_email: string
          id?: string
          new_content: string
          new_status?: string | null
          post_id: string
          previous_content: string
          previous_status?: string | null
        }
        Update: {
          edited_at?: string
          edited_by?: string | null
          edited_by_email?: string
          id?: string
          new_content?: string
          new_status?: string | null
          post_id?: string
          previous_content?: string
          previous_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_edit_history_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reactors: {
        Row: {
          actor_avatar_url: string | null
          actor_headline: string | null
          actor_name: string
          actor_profile_url: string | null
          actor_urn: string
          created_at: string
          id: string
          post_id: string
          reacted_at: string | null
          reaction_type: string
        }
        ComputedFields: never
        Insert: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn: string
          created_at?: string
          id?: string
          post_id: string
          reacted_at?: string | null
          reaction_type: string
        }
        Update: {
          actor_avatar_url?: string | null
          actor_headline?: string | null
          actor_name?: string
          actor_profile_url?: string | null
          actor_urn?: string
          created_at?: string
          id?: string
          post_id?: string
          reacted_at?: string | null
          reaction_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reactors_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          ad_account_id: string | null
          ad_campaign_id: string | null
          ad_creative_id: string | null
          ad_spend: number | null
          analytics_fetched_at: string | null
          avg_reply_depth: number | null
          click_through_rate: number | null
          comments_count: number | null
          content: string
          created_at: string
          created_by: string
          document_id: string | null
          engagement_rate: number | null
          id: string
          impressions: number | null
          is_sponsored: boolean | null
          labels: string[] | null
          link_clicks: number | null
          linkedin_deleted_at: string | null
          linkedin_deleted_by: string | null
          linkedin_post_url: string | null
          linkedin_post_urn: string | null
          linkedin_url: string | null
          media_url: string | null
          media_urns: string[] | null
          paid_clicks: number | null
          paid_comments: number | null
          paid_impressions: number | null
          paid_reactions: number | null
          paid_reshares: number | null
          post_type: string | null
          publish_method: string | null
          published_at: string | null
          publisher_name: string
          publisher_role: string | null
          reaction_celebrate: number | null
          reaction_curious: number | null
          reaction_insightful: number | null
          reaction_like: number | null
          reaction_love: number | null
          reaction_support: number | null
          reactions: number | null
          reshares: number | null
          schedule_error: string | null
          schedule_status: string | null
          scheduled_at: string | null
          scheduled_date: string
          scheduled_publisher_id: string | null
          status: string
          thread_count: number | null
          unique_impressions: number | null
          updated_at: string
          video_completion_rate: number | null
          video_milestone_100: number | null
          video_milestone_25: number | null
          video_milestone_50: number | null
          video_milestone_75: number | null
          video_unique_viewers: number | null
          video_views: number | null
          video_watch_time_seconds: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_account_id?: string | null
          ad_campaign_id?: string | null
          ad_creative_id?: string | null
          ad_spend?: number | null
          analytics_fetched_at?: string | null
          avg_reply_depth?: number | null
          click_through_rate?: number | null
          comments_count?: number | null
          content: string
          created_at?: string
          created_by: string
          document_id?: string | null
          engagement_rate?: number | null
          id?: string
          impressions?: number | null
          is_sponsored?: boolean | null
          labels?: string[] | null
          link_clicks?: number | null
          linkedin_deleted_at?: string | null
          linkedin_deleted_by?: string | null
          linkedin_post_url?: string | null
          linkedin_post_urn?: string | null
          linkedin_url?: string | null
          media_url?: string | null
          media_urns?: string[] | null
          paid_clicks?: number | null
          paid_comments?: number | null
          paid_impressions?: number | null
          paid_reactions?: number | null
          paid_reshares?: number | null
          post_type?: string | null
          publish_method?: string | null
          published_at?: string | null
          publisher_name: string
          publisher_role?: string | null
          reaction_celebrate?: number | null
          reaction_curious?: number | null
          reaction_insightful?: number | null
          reaction_like?: number | null
          reaction_love?: number | null
          reaction_support?: number | null
          reactions?: number | null
          reshares?: number | null
          schedule_error?: string | null
          schedule_status?: string | null
          scheduled_at?: string | null
          scheduled_date?: string
          scheduled_publisher_id?: string | null
          status?: string
          thread_count?: number | null
          unique_impressions?: number | null
          updated_at?: string
          video_completion_rate?: number | null
          video_milestone_100?: number | null
          video_milestone_25?: number | null
          video_milestone_50?: number | null
          video_milestone_75?: number | null
          video_unique_viewers?: number | null
          video_views?: number | null
          video_watch_time_seconds?: number | null
          workspace_id?: string | null
        }
        Update: {
          ad_account_id?: string | null
          ad_campaign_id?: string | null
          ad_creative_id?: string | null
          ad_spend?: number | null
          analytics_fetched_at?: string | null
          avg_reply_depth?: number | null
          click_through_rate?: number | null
          comments_count?: number | null
          content?: string
          created_at?: string
          created_by?: string
          document_id?: string | null
          engagement_rate?: number | null
          id?: string
          impressions?: number | null
          is_sponsored?: boolean | null
          labels?: string[] | null
          link_clicks?: number | null
          linkedin_deleted_at?: string | null
          linkedin_deleted_by?: string | null
          linkedin_post_url?: string | null
          linkedin_post_urn?: string | null
          linkedin_url?: string | null
          media_url?: string | null
          media_urns?: string[] | null
          paid_clicks?: number | null
          paid_comments?: number | null
          paid_impressions?: number | null
          paid_reactions?: number | null
          paid_reshares?: number | null
          post_type?: string | null
          publish_method?: string | null
          published_at?: string | null
          publisher_name?: string
          publisher_role?: string | null
          reaction_celebrate?: number | null
          reaction_curious?: number | null
          reaction_insightful?: number | null
          reaction_like?: number | null
          reaction_love?: number | null
          reaction_support?: number | null
          reactions?: number | null
          reshares?: number | null
          schedule_error?: string | null
          schedule_status?: string | null
          scheduled_at?: string | null
          scheduled_date?: string
          scheduled_publisher_id?: string | null
          status?: string
          thread_count?: number | null
          unique_impressions?: number | null
          updated_at?: string
          video_completion_rate?: number | null
          video_milestone_100?: number | null
          video_milestone_25?: number | null
          video_milestone_50?: number | null
          video_milestone_75?: number | null
          video_unique_viewers?: number | null
          video_views?: number | null
          video_watch_time_seconds?: number | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_scheduled_publisher_id_fkey"
            columns: ["scheduled_publisher_id"]
            isOneToOne: false
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      publisher_tokens: {
        Row: {
          id: string
          linkedin_access_token: string | null
          linkedin_refresh_token: string | null
          linkedin_token_expires_at: string | null
          publisher_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          linkedin_access_token?: string | null
          linkedin_refresh_token?: string | null
          linkedin_token_expires_at?: string | null
          publisher_id: string
          updated_at?: string | null
        }
        Update: {
          id?: string
          linkedin_access_token?: string | null
          linkedin_refresh_token?: string | null
          linkedin_token_expires_at?: string | null
          publisher_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publisher_tokens_publisher_id_fkey"
            columns: ["publisher_id"]
            isOneToOne: true
            referencedRelation: "publishers"
            referencedColumns: ["id"]
          },
        ]
      }
      publishers: {
        Row: {
          avatar_url: string | null
          company_logo_url: string | null
          company_name: string | null
          created_at: string
          followers_count: number | null
          headline: string | null
          id: string
          linkedin_access_token: string | null
          linkedin_connected: boolean | null
          linkedin_member_id: string | null
          linkedin_refresh_token: string | null
          linkedin_token_expires_at: string | null
          linkedin_url: string | null
          managed_organizations: Json | null
          name: string
          profile_analytics_fetched_at: string | null
          profile_viewers: number | null
          role: string | null
          search_appearances: number | null
          updated_at: string
          user_id: string | null
          voice_profile: string | null
          voice_profile_generated_at: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          created_at?: string
          followers_count?: number | null
          headline?: string | null
          id?: string
          linkedin_access_token?: string | null
          linkedin_connected?: boolean | null
          linkedin_member_id?: string | null
          linkedin_refresh_token?: string | null
          linkedin_token_expires_at?: string | null
          linkedin_url?: string | null
          managed_organizations?: Json | null
          name: string
          profile_analytics_fetched_at?: string | null
          profile_viewers?: number | null
          role?: string | null
          search_appearances?: number | null
          updated_at?: string
          user_id?: string | null
          voice_profile?: string | null
          voice_profile_generated_at?: string | null
          workspace_id?: string | null
        }
        Update: {
          avatar_url?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          created_at?: string
          followers_count?: number | null
          headline?: string | null
          id?: string
          linkedin_access_token?: string | null
          linkedin_connected?: boolean | null
          linkedin_member_id?: string | null
          linkedin_refresh_token?: string | null
          linkedin_token_expires_at?: string | null
          linkedin_url?: string | null
          managed_organizations?: Json | null
          name?: string
          profile_analytics_fetched_at?: string | null
          profile_viewers?: number | null
          role?: string | null
          search_appearances?: number | null
          updated_at?: string
          user_id?: string | null
          voice_profile?: string | null
          voice_profile_generated_at?: string | null
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "publishers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      section_edit_history: {
        Row: {
          document_id: string
          edited_at: string
          edited_by: string | null
          edited_by_email: string
          id: string
          new_content: string
          new_status: string | null
          previous_content: string
          previous_status: string | null
          section_id: string
        }
        ComputedFields: never
        Insert: {
          document_id: string
          edited_at?: string
          edited_by?: string | null
          edited_by_email: string
          id?: string
          new_content: string
          new_status?: string | null
          previous_content: string
          previous_status?: string | null
          section_id: string
        }
        Update: {
          document_id?: string
          edited_at?: string
          edited_by?: string | null
          edited_by_email?: string
          id?: string
          new_content?: string
          new_status?: string | null
          previous_content?: string
          previous_status?: string | null
          section_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workspace_api_keys: {
        Row: {
          api_key_encrypted: string
          created_at: string
          created_by: string | null
          id: string
          is_valid: boolean | null
          key_hint: string | null
          last_validated_at: string | null
          service_name: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          api_key_encrypted: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_valid?: boolean | null
          key_hint?: string | null
          last_validated_at?: string | null
          service_name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          api_key_encrypted?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_valid?: boolean | null
          key_hint?: string | null
          last_validated_at?: string | null
          service_name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_api_keys_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_engagement_settings: {
        Row: {
          auto_sync_enabled: boolean
          sync_cancel_requested_at: string | null
          updated_at: string
          updated_by: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          auto_sync_enabled?: boolean
          sync_cancel_requested_at?: string | null
          updated_at?: string
          updated_by?: string | null
          workspace_id: string
        }
        Update: {
          auto_sync_enabled?: boolean
          sync_cancel_requested_at?: string | null
          updated_at?: string
          updated_by?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_engagement_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invites: {
        Row: {
          token: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          token?: string
          workspace_id: string
        }
        Update: {
          token?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          joined_via: string | null
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          joined_via?: string | null
          role?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          joined_via?: string | null
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          company_name: string | null
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          invite_enabled: boolean | null
          invite_token: string
          is_test_workspace: boolean | null
          logo_url: string | null
          name: string
          slack_webhook_url: string | null
          slug: string
          system_prompt: string | null
          theme: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          invite_enabled?: boolean | null
          invite_token?: string
          is_test_workspace?: boolean | null
          logo_url?: string | null
          name: string
          slack_webhook_url?: string | null
          slug: string
          system_prompt?: string | null
          theme?: Json | null
          updated_at?: string | null
        }
        Update: {
          company_name?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          invite_enabled?: boolean | null
          invite_token?: string
          is_test_workspace?: boolean | null
          logo_url?: string | null
          name?: string
          slack_webhook_url?: string | null
          slug?: string
          system_prompt?: string | null
          theme?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      caller_may: {
        Args: { _need: string; _workspace_id?: string }
        Returns: boolean
      }
      caller_may_connect: { Args: { _publisher_id: string }; Returns: boolean }
      get_workspace_by_invite: {
        Args: { _token: string }
        Returns: {
          company_name: string
          description: string
          id: string
          logo_url: string
          name: string
          slug: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_job_key: { Args: { _key: string }; Returns: boolean }
      sync_workspace_member_email: {
        Args: { _email: string; _user_id: string }
        Returns: undefined
      }
      user_can_assign: { Args: { _workspace_id: string }; Returns: boolean }
      user_can_create_document_section: {
        Args: { _document_id: string }
        Returns: boolean
      }
      user_can_create_in_workspace: {
        Args: { _workspace_id: string }
        Returns: boolean
      }
      user_can_generate_ai: {
        Args: { _workspace_id: string }
        Returns: boolean
      }
      user_can_manage_workspace: {
        Args: { _workspace_id: string }
        Returns: boolean
      }
      user_can_publish_linkedin: {
        Args: { _workspace_id: string }
        Returns: boolean
      }
      user_has_workspace_access: {
        Args: { _workspace_id: string }
        Returns: boolean
      }
      user_workspace_role: { Args: { _workspace_id: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
