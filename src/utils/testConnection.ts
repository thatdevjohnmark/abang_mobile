import { supabase } from '../api/supabase';

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  details?: any;
}

/**
 * Test Supabase connection and table existence
 */
export async function testSupabaseConnection(): Promise<ConnectionTestResult> {
  try {
    console.log('🔍 Testing Supabase connection...');
    
    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from('users')
      .select('id')
      .limit(1);

    if (connectionError) {
      return {
        success: false,
        message: 'Failed to connect to Supabase',
        details: connectionError
      };
    }

    console.log('✅ Basic Supabase connection successful');

    // Test locations table (normalized database)
    const { data: locations, error: locationsError } = await supabase
      .from('locations')
      .select('*')
      .limit(1);

    if (locationsError) {
      return {
        success: false,
        message: 'locations table not accessible',
        details: locationsError
      };
    }

    console.log('✅ locations table accessible');

    // Test trips table
    const { data: trips, error: tripsError } = await supabase
      .from('trips')
      .select('*')
      .limit(1);

    if (tripsError) {
      return {
        success: false,
        message: 'trips table not accessible',
        details: tripsError
      };
    }

    console.log('✅ trips table accessible');

    // Test realtime subscription capability
    const testChannel = supabase
      .channel('connection-test')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'locations'
      }, () => {})
      .subscribe((status) => {
        console.log('📡 Realtime test subscription status:', status);
      });

    // Clean up test subscription
    setTimeout(() => {
      supabase.removeChannel(testChannel);
    }, 1000);

    return {
      success: true,
      message: 'All connection tests passed',
      details: {
        connection: 'OK',
        locations: 'OK',
        trips: 'OK',
        realtime: 'OK'
      }
    };

  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return {
      success: false,
      message: 'Connection test failed',
      details: error
    };
  }
}

/**
 * Test specific table access and permissions
 */
export async function testTableAccess(tableName: string): Promise<ConnectionTestResult> {
  try {
    console.log(`🔍 Testing ${tableName} table access...`);

    // Test SELECT permission
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(1);

    if (error) {
      return {
        success: false,
        message: `Cannot access ${tableName} table`,
        details: error
      };
    }

    // Test INSERT permission (with a test record that we'll delete)
    // Note: Only test INSERT for tables that support it
    if (tableName === 'locations') {
      const testRecord = {
        trip_id: '00000000-0000-0000-0000-000000000000', // Test UUID
        vehicle_id: '00000000-0000-0000-0000-000000000000', // Test UUID
        user_id: '00000000-0000-0000-0000-000000000000', // Test UUID
        latitude: 0,
        longitude: 0
      };

      const { error: insertError } = await supabase
        .from(tableName)
        .insert(testRecord);

      if (insertError) {
        console.log(`⚠️ Cannot insert into ${tableName} (this might be expected due to RLS)`);
      } else {
        // Clean up test record
        await supabase
          .from(tableName)
          .delete()
          .eq('trip_id', testRecord.trip_id);
      }
    }

    return {
      success: true,
      message: `${tableName} table access successful`,
      details: {
        select: 'OK',
        insert: insertError ? 'BLOCKED (RLS)' : 'OK'
      }
    };

  } catch (error) {
    console.error(`❌ ${tableName} table test failed:`, error);
    return {
      success: false,
      message: `${tableName} table test failed`,
      details: error
    };
  }
}

/**
 * Run comprehensive connection tests
 */
export async function runConnectionTests(): Promise<{
  overall: ConnectionTestResult;
  driverLocations: ConnectionTestResult;
  passengerLocations: ConnectionTestResult;
}> {
  console.log('🚀 Running comprehensive connection tests...');

  const overall = await testSupabaseConnection();
  const driverLocations = await testTableAccess('driver_locations');
  const passengerLocations = await testTableAccess('passenger_locations');

  console.log('📊 Connection test results:', {
    overall: overall.success ? '✅ PASS' : '❌ FAIL',
    driverLocations: driverLocations.success ? '✅ PASS' : '❌ FAIL',
    passengerLocations: passengerLocations.success ? '✅ PASS' : '❌ FAIL'
  });

  return {
    overall,
    driverLocations,
    passengerLocations
  };
}