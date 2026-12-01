/**
 * Database types matching supabase/migrations. Hand-written in the shape `supabase gen types`
 * produces; regenerate with `supabase gen types typescript --linked > lib/supabase/database.types.ts`
 * once the project is linked, and keep it in sync with the migrations.
 */
export type SessionStatus = "open" | "closed";
export type DeviceType = "touch" | "mouse";
export type Decision = "call" | "fold";

export interface Database {
  public: {
    Tables: {
      sessions: {
        Row: {
          id: string;
          code: string;
          title: string;
          host_id: string;
          hand_set_version: string;
          mu0: number;
          p0: number;
          alpha: number;
          conf_level: number;
          status: SessionStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          title: string;
          host_id: string;
          hand_set_version?: string;
          mu0?: number;
          p0?: number;
          alpha?: number;
          conf_level?: number;
          status?: SessionStatus;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sessions"]["Insert"]>;
        Relationships: [];
      };
      responses: {
        Row: {
          id: string;
          session_id: string;
          device_id: string;
          mean_error: number;
          key_decision_correct: boolean;
          played_before: boolean;
          device_type: DeviceType;
          flagged: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          device_id: string;
          mean_error: number;
          key_decision_correct: boolean;
          played_before: boolean;
          device_type: DeviceType;
          flagged?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["responses"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "responses_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      answers: {
        Row: {
          response_id: string;
          hand_index: number;
          estimate: number;
          decision: Decision;
          time_ms: number;
        };
        Insert: Database["public"]["Tables"]["answers"]["Row"];
        Update: Partial<Database["public"]["Tables"]["answers"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "answers_response_id_fkey";
            columns: ["response_id"];
            isOneToOne: false;
            referencedRelation: "responses";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      submit_response: {
        Args: {
          p_session_id: string;
          p_device_id: string;
          p_mean_error: number;
          p_key_decision_correct: boolean;
          p_played_before: boolean;
          p_device_type: DeviceType;
          p_flagged: boolean;
          p_answers: { hand_index: number; estimate: number; decision: Decision; time_ms: number }[];
        };
        Returns: string;
      };
    };
    Enums: {
      session_status: SessionStatus;
      device_type: DeviceType;
      decision: Decision;
    };
    CompositeTypes: { [_ in never]: never };
  };
}
