# Admin/Operator Location Marker Update

## Overview
Updated the LeafletMapView component to hide the user's own location marker (red marker) when the logged-in account is admin or operator, as per the user's requirements.

## Changes Made

### 1. Updated User Location Marker Logic
**File**: `src/components/LeafletMapView.tsx`

#### Before:
```javascript
// Add user location if available
${currentLocation ? `
  userMarker = L.circleMarker([${currentLocation.latitude}, ${currentLocation.longitude}], {
    radius: 8,
    fillColor: '#dc3545',
    color: 'white',
    weight: 2,
    opacity: 1,
    fillOpacity: 0.8
  }).addTo(map);
  
  userMarker.bindPopup('Your Location');
` : ''}
```

#### After:
```javascript
// Add user location if available and user is not admin/operator
${currentLocation && user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator' ? `
  userMarker = L.circleMarker([${currentLocation.latitude}, ${currentLocation.longitude}], {
    radius: 8,
    fillColor: '#dc3545',
    color: 'white',
    weight: 2,
    opacity: 1,
    fillOpacity: 0.8
  }).addTo(map);
  
  userMarker.bindPopup('Your Location');
` : ''}
```

### 2. Updated Location Tracking Logic
**File**: `src/components/LeafletMapView.tsx`

#### Before:
```typescript
const { currentLocation, isTracking, isVisible } = useLiveLocation({
  enabled: showUserLocation,
});
```

#### After:
```typescript
const { currentLocation, isTracking, isVisible } = useLiveLocation({
  enabled: showUserLocation && user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator',
});
```

## Behavior by User Role

### 🔴 **Passengers**
- ✅ **Red marker visible**: Shows their current location
- ✅ **Location tracking enabled**: Can track and share location
- ✅ **Location toggle works**: Can hide/show their location

### 🔴 **Drivers**
- ✅ **Red marker visible**: Shows their current location
- ✅ **Location tracking enabled**: Can track and share location
- ✅ **Location toggle works**: Can hide/show their location

### 🔴 **Operators**
- ❌ **Red marker hidden**: No location marker on map
- ❌ **Location tracking disabled**: No location tracking
- ❌ **Location toggle disabled**: No location sharing

### 🔴 **Admins**
- ❌ **Red marker hidden**: No location marker on map
- ❌ **Location tracking disabled**: No location tracking
- ❌ **Location toggle disabled**: No location sharing

## Technical Implementation

### Role Check Logic
```typescript
// Check if user is admin or operator
user?.profile?.role !== 'admin' && user?.profile?.role !== 'operator'

// Applied in two places:
// 1. useLiveLocation hook enabled condition
// 2. User marker rendering condition
```

### Benefits
- **Consistent with previous requirements**: Aligns with admin/operator location visibility rules
- **Performance improvement**: Admins/operators don't waste resources on location tracking
- **Cleaner interface**: No unnecessary markers for admin/operator users
- **Security**: Admins/operators don't accidentally share their location

## Summary

The red location marker (user's own location) is now hidden for admin and operator accounts, while remaining visible for passengers and drivers. This provides a cleaner interface for administrative users who don't need to see their own location on the map.

**Result**: 
- ✅ **Passengers & Drivers**: See their red location marker
- ❌ **Admins & Operators**: No red location marker visible
