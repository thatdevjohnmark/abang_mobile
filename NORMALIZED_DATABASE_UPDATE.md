# Normalized Database Update

## 🎯 **Database Normalization Complete**

You've successfully normalized the database by removing the separate `driver_locations` and `passenger_locations` tables and consolidating all location data into the `locations` table. This is a much cleaner and more normalized approach!

## ✅ **Code Updates Made**

### **1. Updated `useActiveTripsWithLocation` Hook**
- **File**: `src/hooks/useActiveTripsWithLocation.ts`
- **Changes**:
  - Now queries `locations` table instead of `driver_locations`
  - Uses `locations!trips_id_fkey` to get current location
  - Updated realtime subscription to listen to `locations` table
  - All locations are considered visible (no `is_visible` field)

### **2. Updated `useLiveLocation` Hook**
- **File**: `src/hooks/useLiveLocation.ts`
- **Changes**:
  - Drivers now insert records into `locations` table
  - Each location update creates a new record (no upsert)
  - Removed `driver_locations` and `passenger_locations` table references
  - Visibility is now handled at UI level, not database level
  - Passengers don't store location data (they don't have active trips)

### **3. Created RLS Policies**
- **File**: `create_locations_rls_policies.sql`
- **Policies**:
  - Everyone can view location data
  - Drivers can insert their own location records
  - Users can view locations for trips they're involved in
  - Helper functions for role checking

## 🗄️ **New Database Structure**

### **Locations Table**
```sql
CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id),
  user_id uuid NOT NULL REFERENCES users(id),
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  recorded_at timestamp with time zone DEFAULT now()
);
```

### **Key Benefits**
- ✅ **Normalized**: Single table for all location data
- ✅ **Trip-focused**: Location data is tied to trips
- ✅ **Historical**: All location updates are preserved
- ✅ **Cleaner**: No duplicate location tables

## 🔧 **Required Database Updates**

**Run this SQL script in your Supabase SQL editor:**

```sql
-- Enable RLS on locations table
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Everyone can view locations" ON public.locations
FOR SELECT USING (true);

CREATE POLICY "Drivers can insert their own locations" ON public.locations
FOR INSERT WITH CHECK (
  user_id = auth.uid() AND
  auth.is_driver()
);

-- Create helper functions
CREATE OR REPLACE FUNCTION auth.is_driver()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND role = 'driver'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

## 🚌 **How It Works Now**

### **For Drivers:**
1. **Location Tracking**: Each location update creates a new record in `locations` table
2. **Trip Association**: Location is linked to active trip via `trip_id`
3. **Real-time Updates**: Passengers see latest location for each active trip

### **For Passengers:**
1. **Trip Viewing**: See active trips with their current location
2. **Location Privacy**: Passenger locations are not stored (no active trips)
3. **Real-time Updates**: See live trip locations as drivers move

### **For Admins/Operators:**
1. **Full Access**: Can view all location data
2. **Trip Monitoring**: Track all active trips and their locations
3. **Historical Data**: Access to complete location history

## 📊 **Data Flow**

```
Driver Location Update → locations table → Real-time subscription → Passenger Map
```

## 🎯 **Benefits of Normalization**

1. **Single Source of Truth**: All location data in one table
2. **Better Performance**: No need to join multiple location tables
3. **Historical Tracking**: Complete location history preserved
4. **Simplified Queries**: Easier to get trip locations
5. **Data Integrity**: Foreign key constraints ensure data consistency

## 🚀 **Next Steps**

1. **Apply Database Script**: Run `create_locations_rls_policies.sql`
2. **Test Location Updates**: Verify drivers can insert location records
3. **Test Trip Display**: Confirm passengers see active trips with locations
4. **Monitor Performance**: Check that real-time updates work smoothly

The normalized database structure is much cleaner and more maintainable! 🎉
