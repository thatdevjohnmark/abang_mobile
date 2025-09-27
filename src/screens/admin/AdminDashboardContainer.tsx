import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../hooks/useAuth';
import { colors } from '../../config/theme';
import MainDashboardScreen from './MainDashboardScreen';
import UsersManagementScreen from './UsersManagementScreen';
import AdminBottomNavigation from '../../components/admin/AdminBottomNavigation';
import LoadingScreen from '../../components/LoadingScreen';

// Placeholder screens - these will be created next
const VehiclesManagementScreen = () => <View style={styles.placeholder} />;
const RoutesManagementScreen = () => <View style={styles.placeholder} />;
const AnalyticsScreen = () => <View style={styles.placeholder} />;

export default function AdminDashboardContainer() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');

  if (loading) {
    return <LoadingScreen message="Loading admin dashboard..." />;
  }

  const renderActiveScreen = () => {
    switch (activeTab) {
      case 'dashboard':
        return <MainDashboardScreen />;
      case 'users':
        return <UsersManagementScreen />;
      case 'vehicles':
        return <VehiclesManagementScreen />;
      case 'routes':
        return <RoutesManagementScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      default:
        return <MainDashboardScreen />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.screenContainer}>
        {renderActiveScreen()}
      </View>
      <AdminBottomNavigation 
        activeTab={activeTab} 
        onTabPress={setActiveTab} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContainer: {
    flex: 1,
  },
  placeholder: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
