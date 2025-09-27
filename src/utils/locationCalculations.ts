/**
 * Utility functions for location-based calculations
 * Used for computing speed and ETA on the passenger side
 */

export interface Location {
  latitude: number;
  longitude: number;
  timestamp?: number;
}

export interface SpeedCalculation {
  speed: number; // km/h
  isValid: boolean;
  lastUpdate: number;
}

export interface ETACalculation {
  eta: number; // minutes
  distance: number; // km
  isValid: boolean;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param lat1 Latitude of first point
 * @param lon1 Longitude of first point
 * @param lat2 Latitude of second point
 * @param lon2 Longitude of second point
 * @returns Distance in kilometers
 */
export const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Convert degrees to radians
 */
const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

/**
 * Calculate speed based on two location points
 * @param location1 Previous location
 * @param location2 Current location
 * @returns Speed calculation result
 */
export const calculateSpeed = (
  location1: Location,
  location2: Location
): SpeedCalculation => {
  if (!location1.timestamp || !location2.timestamp) {
    return {
      speed: 0,
      isValid: false,
      lastUpdate: Date.now()
    };
  }

  const distance = calculateDistance(
    location1.latitude,
    location1.longitude,
    location2.latitude,
    location2.longitude
  );

  const timeDiff = (location2.timestamp - location1.timestamp) / 1000; // seconds
  const speed = timeDiff > 0 ? (distance / timeDiff) * 3600 : 0; // km/h

  return {
    speed: Math.round(speed * 10) / 10, // Round to 1 decimal place
    isValid: timeDiff > 0 && distance > 0.001, // Valid if time > 0 and distance > 1m
    lastUpdate: location2.timestamp
  };
};

/**
 * Calculate ETA to destination
 * @param currentLocation Passenger's current location
 * @param destinationLocation Trip destination
 * @param currentSpeed Current speed in km/h
 * @returns ETA calculation result
 */
export const calculateETA = (
  currentLocation: Location,
  destinationLocation: Location,
  currentSpeed: number
): ETACalculation => {
  const distance = calculateDistance(
    currentLocation.latitude,
    currentLocation.longitude,
    destinationLocation.latitude,
    destinationLocation.longitude
  );

  if (currentSpeed <= 0 || distance <= 0) {
    return {
      eta: 0,
      distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
      isValid: false
    };
  }

  const eta = (distance / currentSpeed) * 60; // Convert to minutes

  return {
    eta: Math.round(eta),
    distance: Math.round(distance * 100) / 100,
    isValid: true
  };
};

/**
 * Format speed for display
 * @param speed Speed in km/h
 * @returns Formatted speed string
 */
export const formatSpeed = (speed: number): string => {
  if (speed < 1) return '0 km/h';
  return `${speed} km/h`;
};

/**
 * Format ETA for display
 * @param eta ETA in minutes
 * @returns Formatted ETA string
 */
export const formatETA = (eta: number): string => {
  if (eta < 1) return 'Arriving now';
  if (eta < 60) return `${eta} min`;
  
  const hours = Math.floor(eta / 60);
  const minutes = eta % 60;
  
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

/**
 * Format distance for display
 * @param distance Distance in kilometers
 * @returns Formatted distance string
 */
export const formatDistance = (distance: number): string => {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  }
  return `${distance} km`;
};
