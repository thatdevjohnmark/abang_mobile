# 🗄️ Abang Database Setup Guide

## 📋 Overview

Your Abang ride-sharing system uses a **geofencing-based approach** without reservations. Here's what your database can do:

### 🎯 **System Features**

1. **Multi-Role System**: Passengers, Drivers, Operators, Admins
2. **Geofencing**: Passengers enter vehicle bubbles for automatic boarding
3. **Vehicle Claiming**: Drivers claim vehicles from their operator
4. **Real-time Tracking**: Live location updates during trips
5. **Trip Management**: Complete trip history and analytics

## 🏗️ **Database Schema**

### **USERS Table**
- **Multi-role system**: `passenger`, `driver`, `operator`, `admin`
- **Visibility toggle**: `is_visible` for map display
- **Operator hierarchy**: Drivers belong to operators

### **VEHICLES Table**
- **Capacity-based**: Not vehicle type, but passenger capacity
- **Operator ownership**: Each vehicle belongs to an operator
- **Driver assignment**: Currently claimed driver
- **Real-time location**: Current GPS coordinates
- **Visibility toggle**: Show/hide on map

### **TRIPS Table**
- **Active ride sessions**: Start/end locations, ETA, speed
- **Passenger count**: Real-time onboard passengers
- **Status tracking**: Active, completed, cancelled

### **LOCATIONS Table**
- **Real-time GPS**: Live location updates during trips
- **Historical data**: Complete trip path tracking
- **Driver updates**: Location updates from drivers

### **PASSENGER_TRIPS Table**
- **Trip history**: Complete passenger journey records
- **Geofence events**: Boarding/alighting timestamps
- **Fare tracking**: Trip costs and payments

### **GEOFENCE_EVENTS Table**
- **Event tracking**: Entered, exited, boarding confirmed
- **Location data**: GPS coordinates of events
- **Audit trail**: Complete geofence interaction history

## 🚀 **Setup Instructions**

### 1. **Create Supabase Project**
```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Create new project
supabase projects create abang-ride-sharing
```

### 2. **Run Database Setup**
```sql
-- Copy and paste the entire content of database_setup.sql
-- into your Supabase SQL Editor and execute
```

### 3. **Enable Real-time**
- Go to Database → Replication
- Enable real-time for: `vehicles`, `trips`, `locations`, `passenger_trips`, `geofence_events`

### 4. **Set up Authentication**
- Go to Authentication → Settings
- Enable Email authentication
- Configure email templates
- Set up redirect URLs

### 5. **Configure RLS Policies**
The setup script includes Row Level Security policies:
- Users can read their own data
- Operators can manage their fleet
- Drivers can update assigned vehicles
- Passengers can view their trip history

## 🔧 **Database Functions**

### **claim_vehicle(vehicle_uuid)**
- Allows drivers to claim available vehicles
- Restricts to vehicles from their operator
- Returns `true` if successful

### **release_vehicle(vehicle_uuid)**
- Allows drivers to release their claimed vehicle
- Returns `true` if successful

### **update_vehicle_location(vehicle_uuid, lat, lng)**
- Updates vehicle's current location
- Only works for vehicle's assigned driver
- Returns `true` if successful

## 📊 **What Each Role Can Do**

### **👥 Passengers**
- Toggle visibility on map
- Enter geofence bubbles for boarding
- View complete trip history
- Manage account settings

### **🚗 Drivers**
- Toggle visibility on map
- Claim vehicles from their operator
- Start/end trips
- Update location in real-time
- View trip history and earnings

### **🏢 Operators**
- Manage drivers and vehicles
- View fleet analytics
- Generate reports
- Monitor all trips

### **👑 Admins**
- Oversee entire system
- Manage operators
- System-wide analytics
- User management

## 🔄 **Real-time Features**

### **Live Updates**
- Vehicle locations
- Trip status changes
- Passenger boarding/alighting
- Geofence events

### **Subscriptions**
```typescript
// Subscribe to vehicle updates
supabase
  .channel('vehicles')
  .on('postgres_changes', 
    { event: '*', schema: 'public', table: 'vehicles' },
    (payload) => console.log('Vehicle update:', payload)
  )
  .subscribe()
```

## 📱 **Mobile App Integration**

### **Environment Variables**
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### **Key Features**
1. **Geofencing**: Detect when passengers enter vehicle bubbles
2. **Real-time Maps**: Live vehicle and passenger locations
3. **Trip Management**: Start/end trips, passenger count
4. **History**: Complete trip and location history
5. **Notifications**: Geofence events, trip updates

## 🧪 **Testing the Setup**

### **1. Create Test Data**
```sql
-- Create test operator
INSERT INTO users (email, role, full_name, is_visible) 
VALUES ('operator@test.com', 'operator', 'Test Operator', true);

-- Create test driver
INSERT INTO users (email, role, full_name, operator_id, is_visible) 
VALUES ('driver@test.com', 'driver', 'Test Driver', 
        (SELECT id FROM users WHERE email = 'operator@test.com'), true);

-- Create test vehicle
INSERT INTO vehicles (plate_number, capacity, operator_id, is_visible) 
VALUES ('ABC-123', 4, 
        (SELECT id FROM users WHERE email = 'operator@test.com'), true);
```

### **2. Test Functions**
```sql
-- Test claiming vehicle (as driver)
SELECT claim_vehicle('vehicle-uuid-here');

-- Test location update
SELECT update_vehicle_location('vehicle-uuid-here', 14.5995, 120.9842);
```

## 📈 **Analytics & Reporting**

### **Key Metrics**
- Total trips per day/week/month
- Average trip duration
- Passenger boarding/alighting patterns
- Vehicle utilization rates
- Driver performance metrics

### **Sample Queries**
```sql
-- Daily trip count
SELECT DATE(created_at) as date, COUNT(*) as trips
FROM trips 
WHERE created_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE(created_at)
ORDER BY date;

-- Vehicle utilization
SELECT v.plate_number, COUNT(t.id) as trip_count
FROM vehicles v
LEFT JOIN trips t ON v.id = t.vehicle_id
GROUP BY v.id, v.plate_number
ORDER BY trip_count DESC;
```

## 🔒 **Security Features**

- **Row Level Security**: Data access based on user role
- **Function Security**: Database functions with proper permissions
- **Real-time Security**: Secure real-time subscriptions
- **API Security**: Supabase's built-in security features

## 🚀 **Next Steps**

1. **Run the database setup script**
2. **Configure your Supabase project**
3. **Test the functions and policies**
4. **Set up your mobile app environment**
5. **Start building the geofencing features**

Your database is now ready to power a complete ride-sharing system with geofencing, real-time tracking, and multi-role management! 🎉
