// Location utilities and helpers


export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
}

export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in kilometers
  return distance;
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

export const formatDistance = (distanceInKm: number): string => {
  if (distanceInKm < 1) {
    return `${Math.round(distanceInKm * 1000)}m`;
  }
  return `${distanceInKm.toFixed(1)}km`;
};

export const isValidCoordinate = (lat: number, lng: number): boolean => {
  return (
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !isNaN(lat) &&
    !isNaN(lng)
  );
};

export const isValidCoordinateWithNulls = (lat: number | null | undefined, lng: number | null | undefined): boolean => {
  return (
    lat != null &&
    lng != null &&
    !isNaN(lat) &&
    !isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
};

export const validateMapRegion = (region: {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}): boolean => {
  return (
    isValidCoordinate(region.latitude, region.longitude) &&
    region.latitudeDelta > 0 &&
    region.longitudeDelta > 0 &&
    !isNaN(region.latitudeDelta) &&
    !isNaN(region.longitudeDelta)
  );
};

export const createSafeMapRegion = (
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  latitudeDelta: number = 0.01,
  longitudeDelta: number = 0.01
): {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
} => {
  // Default to 0,0 if invalid (will be updated with user location)
  const defaultLat = 0;
  const defaultLng = 0;
  
  if (isValidCoordinateWithNulls(latitude, longitude)) {
    return {
      latitude: latitude!,
      longitude: longitude!,
      latitudeDelta,
      longitudeDelta,
    };
  }
  
  return {
    latitude: defaultLat,
    longitude: defaultLng,
    latitudeDelta,
    longitudeDelta,
  };
};

export const getCurrentLocation = (): Promise<LocationData> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString(),
        };
        resolve(location);
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
};

export const watchLocation = (
  onLocationUpdate: (location: LocationData) => void,
  onError?: (error: GeolocationPositionError) => void
): number | null => {
  if (!navigator.geolocation) {
    onError?.(new Error('Geolocation is not supported') as any);
    return null;
  }

  return navigator.geolocation.watchPosition(
    (position) => {
      const location: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: new Date().toISOString(),
      };
      onLocationUpdate(location);
    },
    onError,
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 5000,
    }
  );
};

export const stopWatchingLocation = (watchId: number): void => {
  navigator.geolocation.clearWatch(watchId);
};

export const getBoundingBox = (
  locations: LocationData[],
  padding: number = 0.01
): {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
} => {
  if (locations.length === 0) {
    return {
      minLat: 0,
      maxLat: 0,
      minLng: 0,
      maxLng: 0,
    };
  }

  const lats = locations.map(loc => loc.latitude);
  const lngs = locations.map(loc => loc.longitude);

  return {
    minLat: Math.min(...lats) - padding,
    maxLat: Math.max(...lats) + padding,
    minLng: Math.min(...lngs) - padding,
    maxLng: Math.max(...lngs) + padding,
  };
};
