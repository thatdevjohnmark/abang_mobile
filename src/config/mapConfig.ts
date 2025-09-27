// Map configuration for different user roles
export interface MapFeatures {
  showVehicles: boolean;
  showDrivers: boolean;
  showPassengers: boolean;
  showRoutes: boolean;
  allowSearch: boolean;
  allowFilters: boolean;
  showUserLocation: boolean;
  allowMarkerInteraction: boolean;
  showGeofencing: boolean;
  showTripData: boolean;
  allowLocationTracking: boolean;
}

export interface MapDataQueries {
  vehicles: boolean;
  drivers: boolean;
  passengers: boolean;
  trips: boolean;
  routes: boolean;
}

export interface MapPermissions {
  canViewAll: boolean;
  canViewOwnOnly: boolean;
  canEdit: boolean;
  canTrackLocation: boolean;
}

export interface MapConfig {
  role: 'admin' | 'operator' | 'driver' | 'passenger';
  features: MapFeatures;
  dataQueries: MapDataQueries;
  permissions: MapPermissions;
  searchPlaceholder: string;
  defaultRegion: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  };
}

export const MAP_CONFIGS: Record<string, MapConfig> = {
  admin: {
    role: 'admin',
    features: {
      showVehicles: true,
      showDrivers: true,
      showPassengers: false,
      showRoutes: true,
      allowSearch: true,
      allowFilters: true,
      showUserLocation: false, // ✅ REMOVED: Admin doesn't need to see own location
      allowMarkerInteraction: true,
      showGeofencing: false,
      showTripData: true,
      allowLocationTracking: false, // ✅ REMOVED: Admin doesn't need location tracking
    },
    dataQueries: {
      vehicles: true,
      drivers: true,
      passengers: false,
      trips: true,
      routes: true,
    },
    permissions: {
      canViewAll: true,
      canViewOwnOnly: false,
      canEdit: true,
      canTrackLocation: false, // ✅ REMOVED: Admin cannot track location
    },
    searchPlaceholder: 'Search vehicles with drivers or drivers...',
    defaultRegion: {
      latitude: 14.5995, // ✅ FIXED: Philippines coordinates
      longitude: 120.9842,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    },
  },
  operator: {
    role: 'operator',
    features: {
      showVehicles: true,
      showDrivers: true,
      showPassengers: false,
      showRoutes: true,
      allowSearch: true,
      allowFilters: true,
      showUserLocation: false, // ✅ FIXED: Operator doesn't need to see own location
      allowMarkerInteraction: true,
      showGeofencing: false,
      showTripData: true,
      allowLocationTracking: false, // ✅ FIXED: Operator doesn't track own location
    },
    dataQueries: {
      vehicles: true,
      drivers: true,
      passengers: false,
      trips: true,
      routes: true,
    },
    permissions: {
      canViewAll: false,
      canViewOwnOnly: true,
      canEdit: true,
      canTrackLocation: false, // ✅ FIXED: Operator cannot track own location
    },
    searchPlaceholder: 'Search vehicles with drivers or drivers...',
    defaultRegion: {
      latitude: 14.5995, // ✅ FIXED: Philippines coordinates (Manila)
      longitude: 120.9842,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    },
  },
  driver: {
    role: 'driver',
    features: {
      showVehicles: true, // ✅ FIXED: Enable vehicle display
      showDrivers: false,
      showPassengers: true,
      showRoutes: true,
      allowSearch: false,
      allowFilters: false,
      showUserLocation: true,
      allowMarkerInteraction: true, // ✅ FIXED: Enable marker interaction
      showGeofencing: true,
      showTripData: true,
      allowLocationTracking: true,
    },
    dataQueries: {
      vehicles: true, // ✅ FIXED: Enable vehicle data queries
      drivers: false,
      passengers: true,
      trips: true,
      routes: true,
    },
    permissions: {
      canViewAll: false,
      canViewOwnOnly: true,
      canEdit: false,
      canTrackLocation: true,
    },
    searchPlaceholder: 'Search passengers...',
    defaultRegion: {
      latitude: 14.5995, // ✅ FIXED: Philippines coordinates (Manila)
      longitude: 120.9842,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    },
  },
  passenger: {
    role: 'passenger',
    features: {
      showVehicles: true,
      showDrivers: true, // ✅ FIXED: Enable driver visibility for passengers
      showPassengers: false,
      showRoutes: true,
      allowSearch: true,
      allowFilters: false,
      showUserLocation: true,
      allowMarkerInteraction: true,
      showGeofencing: false,
      showTripData: false,
      allowLocationTracking: true, // ✅ FIXED: Enable location tracking for passengers
    },
    dataQueries: {
      vehicles: true,
      drivers: true, // ✅ FIXED: Enable driver data queries for passengers
      passengers: false,
      trips: false,
      routes: true,
    },
    permissions: {
      canViewAll: false,
      canViewOwnOnly: false,
      canEdit: false,
      canTrackLocation: true, // ✅ FIXED: Enable location tracking for passengers
    },
    searchPlaceholder: 'Search available vehicles...',
    defaultRegion: {
      latitude: 14.5995, // ✅ FIXED: Philippines coordinates (Manila)
      longitude: 120.9842,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    },
  },
};

export const getMapConfig = (userRole: string): MapConfig => {
  return MAP_CONFIGS[userRole] || MAP_CONFIGS.passenger;
};
