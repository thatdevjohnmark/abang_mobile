# 🔐 Authentication Setup Guide

## ✅ **What's Ready**

Your authentication system is now complete with:

- **Multi-role registration**: Passenger, Driver, Operator, Admin
- **Role-based validation**: Drivers must select an operator
- **Profile management**: Full name, phone, visibility settings
- **Secure authentication**: Supabase Auth + custom user profiles
- **Real-time updates**: User state management with React hooks

## 🚀 **How to Test**

### 1. **Start the App**
```bash
npm start
```

### 2. **Test Registration Flow**

#### **Create an Operator First:**
1. Tap "Don't have an account? Sign Up"
2. Fill in:
   - Email: `operator@test.com`
   - Full Name: `Test Operator`
   - Role: Select **Operator**
   - Password: `password123`
3. Tap "Sign Up"
4. You should see "Account created successfully!"

#### **Create a Driver:**
1. Tap "Don't have an account? Sign Up"
2. Fill in:
   - Email: `driver@test.com`
   - Full Name: `Test Driver`
   - Role: Select **Driver**
   - Operator: Select "Test Operator" from dropdown
   - Password: `password123`
3. Tap "Sign Up"

#### **Create a Passenger:**
1. Tap "Don't have an account? Sign Up"
2. Fill in:
   - Email: `passenger@test.com`
   - Full Name: `Test Passenger`
   - Role: Select **Passenger**
   - Password: `password123`
3. Tap "Sign Up"

### 3. **Test Login Flow**
1. Use any of the created accounts
2. Enter email and password
3. Tap "Sign In"
4. You should be redirected to the dashboard

### 4. **Verify User Data**
- Check the "Authentication Test" component on the home screen
- Verify all user information is displayed correctly
- Test the "Sign Out" button

## 🔧 **Database Setup Required**

Before testing, make sure your Supabase database has:

1. **Run the database setup script** (`database_setup.sql`)
2. **Enable Row Level Security** (included in script)
3. **Set up authentication policies** (included in script)

## 📱 **Features to Test**

### **Registration:**
- ✅ Role selection (Passenger, Driver, Operator, Admin)
- ✅ Operator selection for drivers
- ✅ Form validation
- ✅ Success/error messages

### **Login:**
- ✅ Email/password authentication
- ✅ User profile loading
- ✅ Automatic navigation

### **User Management:**
- ✅ Profile data display
- ✅ Sign out functionality
- ✅ Role-based access

## 🐛 **Troubleshooting**

### **Common Issues:**

1. **"No operators found"**
   - Create an operator account first
   - Check if operators are loaded in the dropdown

2. **"Account creation failed"**
   - Check Supabase connection
   - Verify database schema is set up
   - Check console for error messages

3. **"Login failed"**
   - Verify email/password are correct
   - Check if user profile exists in database
   - Check console for error messages

### **Debug Steps:**
1. Check console logs for connection test results
2. Verify Supabase environment variables
3. Check database tables exist
4. Verify RLS policies are set up

## 🎯 **Next Steps**

After authentication is working:

1. **Remove test component** from HomeScreen
2. **Implement role-based navigation**
3. **Add map functionality**
4. **Implement geofencing**
5. **Add real-time features**

## 📊 **Expected Database State**

After successful registration, you should see:

```sql
-- Check users table
SELECT id, email, role, full_name, operator_id, is_visible 
FROM users 
ORDER BY created_at DESC;

-- Check operators
SELECT id, full_name, email 
FROM users 
WHERE role = 'operator';
```

Your authentication system is now ready for the full ride-sharing app! 🚀
