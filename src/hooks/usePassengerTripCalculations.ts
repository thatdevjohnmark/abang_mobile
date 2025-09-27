import { useEffect, useRef, useState } from 'react';
import {
    calculateETA,
    calculateSpeed,
    ETACalculation,
    formatETA,
    formatSpeed,
    Location,
    SpeedCalculation
} from '../utils/locationCalculations';
import { useActiveTripsWithLocation } from './useActiveTripsWithLocation';
import { useAuth } from './useAuth';
import { useLiveLocation } from './useLiveLocation';

export interface PassengerTripCalculations {
  speed: SpeedCalculation;
  eta: ETACalculation;
  formattedSpeed: string;
  formattedETA: string;
  isLoading: boolean;
  error: string | null;
}

export function usePassengerTripCalculations(selectedTripId?: string): PassengerTripCalculations {
  const { user } = useAuth();
  const { activeTrips } = useActiveTripsWithLocation();
  const { currentLocation } = useLiveLocation();
  
  const [speed, setSpeed] = useState<SpeedCalculation>({
    speed: 0,
    isValid: false,
    lastUpdate: Date.now()
  });
  
  const [eta, setEta] = useState<ETACalculation>({
    eta: 0,
    distance: 0,
    isValid: false
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Store previous driver location for speed calculation
  const previousDriverLocation = useRef<Location | null>(null);
  const speedHistory = useRef<number[]>([]);
  
  // Find the specific trip that was selected by the passenger
  const relevantTrip = selectedTripId 
    ? activeTrips?.find(trip => trip.id === selectedTripId && trip.status === 'active' && trip.current_location)
    : null;

  useEffect(() => {
    if (!relevantTrip || !currentLocation || !relevantTrip.current_location) {
      setSpeed({
        speed: 0,
        isValid: false,
        lastUpdate: Date.now()
      });
      setEta({
        eta: 0,
        distance: 0,
        isValid: false
      });
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const driverLocation: Location = {
        latitude: relevantTrip.current_location.latitude,
        longitude: relevantTrip.current_location.longitude,
        timestamp: new Date(relevantTrip.current_location.recorded_at).getTime()
      };

      // Calculate speed if we have a previous location
      if (previousDriverLocation.current) {
        const speedCalc = calculateSpeed(previousDriverLocation.current, driverLocation);
        
        // Keep a rolling average of speed for more stable readings
        if (speedCalc.isValid) {
          speedHistory.current.push(speedCalc.speed);
          
          // Keep only last 5 speed readings for average
          if (speedHistory.current.length > 5) {
            speedHistory.current.shift();
          }
          
          // Calculate average speed
          const avgSpeed = speedHistory.current.reduce((sum, s) => sum + s, 0) / speedHistory.current.length;
          
          setSpeed({
            speed: Math.round(avgSpeed * 10) / 10,
            isValid: true,
            lastUpdate: driverLocation.timestamp || Date.now()
          });
        }
      }

      // Update previous location
      previousDriverLocation.current = driverLocation;

      // Calculate ETA to passenger's location
      const etaCalc = calculateETA(
        driverLocation,
        currentLocation,
        speed.speed
      );
      
      setEta(etaCalc);

      console.log('📊 Passenger Trip Calculations:', {
        driverSpeed: speed.speed,
        etaToPassenger: etaCalc.eta,
        distanceToPassenger: etaCalc.distance,
        speedValid: speed.isValid,
        etaValid: etaCalc.isValid
      });

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to calculate trip metrics';
      setError(errorMessage);
      console.error('❌ Error in passenger trip calculations:', err);
    } finally {
      setIsLoading(false);
    }
  }, [relevantTrip, currentLocation, speed.speed]);

  // Format the values for display
  const formattedSpeed = speed.isValid ? formatSpeed(speed.speed) : 'Calculating...';
  const formattedETA = eta.isValid ? formatETA(eta.eta) : 'Calculating...';

  return {
    speed,
    eta,
    formattedSpeed,
    formattedETA,
    isLoading,
    error
  };
}
