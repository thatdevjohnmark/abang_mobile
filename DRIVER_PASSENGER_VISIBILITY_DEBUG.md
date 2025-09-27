# 🔍 **DRIVER-PASSENGER VISIBILITY DEBUG**

## ❌ **PROBLEM IDENTIFIED**

Drivers and passengers can't see each other on the map, even though the location sharing system should allow:
- **Drivers** to see passenger locations (for pickup)
- **Passengers** to see driver locations (to find rides)

---

## 🔧 **DEBUGGING STEPS APPLIED**

### **1. Enhanced Logging in useRealtimeLocations Hook**
Added comprehensive debugging to track:
- User role and target table selection
- Query execution and results
- Data filtering and final output
- Error messages and connection status

### **2. Created RLS Policy Fix**
**File:** `fix_driver_passenger_visibility.sql`
- Simplified RLS policies to allow cross-visibility
- Removed complex role-based restrictions
- Made both tables accessible to all users when `is_visible = true`

### **3. Created Database Debug Scripts**
**Files:** 
- `debug_location_data.sql` - Check what location data exists
- `test_rls_policies.sql` - Verify RLS policies are working

---

## 🎯 **NEXT STEPS TO RESOLVE**

### **Step 1: Apply RLS Policy Fix**
Run the SQL script in Supabase:
```sql
-- Run fix_driver_passenger_visibility.sql
-- This will simplify the policies to allow cross-visibility
```

### **Step 2: Check Database Data**
Run the debug script to verify:
```sql
-- Run debug_location_data.sql
-- Check if location data exists and is visible
```

### **Step 3: Test RLS Policies**
Run the test script to verify:
```sql
-- Run test_rls_policies.sql
-- Ensure policies are working correctly
```

### **Step 4: Check Console Logs**
With the enhanced logging, check the browser console for:
- `🔍 useRealtimeLocations: Fetching locations`
- `👤 User role: [role]`
- `📊 Target table: [table]`
- `📊 Query result: [count] records`
- `❌ Error: [any errors]`

---

## 🔍 **POTENTIAL ISSUES TO CHECK**

### **1. RLS Policies Too Restrictive**
- Previous policies used `auth.is_driver()` function that might not exist
- Complex role-based filtering might be blocking access

### **2. No Location Data**
- Users might not be sharing their locations
- Location tracking might not be working
- Database might be empty

### **3. Data Fetching Issues**
- Hook might not be enabled
- User role might not be set correctly
- Network connectivity issues

### **4. Visibility Settings**
- Users might have `is_visible = false`
- Location toggle might not be working
- Database updates might be failing

---

## 🎯 **EXPECTED BEHAVIOR AFTER FIX**

### **For Drivers:**
- Should see passenger locations with custom markers
- Should see passenger names and details
- Should be able to tap markers for more info

### **For Passengers:**
- Should see driver locations with custom markers
- Should see driver trip information
- Should be able to tap markers for trip details

### **Console Output Should Show:**
```
🔍 useRealtimeLocations: Fetching locations
👤 User role: driver
📊 Target table: passenger_locations
📊 Query result for passenger_locations: 3 records
📍 Fetched 3 passenger_locations locations (filtered for driver)
```

---

## 🚀 **IMMEDIATE ACTION REQUIRED**

1. **Apply the RLS policy fix** by running `fix_driver_passenger_visibility.sql`
2. **Check the console logs** when testing the app
3. **Run the debug scripts** to verify data exists
4. **Test with both driver and passenger accounts**

The enhanced logging will help identify exactly where the issue is occurring! 🔍
