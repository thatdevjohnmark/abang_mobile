// App constants and configuration values

export const APP_CONFIG = {
  name: 'Abang',
  version: '1.0.0',
  description: 'Vehicle tracking and management system',
};

export const API_CONFIG = {
  timeout: 10000, // 10 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
};

export const MAP_CONFIG = {
  defaultRegion: {
    latitude: 14.5995, // ✅ FIXED: Philippines coordinates (Manila)
    longitude: 120.9842,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },
  zoomLevels: {
    min: 0.01,
    max: 20,
    default: 0.05,
  },
  updateInterval: 5000, // 5 seconds
};

export const VEHICLE_TYPES = {
  motorcycle: {
    label: 'Motorcycle',
    icon: '🏍️',
    color: '#4caf50',
  },
  car: {
    label: 'Car',
    icon: '🚗',
    color: '#2196f3',
  },
  truck: {
    label: 'Truck',
    icon: '🚛',
    color: '#ff9800',
  },
} as const;

export const VEHICLE_STATUS = {
  active: {
    label: 'Active',
    color: '#4caf50',
    icon: '🟢',
  },
  inactive: {
    label: 'Inactive',
    color: '#9e9e9e',
    icon: '⚫',
  },
  maintenance: {
    label: 'Maintenance',
    color: '#ff9800',
    icon: '🔧',
  },
} as const;

export const USER_ROLES = {
  admin: 'Admin',
  dispatcher: 'Dispatcher',
  viewer: 'Viewer',
} as const;

export const STORAGE_KEYS = {
  userToken: '@abang_user_token',
  userProfile: '@abang_user_profile',
  lastLocation: '@abang_last_location',
  settings: '@abang_settings',
} as const;

export const PERMISSIONS = {
  location: 'location',
  camera: 'camera',
  notifications: 'notifications',
} as const;

export const NOTIFICATION_TYPES = {
  vehicleUpdate: 'vehicle_update',
  emergency: 'emergency',
  maintenance: 'maintenance',
  system: 'system',
} as const;
