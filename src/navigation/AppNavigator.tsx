import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import React from 'react';

// Import screens
import ErrorBoundary from '../components/ErrorBoundary';
import DriversManagementScreen from '../screens/admin/DriversManagementScreen';
import OperatorsManagementScreen from '../screens/admin/OperatorsManagementScreen';
import ReportsManagementScreen from '../screens/admin/ReportsManagementScreen';
import RoutesManagementScreen from '../screens/admin/RoutesManagementScreen';
import VehiclesManagementScreen from '../screens/admin/VehiclesManagementScreen';
import AuthScreen from '../screens/AuthScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import DriverDashboard from '../screens/DriverDashboard';
import DriverTripHistory from '../screens/DriverTripHistory';
import EditProfileScreen from '../screens/EditProfileScreen';
import FindRidesScreen from '../screens/FindRidesScreen';
import HomeScreen from '../screens/HomeScreen';
import MapScreen from '../screens/MapScreen';
import MyDriversScreen from '../screens/operator/MyDriversScreen';
import MyVehiclesScreen from '../screens/operator/MyVehiclesScreen';
import OperatorReportsScreen from '../screens/operator/OperatorReportsScreen';
import PassengerHomeScreen from '../screens/PassengerHomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import TripHistoryScreen from '../screens/TripHistoryScreen';

// Import hooks
import { useAuth } from '../hooks/useAuth';

// Import theme
import { colors, spacing, typography } from '../config/theme';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// RBAC Navigation Configuration
const getRoleBasedTabs = (userRole: string) => {
  const homeTab = {
    key: 'Home',
    name: 'Home',
    component: userRole === 'driver' 
      ? (() => (
          <ErrorBoundary fallbackTitle="Driver screen error">
            <DriverDashboard />
          </ErrorBoundary>
        ))
      : (userRole === 'passenger' ? PassengerHomeScreen : HomeScreen),
    title: 'Home',
    icon: 'home-outline',
    activeIcon: 'home-sharp',
    roles: ['admin', 'operator', 'driver', 'passenger']
  };

  const profileTab = {
    key: 'Profile',
    name: 'Profile',
    component: ProfileScreen,
    title: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person-sharp',
    roles: ['admin', 'operator', 'driver', 'passenger']
  };

  const roleSpecificTabs = [
    // Admin specific tabs
    {
      key: 'Operators',
      name: 'Operators',
      component: OperatorsManagementScreen,
      title: 'Operators',
      icon: 'business-outline',
      activeIcon: 'business-sharp',
      roles: ['admin']
    },
    {
      key: 'Drivers',
      name: 'Drivers',
      component: DriversManagementScreen,
      title: 'Drivers',
      icon: 'people-outline',
      activeIcon: 'people-sharp',
      roles: ['admin']
    },
    {
      key: 'Vehicles',
      name: 'Vehicles',
      component: VehiclesManagementScreen,
      title: 'Vehicles',
      icon: 'car-outline',
      activeIcon: 'car-sharp',
      roles: ['admin']
    },
    {
      key: 'Routes',
      name: 'Routes',
      component: RoutesManagementScreen,
      title: userRole === 'admin' ? 'Manage Routes' : 'My Routes',
      icon: 'map-outline',
      activeIcon: 'map-sharp',
      roles: ['admin', 'operator']
    },
    {
      key: 'Reports',
      name: 'Reports',
      component: ReportsManagementScreen,
      title: 'Reports',
      icon: 'analytics-outline',
      activeIcon: 'analytics-sharp',
      roles: ['admin']
    },
    // Operator specific tabs
    {
      key: 'MyDrivers',
      name: 'MyDrivers',
      component: MyDriversScreen,
      title: 'My Drivers',
      icon: 'people-outline',
      activeIcon: 'people-sharp',
      roles: ['operator']
    },
    {
      key: 'MyVehicles',
      name: 'MyVehicles',
      component: MyVehiclesScreen,
      title: 'My Vehicles',
      icon: 'car-outline',
      activeIcon: 'car-sharp',
      roles: ['operator']
    },
    {
      key: 'OperatorReports',
      name: 'OperatorReports',
      component: OperatorReportsScreen,
      title: 'Reports',
      icon: 'analytics-outline',
      activeIcon: 'analytics-sharp',
      roles: ['operator']
    },
    // Driver specific tabs
    {
      key: 'TripHistory',
      name: 'TripHistory',
      component: DriverTripHistory,
      title: 'History',
      icon: 'time-outline',
      activeIcon: 'time-sharp',
      roles: ['driver']
    },
    // Passenger specific tabs
    {
      key: 'FindRides',
      name: 'FindRides',
      component: FindRidesScreen,
      title: 'Find Active Trips',
      icon: 'search-outline',
      activeIcon: 'search-sharp',
      roles: ['passenger']
    },
    {
      key: 'PassengerTripHistory',
      name: 'PassengerTripHistory',
      component: TripHistoryScreen,
      title: 'My Trips',
      icon: 'time-outline',
      activeIcon: 'time-sharp',
      roles: ['passenger']
    },
    // Driver specific tabs only
    {
      key: 'Map',
      name: 'Map',
      component: MapScreen,
      title: 'Maps',
      icon: 'map-outline',
      activeIcon: 'map-sharp',
      roles: ['driver']
    }
  ];

  // Filter tabs based on user role and arrange them with Profile at the end
  const filteredTabs = roleSpecificTabs.filter(tab => tab.roles.includes(userRole));
  
  // For operators, arrange tabs in specific order: My Drivers, My Vehicles, My Routes, Reports
  if (userRole === 'operator') {
    const operatorTabs = [
      filteredTabs.find(tab => tab.key === 'MyDrivers'),
      filteredTabs.find(tab => tab.key === 'MyVehicles'),
      filteredTabs.find(tab => tab.key === 'Routes'),
      filteredTabs.find(tab => tab.key === 'OperatorReports')
    ].filter((tab): tab is NonNullable<typeof tab> => tab !== undefined);
    
    return [homeTab, ...operatorTabs, profileTab];
  }
  
  // Return tabs in order: Home, role-specific tabs, then Profile
  return [homeTab, ...filteredTabs, profileTab];
};

function MainTabs() {
  const { user } = useAuth();
  const userRole = user?.profile?.role || 'passenger';

  const getTabScreens = () => {
    const roleTabs = getRoleBasedTabs(userRole);
    
    return roleTabs.map(tab => {
      return (
        <Tab.Screen 
          key={tab.key}
          name={tab.name} 
          component={tab.component} 
          options={{ title: tab.title }}
        />
      );
    });
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const roleTabs = getRoleBasedTabs(userRole);
          const currentTab = roleTabs.find(tab => tab.name === route.name);
          
          let iconName: keyof typeof Ionicons.glyphMap;
          
          if (currentTab) {
            iconName = focused ? (currentTab.activeIcon as keyof typeof Ionicons.glyphMap) : (currentTab.icon as keyof typeof Ionicons.glyphMap);
          } else {
            iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray5,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.gray2,
          borderTopWidth: 0.5,
          paddingBottom: spacing.lg,
          paddingTop: spacing.sm,
          height: 83, // Apple's standard tab bar height
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05,
          shadowRadius: 2,
          elevation: 1,
        },
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomColor: colors.gray2,
          borderBottomWidth: 0.5,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05,
          shadowRadius: 2,
          elevation: 1,
        },
        headerTintColor: colors.primary,
        headerTitleAlign: 'center',
        headerTitleStyle: {
          fontFamily: typography.fontFamily.system,
          fontSize: typography.fontSize.title3,
          fontWeight: typography.fontWeight.semibold,
          color: colors.textPrimary,
        },
        // Show header for all tabs except passenger home (which has its own header)
        headerShown: !(route.name === 'Home' && userRole === 'passenger'),
      })}
    >
      {getTabScreens()}
    </Tab.Navigator>
  );
}

function AppStack() {
  const { user, loading } = useAuth();

  if (loading) {
    // You can add a loading screen here
    return null;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {user ? (
        <>
          {/* All users now use the same MainTabs with RBAC */}
          <Stack.Screen name="Main" component={MainTabs} />
          
          {/* Profile-related screens */}
          <Stack.Screen 
            name="EditProfile" 
            component={EditProfileScreen}
            options={{ 
              headerShown: false,
              presentation: 'modal',
              animationTypeForReplace: 'push'
            }}
          />
          <Stack.Screen 
            name="ChangePassword" 
            component={ChangePasswordScreen}
            options={{ 
              headerShown: false,
              presentation: 'modal',
              animationTypeForReplace: 'push'
            }}
          />
          <Stack.Screen 
            name="TripHistory" 
            component={TripHistoryScreen}
            options={{ 
              headerShown: false,
              presentation: 'modal',
              animationTypeForReplace: 'push'
            }}
          />
        </>
      ) : (
        <Stack.Screen 
          name="Auth" 
          component={AuthScreen}
          options={{ title: 'Welcome to Abang' }}
        />
      )}
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <AppStack />
    </NavigationContainer>
  );
}
