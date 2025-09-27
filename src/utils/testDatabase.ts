import { supabase } from '../api/supabase';

export const testDatabaseConnection = async () => {
  try {
    console.log('🔍 Testing database connection...');
    
    // Test 1: Simple users query
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, role, full_name')
      .limit(5);
    
    if (usersError) {
      console.error('❌ Users query error:', usersError);
      return false;
    }
    
    console.log('✅ Users query successful:', users);
    
    // Test 2: Operators query
    const { data: operators, error: operatorsError } = await supabase
      .from('users')
      .select('id, email, role, full_name')
      .eq('role', 'operator');
    
    if (operatorsError) {
      console.error('❌ Operators query error:', operatorsError);
      return false;
    }
    
    console.log('✅ Operators query successful:', operators);
    
    // Test 3: Drivers query
    const { data: drivers, error: driversError } = await supabase
      .from('users')
      .select('id, email, role, full_name, operator_id')
      .eq('role', 'driver');
    
    if (driversError) {
      console.error('❌ Drivers query error:', driversError);
      return false;
    }
    
    console.log('✅ Drivers query successful:', drivers);
    
    // Test 4: Vehicles query
    const { data: vehicles, error: vehiclesError } = await supabase
      .from('vehicles')
      .select('id, plate_number, operator_id, driver_id');
    
    if (vehiclesError) {
      console.error('❌ Vehicles query error:', vehiclesError);
      return false;
    }
    
    console.log('✅ Vehicles query successful:', vehicles);
    
    return true;
  } catch (error) {
    console.error('❌ Database test failed:', error);
    return false;
  }
};
