// Debug script to test admin map access
// Add this to your admin screen to debug trip location visibility

console.log('🔍 Admin Map Debug Info:');
console.log('User Role:', user?.profile?.role);
console.log('Active Trips Count:', activeTrips?.length);
console.log('Active Trips Data:', activeTrips);
console.log('Is Loading:', isLoading);
console.log('Error:', error);

// Check if trips have location data
if (activeTrips) {
  activeTrips.forEach((trip, index) => {
    console.log(`Trip ${index + 1}:`, {
      id: trip.id,
      driver: trip.driver?.full_name,
      hasLocation: !!trip.current_location,
      location: trip.current_location ? {
        lat: trip.current_location.latitude,
        lng: trip.current_location.longitude
      } : 'No location data'
    });
  });
}
