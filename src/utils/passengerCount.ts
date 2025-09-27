import { supabase } from '../api/supabase';

/**
 * Get the actual passenger count for a trip based on passenger_trips table
 */
export const getActualPassengerCount = async (tripId: string): Promise<number> => {
  try {
    const { count, error } = await supabase
      .from('passenger_trips')
      .select('*', { count: 'exact', head: true })
      .eq('trip_id', tripId)
      .eq('status', 'onboard');

    if (error) {
      console.error('Error getting actual passenger count:', error);
      return 0;
    }

    return count || 0;
  } catch (err) {
    console.error('Error in getActualPassengerCount:', err);
    return 0;
  }
};

/**
 * Update trip passenger count with actual count from passenger_trips table
 */
export const updateTripPassengerCount = async (tripId: string): Promise<boolean> => {
  try {
    const actualCount = await getActualPassengerCount(tripId);
    
    const { error } = await supabase
      .from('trips')
      .update({ 
        onboard_passengers: actualCount,
        updated_at: new Date().toISOString()
      })
      .eq('id', tripId);

    if (error) {
      console.error('Error updating trip passenger count:', error);
      return false;
    }

    console.log(`✅ Updated trip ${tripId} passenger count to ${actualCount}`);
    return true;
  } catch (err) {
    console.error('Error in updateTripPassengerCount:', err);
    return false;
  }
};

/**
 * Get passenger count for multiple trips
 */
export const getMultipleTripPassengerCounts = async (tripIds: string[]): Promise<Record<string, number>> => {
  try {
    const { data, error } = await supabase
      .from('passenger_trips')
      .select('trip_id')
      .in('trip_id', tripIds)
      .eq('status', 'onboard');

    if (error) {
      console.error('Error getting multiple trip passenger counts:', error);
      return {};
    }

    // Count passengers per trip
    const counts: Record<string, number> = {};
    tripIds.forEach(tripId => {
      counts[tripId] = 0;
    });

    data?.forEach(record => {
      counts[record.trip_id] = (counts[record.trip_id] || 0) + 1;
    });

    return counts;
  } catch (err) {
    console.error('Error in getMultipleTripPassengerCounts:', err);
    return {};
  }
};
