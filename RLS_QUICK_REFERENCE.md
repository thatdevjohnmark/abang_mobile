# RLS Quick Reference - Abang Mobile

## 🚀 **Quick Setup (3 Steps)**

### **1. Enable RLS**
```sql
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops ENABLE ROW LEVEL SECURITY;
```

### **2. Create Helper Functions**
```sql
-- Get current user's role
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS TEXT AS $$
BEGIN
  RETURN (SELECT role FROM public.users WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get current user's operator_id
CREATE OR REPLACE FUNCTION auth.user_operator_id()
RETURNS UUID AS $$
BEGIN
  RETURN (SELECT operator_id FROM public.users WHERE id = auth.uid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **3. Apply Basic Policies**
```sql
-- Run the policies from rls_simple.sql
-- This will create all necessary policies for each table
```

---

## 📋 **Policy Summary by Role**

| **Role** | **Users** | **Vehicles** | **Routes** | **Trips** | **Passenger Trips** |
|----------|-----------|--------------|------------|-----------|-------------------|
| **Admin** | ✅ All | ✅ All | ✅ All | ✅ All | ✅ All |
| **Operator** | ✅ Own Drivers | ✅ Own Fleet | ✅ Own Routes | ✅ Own Vehicle Trips | ✅ Own Vehicle Trips |
| **Driver** | ✅ Own Profile | ✅ Assigned Vehicle | ✅ Operator Routes (Read) | ✅ Own Trips | ✅ Own Trip Passengers |
| **Passenger** | ✅ Own Profile | ✅ Available (Read) | ✅ Active (Read) | ✅ Own Trips | ✅ Own Trips |

---

## 🔍 **How to Test RLS**

### **Test as Admin**
```sql
-- Should see all data
SELECT COUNT(*) FROM users;        -- All users
SELECT COUNT(*) FROM vehicles;     -- All vehicles
SELECT COUNT(*) FROM routes;       -- All routes
```

### **Test as Operator**
```sql
-- Should only see own fleet data
SELECT COUNT(*) FROM users;        -- Only own drivers
SELECT COUNT(*) FROM vehicles;     -- Only own vehicles
SELECT COUNT(*) FROM routes;       -- Only own routes
```

### **Test as Driver**
```sql
-- Should only see assigned vehicle data
SELECT COUNT(*) FROM vehicles;     -- Only assigned vehicle
SELECT COUNT(*) FROM trips;        -- Only own trips
SELECT COUNT(*) FROM routes;       -- Only operator's routes
```

### **Test as Passenger**
```sql
-- Should only see own trip data
SELECT COUNT(*) FROM trips;        -- Only own trips
SELECT COUNT(*) FROM passenger_trips; -- Only own trips
SELECT COUNT(*) FROM routes;       -- Only active routes
```

---

## ⚠️ **Common Issues & Solutions**

### **Issue 1: "Permission denied" errors**
**Solution:** Make sure RLS is enabled and policies are created
```sql
-- Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public';

-- Check if policies exist
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
```

### **Issue 2: Users can't see any data**
**Solution:** Check if helper functions are working
```sql
-- Test helper functions
SELECT auth.user_role();
SELECT auth.user_operator_id();
```

### **Issue 3: Performance issues**
**Solution:** Add indexes on foreign key columns
```sql
-- Add these indexes for better performance
CREATE INDEX idx_vehicles_operator_id ON vehicles(operator_id);
CREATE INDEX idx_vehicles_driver_id ON vehicles(driver_id);
CREATE INDEX idx_trips_driver_id ON trips(driver_id);
CREATE INDEX idx_trips_vehicle_id ON trips(vehicle_id);
CREATE INDEX idx_passenger_trips_passenger_id ON passenger_trips(passenger_id);
```

---

## 🛠️ **Maintenance Commands**

### **View All Policies**
```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

### **Drop All Policies**
```sql
-- Drop policies for a specific table
DROP POLICY IF EXISTS "policy_name" ON table_name;

-- Drop all policies for a table
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'table_name') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON public.' || quote_ident('table_name');
    END LOOP;
END $$;
```

### **Disable RLS (Emergency)**
```sql
-- Only use in emergencies - disables all security
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.passenger_trips DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.geofence_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_stops DISABLE ROW LEVEL SECURITY;
```

---

## 📊 **Policy Examples**

### **Simple Policy (User can only see own data)**
```sql
CREATE POLICY "Users can view own data" ON table_name
FOR SELECT USING (user_id = auth.uid());
```

### **Role-Based Policy (Only admins can access)**
```sql
CREATE POLICY "Admins only" ON table_name
FOR ALL USING (auth.user_role() = 'admin');
```

### **Complex Policy (Operator can see their fleet data)**
```sql
CREATE POLICY "Operators can see their fleet" ON table_name
FOR SELECT USING (
  auth.user_role() = 'operator' AND 
  operator_id = auth.user_operator_id()
);
```

### **Subquery Policy (User can see related data)**
```sql
CREATE POLICY "Users can see related data" ON table_name
FOR SELECT USING (
  id IN (
    SELECT related_id FROM other_table 
    WHERE user_id = auth.uid()
  )
);
```

---

## 🎯 **Best Practices**

1. **Start Simple**: Begin with basic policies, add complexity later
2. **Test Thoroughly**: Verify each role can only see appropriate data
3. **Use Indexes**: Add indexes on columns used in policy conditions
4. **Monitor Performance**: Watch for slow queries due to policy evaluation
5. **Document Changes**: Keep track of policy modifications
6. **Regular Audits**: Review policies for security gaps

---

## 🚨 **Security Checklist**

- [ ] RLS enabled on all tables
- [ ] Helper functions created and working
- [ ] Policies created for all tables
- [ ] Tested with all user roles
- [ ] Indexes added for performance
- [ ] Permissions granted correctly
- [ ] Backup of policies created
- [ ] Documentation updated

This RLS implementation ensures your Abang Mobile system maintains strict data security! 🛡️
