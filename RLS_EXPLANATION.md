# Row Level Security (RLS) Policies - Abang Mobile

## 🛡️ **What is Row Level Security (RLS)?**

Row Level Security is a PostgreSQL feature that automatically filters database rows based on policies you define. It ensures that users can only access data they're authorized to see, without requiring application-level filtering.

### **Key Benefits:**
- ✅ **Automatic Security**: Policies are enforced at the database level
- ✅ **No Application Bugs**: Security can't be bypassed by application code
- ✅ **Performance**: Database handles filtering efficiently
- ✅ **Centralized**: All security logic in one place

---

## 🔐 **How RLS Works in Abang Mobile**

### **1. Authentication Context**
```sql
-- Every query automatically includes the current user's ID
auth.uid() -- Returns the authenticated user's UUID
```

### **2. Role-Based Functions**
```sql
-- Helper functions to check user roles
auth.user_role()        -- Returns: 'admin', 'operator', 'driver', 'passenger'
auth.is_admin()         -- Returns: true/false
auth.is_operator()      -- Returns: true/false
auth.is_driver()        -- Returns: true/false
auth.is_passenger()     -- Returns: true/false
```

### **3. Policy Structure**
```sql
CREATE POLICY "Policy Name" ON table_name
FOR operation USING (condition);
```

**Operations:**
- `SELECT` - Read access
- `INSERT` - Create access
- `UPDATE` - Modify access
- `DELETE` - Remove access
- `ALL` - All operations

---

## 👥 **User Role Privileges**

### **🔴 ADMIN - Full System Access**
```sql
-- Can access ALL data in the system
FOR ALL USING (auth.is_admin())
```

**Access:**
- ✅ All users, vehicles, routes, trips
- ✅ All passenger data and analytics
- ✅ System-wide reports and metrics
- ✅ Can create, modify, delete anything

### **🟡 OPERATOR - Fleet Management**
```sql
-- Can only access their own fleet data
FOR ALL USING (
  auth.is_operator() AND 
  operator_id = auth.user_operator_id()
)
```

**Access:**
- ✅ Own vehicles and drivers only
- ✅ Routes assigned to them
- ✅ Trips for their vehicles
- ✅ Passenger data for their trips
- ❌ Cannot access other operators' data

### **🟢 DRIVER - Vehicle Operation**
```sql
-- Can only access their assigned vehicle data
FOR ALL USING (
  auth.is_driver() AND 
  driver_id = auth.uid()
)
```

**Access:**
- ✅ Assigned vehicle only
- ✅ Trips for their vehicle
- ✅ Passenger trips on their vehicle
- ✅ Location updates for their trips
- ❌ Cannot access other drivers' data

### **🔵 PASSENGER - Trip Consumer**
```sql
-- Can only access their own trip data
FOR ALL USING (passenger_id = auth.uid())
```

**Access:**
- ✅ Own trip history only
- ✅ Available routes (read-only)
- ✅ Available vehicles (read-only)
- ❌ Cannot access other passengers' data

---

## 📊 **Table-Specific Policies**

### **1. USERS Table**
```sql
-- Admins: Full access
"Admins can manage all users" FOR ALL USING (auth.is_admin())

-- Users: Own profile only
"Users can view own profile" FOR SELECT USING (id = auth.uid())
"Users can update own profile" FOR UPDATE USING (id = auth.uid())

-- Operators: Their drivers only
"Operators can view their drivers" FOR SELECT USING (
  auth.is_operator() AND operator_id = auth.user_operator_id()
)

-- Drivers: Their operator only
"Drivers can view their operator" FOR SELECT USING (
  auth.is_driver() AND id = (SELECT operator_id FROM users WHERE id = auth.uid())
)
```

### **2. VEHICLES Table**
```sql
-- Admins: All vehicles
"Admins can manage all vehicles" FOR ALL USING (auth.is_admin())

-- Operators: Their fleet only
"Operators can manage their vehicles" FOR ALL USING (
  auth.is_operator() AND operator_id = auth.user_operator_id()
)

-- Drivers: Assigned vehicle only
"Drivers can manage assigned vehicle" FOR ALL USING (
  auth.is_driver() AND driver_id = auth.uid()
)

-- Passengers: Available vehicles only (read-only)
"Passengers can view available vehicles" FOR SELECT USING (
  auth.is_passenger() AND status = 'available' AND is_visible = true
)
```

### **3. ROUTES Table**
```sql
-- Admins: All routes
"Admins can manage all routes" FOR ALL USING (auth.is_admin())

-- Operators: Their routes only
"Operators can manage their routes" FOR ALL USING (
  auth.is_operator() AND operator_id = auth.user_operator_id()
)

-- Drivers: Their operator's routes (read-only)
"Drivers can view operator routes" FOR SELECT USING (
  auth.is_driver() AND operator_id = auth.user_operator_id() AND is_active = true
)

-- Passengers: Active routes only (read-only)
"Passengers can view active routes" FOR SELECT USING (
  auth.is_passenger() AND is_active = true
)
```

### **4. TRIPS Table**
```sql
-- Admins: All trips
"Admins can manage all trips" FOR ALL USING (auth.is_admin())

-- Operators: Their vehicle trips only
"Operators can view their vehicle trips" FOR SELECT USING (
  auth.is_operator() AND vehicle_id IN (
    SELECT id FROM vehicles WHERE operator_id = auth.user_operator_id()
  )
)

-- Drivers: Their trips only
"Drivers can manage their trips" FOR ALL USING (
  auth.is_driver() AND driver_id = auth.uid()
)

-- Passengers: Their trips only
"Passengers can view their trips" FOR SELECT USING (
  auth.is_passenger() AND id IN (
    SELECT trip_id FROM passenger_trips WHERE passenger_id = auth.uid()
  )
)
```

---

## 🔍 **Policy Examples in Action**

### **Example 1: Driver Querying Vehicles**
```sql
-- Driver with ID 'driver-123' queries vehicles table
SELECT * FROM vehicles;

-- RLS automatically filters to show only:
-- WHERE driver_id = 'driver-123'
-- Result: Only their assigned vehicle appears
```

### **Example 2: Operator Querying Drivers**
```sql
-- Operator with operator_id 'op-456' queries users table
SELECT * FROM users WHERE role = 'driver';

-- RLS automatically filters to show only:
-- WHERE operator_id = 'op-456' AND role = 'driver'
-- Result: Only drivers assigned to this operator appear
```

### **Example 3: Passenger Querying Trips**
```sql
-- Passenger with ID 'passenger-789' queries trips table
SELECT * FROM trips;

-- RLS automatically filters to show only:
-- WHERE id IN (SELECT trip_id FROM passenger_trips WHERE passenger_id = 'passenger-789')
-- Result: Only trips this passenger has booked appear
```

---

## ⚡ **Performance Considerations**

### **1. Indexed Foreign Keys**
```sql
-- Ensure these columns are indexed for fast policy evaluation
CREATE INDEX idx_vehicles_operator_id ON vehicles(operator_id);
CREATE INDEX idx_vehicles_driver_id ON vehicles(driver_id);
CREATE INDEX idx_trips_driver_id ON trips(driver_id);
CREATE INDEX idx_trips_vehicle_id ON trips(vehicle_id);
CREATE INDEX idx_passenger_trips_passenger_id ON passenger_trips(passenger_id);
```

### **2. SECURITY DEFINER Functions**
```sql
-- Helper functions use SECURITY DEFINER for performance
CREATE OR REPLACE FUNCTION auth.user_role()
RETURNS TEXT AS $$
-- Function runs with elevated privileges for speed
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **3. Policy Optimization**
- Policies use simple conditions for fast evaluation
- Avoid complex subqueries in policies
- Use indexed columns in policy conditions

---

## 🚨 **Security Benefits**

### **1. Defense in Depth**
- Application-level security + Database-level security
- Even if application is compromised, database remains secure
- Policies cannot be bypassed by malicious code

### **2. Automatic Enforcement**
- No need to remember to add security checks in code
- Policies are applied to every query automatically
- Consistent security across all database access

### **3. Audit Trail**
- All access is logged at the database level
- Easy to track who accessed what data
- Compliance with data protection regulations

---

## 🔧 **Maintenance & Updates**

### **Adding New Policies**
```sql
-- Example: Add policy for new feature
CREATE POLICY "New Feature Policy" ON new_table
FOR SELECT USING (auth.is_admin() OR user_id = auth.uid());
```

### **Modifying Existing Policies**
```sql
-- Example: Update policy for changed requirements
DROP POLICY "Old Policy Name" ON table_name;
CREATE POLICY "New Policy Name" ON table_name
FOR ALL USING (new_condition);
```

### **Testing Policies**
```sql
-- Test as different users
SET LOCAL "request.jwt.claims" TO '{"sub": "user-id-here"}';
SELECT * FROM table_name; -- Should only show authorized rows
```

---

## 📋 **Implementation Checklist**

- [ ] Enable RLS on all tables
- [ ] Create helper functions for role checking
- [ ] Implement policies for each table
- [ ] Test policies with different user roles
- [ ] Add necessary indexes for performance
- [ ] Grant appropriate permissions
- [ ] Document policy changes
- [ ] Monitor performance impact

---

## 🎯 **Best Practices**

1. **Start Simple**: Begin with basic policies, add complexity gradually
2. **Test Thoroughly**: Verify policies work with all user roles
3. **Monitor Performance**: Watch for slow queries due to policy evaluation
4. **Document Changes**: Keep track of policy modifications
5. **Regular Audits**: Review policies for security gaps
6. **Backup Policies**: Export policies before major changes

This RLS implementation ensures that your Abang Mobile system maintains strict data security while providing appropriate access to each user role! 🛡️
