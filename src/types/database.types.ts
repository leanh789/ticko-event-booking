// Generated-format Supabase types.
// Regenerate after schema changes:
//   npm run db:types
// (= supabase gen types typescript --linked > src/types/database.types.ts)

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      booking_items: {
        Row: {
          booking_id: string
          id: string
          quantity: number
          ticket_type_id: string
          unit_price: number
        }
        Insert: {
          booking_id: string
          id?: string
          quantity: number
          ticket_type_id: string
          unit_price: number
        }
        Update: {
          booking_id?: string
          id?: string
          quantity?: number
          ticket_type_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_items_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_items_ticket_type_id_fkey"
            columns: ["ticket_type_id"]
            isOneToOne: false
            referencedRelation: "ticket_types"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          payment_checkout_url: string | null
          payment_expires_at: string | null
          payment_link_id: string | null
          payment_order_code: number | null
          payment_reference: string | null
          paid_at: string | null
          checked_in_at: string | null
          ticket_emailed_at: string | null
          created_at: string
          event_id: string
          id: string
          qr_code: string | null
          status: Database["public"]["Enums"]["booking_status"]
          total_amount: number
          user_id: string
        }
        Insert: {
          payment_checkout_url?: string | null
          payment_expires_at?: string | null
          payment_link_id?: string | null
          payment_order_code?: number | null
          payment_reference?: string | null
          paid_at?: string | null
          checked_in_at?: string | null
          ticket_emailed_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          qr_code?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_amount: number
          user_id: string
        }
        Update: {
          payment_checkout_url?: string | null
          payment_expires_at?: string | null
          payment_link_id?: string | null
          payment_order_code?: number | null
          payment_reference?: string | null
          paid_at?: string | null
          checked_in_at?: string | null
          ticket_emailed_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          qr_code?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          banner_url: string | null
          category: string
          created_at: string
          description: string | null
          end_time: string
          id: string
          location: string
          slug: string
          start_time: string
          status: Database["public"]["Enums"]["event_status"]
          title: string
        }
        Insert: {
          banner_url?: string | null
          category: string
          created_at?: string
          description?: string | null
          end_time: string
          id?: string
          location: string
          slug: string
          start_time: string
          status?: Database["public"]["Enums"]["event_status"]
          title: string
        }
        Update: {
          banner_url?: string | null
          category?: string
          created_at?: string
          description?: string | null
          end_time?: string
          id?: string
          location?: string
          slug?: string
          start_time?: string
          status?: Database["public"]["Enums"]["event_status"]
          title?: string
        }
        Relationships: []
      }
      payment_logs: {
        Row: {
          amount: number | null
          booking_id: string | null
          created_at: string
          id: number
          message: string | null
          order_code: number | null
          reference: string | null
          result: string
          source: string
        }
        Insert: {
          amount?: number | null
          booking_id?: string | null
          created_at?: string
          id?: never
          message?: string | null
          order_code?: number | null
          reference?: string | null
          result: string
          source: string
        }
        Update: {
          amount?: number | null
          booking_id?: string | null
          created_at?: string
          id?: never
          message?: string | null
          order_code?: number | null
          reference?: string | null
          result?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_logs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      ticket_types: {
        Row: {
          available_quantity: number
          event_id: string
          id: string
          name: string
          price: number
          total_quantity: number
        }
        Insert: {
          available_quantity: number
          event_id: string
          id?: string
          name: string
          price: number
          total_quantity: number
        }
        Update: {
          available_quantity?: number
          event_id?: string
          id?: string
          name?: string
          price?: number
          total_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "ticket_types_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      confirm_booking_payment: {
        Args: { p_amount: number; p_order_code: number; p_reference: string }
        Returns: string
      }
      expire_booking: {
        Args: { p_booking_id: string; p_expected_order_code?: number | null }
        Returns: string
      }
      check_in_booking: {
        Args: { p_qr_code: string }
        Returns: Json
      }
      cancel_booking: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      create_booking: {
        Args: { p_event_id: string; p_items: Json }
        Returns: string
      }
      update_ticket_type: {
        Args: { p_id: string; p_name: string; p_price: number; p_total_quantity: number }
        Returns: undefined
      }
      is_admin: {
        Args: never
        Returns: boolean
      }
    }
    Enums: {
      booking_status: "pending" | "paid" | "cancelled"
      event_status: "draft" | "published" | "cancelled"
      user_role: "user" | "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T]
