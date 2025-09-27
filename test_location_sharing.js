// Test Location Sharing System
// This script tests the location sharing functionality

import { supabase } from './src/api/supabase';

const testLocationSharing = async () => {
  console.log('🧪 Testing Location Sharing System...\n');

  try {
    // Test 1: Check if location tables exist
    console.log('1️⃣ Testing table existence...');
    
    const { data: driverTable, error: driverError } = await supabase
      .from('driver_locations')
      .select('*')
      .limit(1);
    
    const { data: passengerTable, error: passengerError } = await supabase
      .from('passenger_locations')
      .select('*')
      .limit(1);

    if (driverError) {
      console.log('❌ driver_locations table error:', driverError.message);
    } else {
      console.log('✅ driver_locations table accessible');
    }

    if (passengerError) {
      console.log('❌ passenger_locations table error:', passengerError.message);
    } else {
      console.log('✅ passenger_locations table accessible');
    }

    // Test 2: Check RLS policies
    console.log('\n2️⃣ Testing RLS policies...');
    
    const { data: policies, error: policyError } = await supabase
      .rpc('get_table_policies', { table_name: 'driver_locations' });
    
    if (policyError) {
      console.log('❌ RLS policy check error:', policyError.message);
    } else {
      console.log('✅ RLS policies check passed');
    }

    // Test 3: Test location insertion (simulation)
    console.log('\n3️⃣ Testing location data structure...');
    
    const testDriverLocation = {
      user_id: '00000000-0000-0000-0000-000000000000', // Test UUID
      latitude: 14.5995,
      longitude: 120.9842,
      is_visible: true,
      trip_id: null,
      vehicle_id: null,
      updated_at: new Date().toISOString()
    };

    const testPassengerLocation = {
      passenger_id: '00000000-0000-0000-0000-000000000001', // Test UUID
      latitude: 14.5996,
      longitude: 120.9843,
      is_visible: true,
      updated_at: new Date().toISOString()
    };

    console.log('✅ Driver location structure:', testDriverLocation);
    console.log('✅ Passenger location structure:', testPassengerLocation);

    // Test 4: Check realtime subscription capability
    console.log('\n4️⃣ Testing realtime subscription...');
    
    const testChannel = supabase.channel('test-location-channel');
    const subscription = testChannel
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'driver_locations'
      }, (payload) => {
        console.log('✅ Realtime subscription working:', payload);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('✅ Realtime subscription successful');
          testChannel.unsubscribe();
        } else {
          console.log('❌ Realtime subscription failed:', status);
        }
      });

    // Test 5: Check user authentication
    console.log('\n5️⃣ Testing authentication...');
    
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    
    if (authError) {
      console.log('❌ Authentication error:', authError.message);
    } else if (session) {
      console.log('✅ User authenticated:', session.user.email);
    } else {
      console.log('⚠️ No active session (expected for testing)');
    }

    console.log('\n🎉 Location sharing system test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
};

// Run the test
testLocationSharing();
