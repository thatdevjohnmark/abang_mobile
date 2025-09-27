# Realtime Location Sharing System

This system enables real-time location sharing between drivers and passengers using Expo Location and Supabase Realtime.

## Features

- **Continuous GPS Tracking**: Uses `expo-location` with `watchPositionAsync`
- **Database Updates**: Upserts location data every 5 seconds or 5 meters
- **Realtime Subscriptions**: Live updates via Supabase Realtime
- **Visibility Control**: Toggle location sharing on/off
- **Map Integration**: React Native Maps with custom markers
- **Role-based Access**: Different behavior for drivers vs passengers

## Database Schema

### Tables Required

```sql
-- Driver locations table
CREATE TABLE public.driver_locations (
  user_id uuid NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  is_visible boolean DEFAULT true,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT driver_locations_pkey PRIMARY KEY (user_id),
  CONSTRAINT driver_locations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);

-- Passenger locations table
CREATE TABLE public.passenger_locations (
  passenger_id uuid NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  is_visible boolean DEFAULT true,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT passenger_locations_pkey PRIMARY KEY (passenger_id),
  CONSTRAINT passenger_locations_passenger_id_fkey FOREIGN KEY (passenger_id) REFERENCES public.users(id)
);
```

### Database Setup

Run the SQL script to add the `is_visible` column and indexes:

```bash
# Apply the database updates
psql -d your_database -f update_location_tables.sql
```

## Hooks

### 1. `useLiveLocation` Hook

Tracks the current user's location and updates the database.

```typescript
import { useLiveLocation } from '../hooks/useLiveLocation';

const {
  currentLocation,
  isTracking,
  error,
  isVisible,
  startTracking,
  stopTracking,
  toggleVisibility,
  hasPermission
} = useLiveLocation({
  enabled: true,           // Auto-start tracking
  updateInterval: 5000,    // Update every 5 seconds
  distanceInterval: 5,     // Update every 5 meters
  accuracy: Location.Accuracy.High,
  isVisible: true          // Start as visible
});
```

**Features:**
- Continuous GPS tracking with `watchPositionAsync`
- Automatic database updates via upsert
- Permission handling (foreground + background)
- Distance and time-based update triggers
- Visibility toggle functionality

### 2. `useRealtimeLocations` Hook

Subscribes to other users' location updates via Supabase Realtime.

```typescript
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';

const {
  locations,
  isLoading,
  error,
  refresh
} = useRealtimeLocations({
  enabled: true,
  includeUserInfo: true
});
```

**Features:**
- Real-time location updates via Supabase Realtime
- Role-based table selection (drivers see passengers, passengers see drivers)
- User information inclusion
- Automatic subscription management

## Components

### `RealtimeLocationMap` Component

A complete map component that integrates both hooks.

```typescript
import RealtimeLocationMap from '../components/RealtimeLocationMap';

<RealtimeLocationMap
  enabled={true}
  showControls={true}
  initialRegion={{
    latitude: 14.5995,
    longitude: 120.9842,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  }}
/>
```

**Features:**
- Custom markers for current user and other users
- Real-time marker updates
- Control buttons (start/stop, visibility, refresh, center)
- Status indicators
- Role-based marker colors and icons

## Usage Examples

### Driver App Implementation

```typescript
import React from 'react';
import { View } from 'react-native';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';

export default function DriverApp() {
  // Track driver's own location
  const {
    currentLocation,
    isTracking,
    startTracking,
    stopTracking,
    toggleVisibility,
    isVisible
  } = useLiveLocation({
    enabled: true,
    updateInterval: 5000,
    distanceInterval: 5
  });

  // Receive passengers' locations
  const { locations: passengerLocations } = useRealtimeLocations({
    enabled: true,
    includeUserInfo: true
  });

  return (
    <View>
      {/* Your driver UI */}
      <Text>Tracking: {isTracking ? 'Active' : 'Stopped'}</Text>
      <Text>Visible: {isVisible ? 'Yes' : 'No'}</Text>
      <Text>Passengers nearby: {passengerLocations.length}</Text>
    </View>
  );
}
```

### Passenger App Implementation

```typescript
import React from 'react';
import { View } from 'react-native';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';

export default function PassengerApp() {
  // Track passenger's own location
  const {
    currentLocation,
    isTracking,
    startTracking,
    stopTracking,
    toggleVisibility,
    isVisible
  } = useLiveLocation({
    enabled: false, // Let user control
    updateInterval: 5000,
    distanceInterval: 5
  });

  // Receive drivers' locations
  const { locations: driverLocations } = useRealtimeLocations({
    enabled: true,
    includeUserInfo: true
  });

  return (
    <View>
      {/* Your passenger UI */}
      <Text>Sharing: {isTracking ? 'Active' : 'Stopped'}</Text>
      <Text>Visible: {isVisible ? 'Yes' : 'No'}</Text>
      <Text>Drivers available: {driverLocations.length}</Text>
    </View>
  );
}
```

## Map Integration

### Basic Map with Markers

```typescript
import React from 'react';
import MapView, { Marker } from 'react-native-maps';
import { useLiveLocation } from '../hooks/useLiveLocation';
import { useRealtimeLocations } from '../hooks/useRealtimeLocations';

export default function LocationMap() {
  const { currentLocation } = useLiveLocation({ enabled: true });
  const { locations: otherLocations } = useRealtimeLocations({ enabled: true });

  return (
    <MapView style={{ flex: 1 }}>
      {/* Current user marker */}
      {currentLocation && (
        <Marker
          coordinate={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
          }}
          title="Your Location"
          pinColor="red"
        />
      )}

      {/* Other users' markers */}
      {otherLocations.map((location) => (
        <Marker
          key={location.user_id}
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          title={location.user?.full_name || 'Unknown'}
          pinColor="blue"
        />
      ))}
    </MapView>
  );
}
```

## Configuration

### Location Settings

```typescript
const locationConfig = {
  updateInterval: 5000,        // 5 seconds
  distanceInterval: 5,         // 5 meters
  accuracy: Location.Accuracy.High,
  backgroundPermission: true   // Request background location
};
```

### Supabase Realtime Settings

Ensure your Supabase project has Realtime enabled:

1. Go to your Supabase dashboard
2. Navigate to Database → Replication
3. Enable Realtime for `driver_locations` and `passenger_locations` tables

### Permissions

Add to your `app.json`:

```json
{
  "expo": {
    "plugins": [
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "This app needs access to location when open and in the background to track your position for ride sharing.",
          "isIosBackgroundLocationEnabled": true,
          "isAndroidBackgroundLocationEnabled": true
        }
      ]
    ]
  }
}
```

## Performance Considerations

### Database Optimization

- **Indexes**: Created on `is_visible` and `updated_at` columns
- **Cleanup**: Optional function to remove old location records
- **Upsert**: Uses primary key upsert for efficient updates

### Location Tracking

- **Distance Filtering**: Only updates when moved > 5 meters
- **Time Filtering**: Only updates every 5 seconds minimum
- **Accuracy**: Uses high accuracy for better positioning
- **Background**: Supports background location tracking

### Realtime Subscriptions

- **Selective Updates**: Only subscribes to visible locations
- **User Info**: Optional user information inclusion
- **Error Handling**: Graceful handling of connection issues
- **Cleanup**: Automatic subscription cleanup on unmount

## Error Handling

### Common Issues

1. **Permission Denied**: Handle gracefully with user-friendly messages
2. **Network Issues**: Realtime subscriptions will auto-reconnect
3. **Database Errors**: Log errors but don't crash the app
4. **Location Unavailable**: Show appropriate fallback UI

### Debug Logging

Both hooks include comprehensive console logging:

```typescript
// Enable debug logging
console.log('📍 Location updated:', location);
console.log('🔄 Realtime update:', payload);
console.log('✅ Tracking started');
console.log('🛑 Tracking stopped');
```

## Security Considerations

### Row Level Security (RLS)

Consider adding RLS policies:

```sql
-- Allow users to update their own location
CREATE POLICY "Users can update own location" ON driver_locations
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow users to view visible locations
CREATE POLICY "Users can view visible locations" ON driver_locations
  FOR SELECT USING (is_visible = true);
```

### Data Privacy

- **Visibility Control**: Users can hide their location
- **Automatic Cleanup**: Old location data is automatically removed
- **Permission Requests**: Clear permission requests with explanations
- **User Control**: Users can start/stop tracking at any time

## Testing

### Manual Testing

1. **Driver App**: Start tracking, verify database updates
2. **Passenger App**: Start sharing, verify drivers can see location
3. **Visibility Toggle**: Test hiding/showing location
4. **Realtime Updates**: Verify live updates between apps
5. **Map Integration**: Test marker updates and positioning

### Automated Testing

```typescript
// Example test for location tracking
import { renderHook, act } from '@testing-library/react-hooks';
import { useLiveLocation } from '../hooks/useLiveLocation';

test('should start location tracking', async () => {
  const { result } = renderHook(() => useLiveLocation({ enabled: false }));
  
  await act(async () => {
    await result.current.startTracking();
  });
  
  expect(result.current.isTracking).toBe(true);
});
```

## Troubleshooting

### Common Problems

1. **Location not updating**: Check permissions and GPS settings
2. **Realtime not working**: Verify Supabase Realtime is enabled
3. **Database errors**: Check RLS policies and table permissions
4. **Performance issues**: Reduce update frequency or add distance filtering

### Debug Steps

1. Check console logs for error messages
2. Verify database table structure
3. Test Supabase connection
4. Check device location settings
5. Verify app permissions

## Future Enhancements

### Potential Improvements

1. **Geofencing**: Add arrival/departure notifications
2. **Route Tracking**: Store location history for routes
3. **Offline Support**: Cache locations when offline
4. **Battery Optimization**: Adaptive update intervals
5. **Analytics**: Location usage analytics
6. **Push Notifications**: Location-based notifications
