// Shared types for the Abang ride-sharing app

export interface User {
  id: string;
  email: string;
  password?: string;
  role: 'passenger' | 'driver' | 'operator' | 'admin';
  full_name?: string;
  phone?: string;
  is_visible: boolean;
  operator_id?: string; // For drivers: which operator they belong to
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  plate_number: string;
  capacity: number;
  operator_id: string; // Which operator owns this vehicle
  driver_id?: string; // Currently claimed driver
  status: 'available' | 'in_use' | 'maintenance';
  current_latitude?: number;
  current_longitude?: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface Trip {
  id: string;
  vehicle_id: string;
  driver_id: string;
  start_location: string;
  end_location: string;
  started_at?: string;
  ended_at?: string;
  eta?: string;
  speed?: number;
  onboard_passengers: number;
  status: 'active' | 'completed' | 'cancelled';
  route_id?: string;
  is_shift_active?: boolean;
  shift_ended_by?: string;
  created_at: string;
  updated_at: string;
}

export interface TripLocation {
  id: string;
  trip_id: string;
  vehicle_id: string;
  user_id: string; // Driver updating location
  latitude: number;
  longitude: number;
  recorded_at: string;
}

export interface PassengerTrip {
  id: string;
  trip_id: string;
  passenger_id: string;
  boarded_at?: string; // When passenger boarded the vehicle
  alighted_at?: string; // When passenger left
  pickup_location?: string;
  dropoff_location?: string;
  fare_amount?: number;
  status: 'boarding' | 'onboard' | 'completed' | 'cancelled';
  created_at: string;
}


// Extended types with relationships
export interface VehicleWithDriver extends Vehicle {
  driver?: User;
  operator?: User;
}

export interface TripWithDetails extends Trip {
  vehicle?: Vehicle;
  driver?: User;
  passenger_trips?: PassengerTrip[];
  locations?: TripLocation[];
}

export interface UserWithOperator extends User {
  operator?: User;
  vehicles?: Vehicle[]; // For drivers
  trips?: Trip[]; // For drivers
  passenger_trips?: PassengerTrip[]; // For passengers
}

export interface UserWithVehicleInfo extends User {
  assigned_vehicle?: string | null; // For drivers: plate number of assigned vehicle
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Home: undefined;
  Map: undefined;
  Profile: undefined;
};

// API Response types
export interface ApiResponse<T> {
  data: T | null;
  error: any;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  limit: number;
}
