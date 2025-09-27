// Generated types from Supabase for Abang ride-sharing app
// Run: npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/supabase.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          password: string | null
          role: 'passenger' | 'driver' | 'operator' | 'admin'
          full_name: string | null
          phone: string | null
          is_visible: boolean
          operator_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          password?: string | null
          role?: 'passenger' | 'driver' | 'operator' | 'admin'
          full_name?: string | null
          phone?: string | null
          is_visible?: boolean
          operator_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          password?: string | null
          role?: 'passenger' | 'driver' | 'operator' | 'admin'
          full_name?: string | null
          phone?: string | null
          is_visible?: boolean
          operator_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      vehicles: {
        Row: {
          id: string
          plate_number: string
          capacity: number
          operator_id: string
          driver_id: string | null
          status: 'available' | 'in_use' | 'maintenance'
          current_latitude: number | null
          current_longitude: number | null
          is_visible: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          plate_number: string
          capacity: number
          operator_id: string
          driver_id?: string | null
          status?: 'available' | 'in_use' | 'maintenance'
          current_latitude?: number | null
          current_longitude?: number | null
          is_visible?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          plate_number?: string
          capacity?: number
          operator_id?: string
          driver_id?: string | null
          status?: 'available' | 'in_use' | 'maintenance'
          current_latitude?: number | null
          current_longitude?: number | null
          is_visible?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vehicles_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vehicles_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      trips: {
        Row: {
          id: string
          vehicle_id: string
          driver_id: string
          start_location: string
          end_location: string
          started_at: string | null
          ended_at: string | null
          eta: string | null
          speed: number | null
          onboard_passengers: number
          total_passengers_boarded: number
          status: 'active' | 'completed' | 'cancelled'
          route_id: string | null
          is_shift_active: boolean | null
          shift_ended_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vehicle_id: string
          driver_id: string
          start_location: string
          end_location: string
          started_at?: string | null
          ended_at?: string | null
          eta?: string | null
          speed?: number | null
          onboard_passengers?: number
          total_passengers_boarded?: number
          status?: 'active' | 'completed' | 'cancelled'
          route_id?: string | null
          is_shift_active?: boolean | null
          shift_ended_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          vehicle_id?: string
          driver_id?: string
          start_location?: string
          end_location?: string
          started_at?: string | null
          ended_at?: string | null
          eta?: string | null
          speed?: number | null
          onboard_passengers?: number
          total_passengers_boarded?: number
          status?: 'active' | 'completed' | 'cancelled'
          route_id?: string | null
          is_shift_active?: boolean | null
          shift_ended_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trips_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trips_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          }
        ]
      }
      locations: {
        Row: {
          id: string
          trip_id: string
          vehicle_id: string
          user_id: string
          latitude: number
          longitude: number
          recorded_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          vehicle_id: string
          user_id: string
          latitude: number
          longitude: number
          recorded_at?: string
        }
        Update: {
          id?: string
          trip_id?: string
          vehicle_id?: string
          user_id?: string
          latitude?: number
          longitude?: number
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_vehicle_id_fkey"
            columns: ["vehicle_id"]
            isOneToOne: false
            referencedRelation: "vehicles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "locations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      passenger_trips: {
        Row: {
          id: string
          trip_id: string
          passenger_id: string
          boarded_at: string | null
          alighted_at: string | null
          pickup_location: string | null
          dropoff_location: string | null
          fare_amount: number | null
          status: 'boarding' | 'onboard' | 'completed' | 'cancelled'
          created_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          passenger_id: string
          boarded_at?: string | null
          alighted_at?: string | null
          pickup_location?: string | null
          dropoff_location?: string | null
          fare_amount?: number | null
          status?: 'boarding' | 'onboard' | 'completed' | 'cancelled'
          created_at?: string
        }
        Update: {
          id?: string
          trip_id?: string
          passenger_id?: string
          boarded_at?: string | null
          alighted_at?: string | null
          pickup_location?: string | null
          dropoff_location?: string | null
          fare_amount?: number | null
          status?: 'boarding' | 'onboard' | 'completed' | 'cancelled'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "passenger_trips_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passenger_trips_passenger_id_fkey"
            columns: ["passenger_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_vehicle: {
        Args: {
          vehicle_uuid: string
        }
        Returns: boolean
      }
      release_vehicle: {
        Args: {
          vehicle_uuid: string
        }
        Returns: boolean
      }
      update_vehicle_location: {
        Args: {
          vehicle_uuid: string
          lat: number
          lng: number
        }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
