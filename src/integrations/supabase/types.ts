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
      activity_logs: {
        Row: {
          action_type: Database["public"]["Enums"]["action_type"]
          chat_id: number
          created_at: string
          details: string | null
          id: string
          user_id: number | null
          username: string | null
        }
        Insert: {
          action_type: Database["public"]["Enums"]["action_type"]
          chat_id: number
          created_at?: string
          details?: string | null
          id?: string
          user_id?: number | null
          username?: string | null
        }
        Update: {
          action_type?: Database["public"]["Enums"]["action_type"]
          chat_id?: number
          created_at?: string
          details?: string | null
          id?: string
          user_id?: number | null
          username?: string | null
        }
        Relationships: []
      }
      authorized_groups: {
        Row: {
          added_by: string | null
          created_at: string
          group_id: string
          id: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          group_id: string
          id?: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          group_id?: string
          id?: string
        }
        Relationships: []
      }
      bot_admins: {
        Row: {
          added_by: number | null
          created_at: string
          id: string
          user_id: number
        }
        Insert: {
          added_by?: number | null
          created_at?: string
          id?: string
          user_id: number
        }
        Update: {
          added_by?: number | null
          created_at?: string
          id?: string
          user_id?: number
        }
        Relationships: []
      }
      bot_settings: {
        Row: {
          anti_spam_enabled: boolean
          blocked_keywords: string[]
          caps_lock_limit: number
          chat_id: number
          chat_title: string | null
          content_filter_enabled: boolean
          content_warning_message: string
          created_at: string
          flood_limit: number
          flood_time_window: number
          forward_blocking: boolean
          goodbye_message: string | null
          id: string
          link_deletion_enabled: boolean
          link_warning_message: string
          link_whitelist: string[]
          updated_at: string
          warn_action: string
          warn_limit: number
          welcome_enabled: boolean
          welcome_message: string | null
        }
        Insert: {
          anti_spam_enabled?: boolean
          blocked_keywords?: string[]
          caps_lock_limit?: number
          chat_id: number
          chat_title?: string | null
          content_filter_enabled?: boolean
          content_warning_message?: string
          created_at?: string
          flood_limit?: number
          flood_time_window?: number
          forward_blocking?: boolean
          goodbye_message?: string | null
          id?: string
          link_deletion_enabled?: boolean
          link_warning_message?: string
          link_whitelist?: string[]
          updated_at?: string
          warn_action?: string
          warn_limit?: number
          welcome_enabled?: boolean
          welcome_message?: string | null
        }
        Update: {
          anti_spam_enabled?: boolean
          blocked_keywords?: string[]
          caps_lock_limit?: number
          chat_id?: number
          chat_title?: string | null
          content_filter_enabled?: boolean
          content_warning_message?: string
          created_at?: string
          flood_limit?: number
          flood_time_window?: number
          forward_blocking?: boolean
          goodbye_message?: string | null
          id?: string
          link_deletion_enabled?: boolean
          link_warning_message?: string
          link_whitelist?: string[]
          updated_at?: string
          warn_action?: string
          warn_limit?: number
          welcome_enabled?: boolean
          welcome_message?: string | null
        }
        Relationships: []
      }
      group_members: {
        Row: {
          chat_id: number
          first_name: string | null
          id: string
          last_seen: string
          user_id: number
          username: string | null
        }
        Insert: {
          chat_id: number
          first_name?: string | null
          id?: string
          last_seen?: string
          user_id: number
          username?: string | null
        }
        Update: {
          chat_id?: number
          first_name?: string | null
          id?: string
          last_seen?: string
          user_id?: number
          username?: string | null
        }
        Relationships: []
      }
      sessions: {
        Row: {
          active: boolean
          check_mode: boolean
          check_pass: Json
          ended_at: string | null
          group_id: string
          id: string
          links: Json
          scam_list: Json
          sr_list: Json
          started_at: string
          started_by: number | null
        }
        Insert: {
          active?: boolean
          check_mode?: boolean
          check_pass?: Json
          ended_at?: string | null
          group_id: string
          id?: string
          links?: Json
          scam_list?: Json
          sr_list?: Json
          started_at?: string
          started_by?: number | null
        }
        Update: {
          active?: boolean
          check_mode?: boolean
          check_pass?: Json
          ended_at?: string | null
          group_id?: string
          id?: string
          links?: Json
          scam_list?: Json
          sr_list?: Json
          started_at?: string
          started_by?: number | null
        }
        Relationships: []
      }
      stored_messages: {
        Row: {
          chat_id: string
          created_at: string
          id: string
          message_id: number
        }
        Insert: {
          chat_id: string
          created_at?: string
          id?: string
          message_id: number
        }
        Update: {
          chat_id?: string
          created_at?: string
          id?: string
          message_id?: number
        }
        Relationships: []
      }
      warnings: {
        Row: {
          chat_id: number
          created_at: string
          id: string
          reason: string | null
          user_id: number
          warned_by: number | null
        }
        Insert: {
          chat_id: number
          created_at?: string
          id?: string
          reason?: string | null
          user_id: number
          warned_by?: number | null
        }
        Update: {
          chat_id?: number
          created_at?: string
          id?: string
          reason?: string | null
          user_id?: number
          warned_by?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      action_type:
        | "link_deleted"
        | "content_filtered"
        | "user_muted"
        | "user_unmuted"
        | "user_banned"
        | "user_unbanned"
        | "messages_cleaned"
        | "mention_all"
        | "mention_admins"
        | "user_warned"
        | "warn_reset"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      action_type: [
        "link_deleted",
        "content_filtered",
        "user_muted",
        "user_unmuted",
        "user_banned",
        "user_unbanned",
        "messages_cleaned",
        "mention_all",
        "mention_admins",
        "user_warned",
        "warn_reset",
      ],
    },
  },
} as const
