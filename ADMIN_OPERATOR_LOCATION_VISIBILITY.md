# Admin and Operator Location Visibility Rules

## 🎯 **Updated Location Visibility Rules**

### **Admin Role**
- ✅ **Can see**: All active trips from all operators
- ❌ **Cannot see**: Their own location (not shared)
- 📊 **Status**: "X active trips (all operators)"

### **Operator Role**  
- ✅ **Can see**: Only trips from their own fleet/vehicles
- ❌ **Cannot see**: Their own location (not shared)
- 📊 **Status**: "X active trips (your fleet)"

### **Driver Role**
- ✅ **Can see**: Passenger locations (for pickup)
- ✅ **Shares**: Their own location when on active trips
- 📊 **Status**: "X passengers nearby"

### **Passenger Role**
- ✅ **Can see**: All active trips with driver locations
- ❌ **Cannot see**: Other passengers (privacy)
- 📊 **Status**: "X active trips available"

## 🔧 **Implementation Changes**

### **1. Updated `useActiveTripsWithLocation` Hook**
```typescript
// Role-based trip filtering
if (user?.profile?.role === 'operator') {
  // Operators can only see trips from their own vehicles/drivers
  query = query.eq('vehicle.operator_id', user.id);
}
// Admins can see all trips (no additional filter needed)
```

### **2. Updated `useLiveLocation` Hook**
```typescript
// Only drivers should share their location
if (isDriver && !isAdminOrOperator) {
  // Insert location record for drivers only
} else if (user.profile?.role === 'passenger') {
  // Passengers don't share location
} else {
  // Admin/Operator don't share location at all
}
```

### **3. Updated Status Messages**
- **Admin**: "X active trips (all operators)"
- **Operator**: "X active trips (your fleet)"  
- **Passenger**: "X active trips available"

## 🗄️ **Database Structure**

### **Trip Filtering Logic**
```sql
-- For Operators: Only show trips from their vehicles
SELECT * FROM trips 
WHERE status = 'active' 
AND vehicle_id IN (
  SELECT id FROM vehicles 
  WHERE operator_id = 'operator-user-id'
);

-- For Admins: Show all active trips
SELECT * FROM trips 
WHERE status = 'active';
```

### **Location Sharing Logic**
```sql
-- Only drivers insert location records
INSERT INTO locations (trip_id, vehicle_id, user_id, latitude, longitude)
WHERE user_id IN (
  SELECT id FROM users WHERE role = 'driver'
);
```

## 🎯 **User Experience**

### **Admin Dashboard**
- **Overview**: See all trips across all operators
- **Monitoring**: Track system-wide performance
- **Privacy**: Own location not shared with anyone

### **Operator Dashboard**
- **Fleet Management**: See only their own trips
- **Driver Monitoring**: Track their drivers' locations
- **Privacy**: Own location not shared with anyone

### **Driver App**
- **Trip Management**: Share location when on active trips
- **Passenger Pickup**: See passenger locations for pickup
- **Real-time Updates**: Location shared with passengers

### **Passenger App**
- **Trip Selection**: See all available trips
- **Real-time Tracking**: See driver locations
- **Privacy**: Other passengers not visible

## 🔒 **Privacy & Security**

### **Location Privacy**
- ✅ **Admin/Operator**: Location never shared
- ✅ **Drivers**: Location shared only when on active trips
- ✅ **Passengers**: Location not stored/shared

### **Data Access**
- ✅ **Admin**: Full system access
- ✅ **Operator**: Only their fleet data
- ✅ **Drivers**: Only their trip data
- ✅ **Passengers**: Only available trips

## 🚀 **Benefits**

1. **Clear Role Separation**: Each role sees only what they need
2. **Privacy Protection**: Admin/operator locations not shared
3. **Efficient Monitoring**: Operators see only their fleet
4. **System Overview**: Admins see complete picture
5. **Driver Focus**: Drivers see passengers for pickup

The system now properly respects role-based access and privacy requirements! 🎯
