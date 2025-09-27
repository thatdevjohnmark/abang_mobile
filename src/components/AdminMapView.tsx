import React from 'react';
import { StyleSheet, View } from 'react-native';
import ReactNativeMapView from './ReactNativeMapView';

interface AdminMapViewProps {
  style?: any;
}

const AdminMapView: React.FC<AdminMapViewProps> = ({ style }) => {
  return (
    <View style={[styles.container, style]}>
      <ReactNativeMapView
        showUserLocation={false} // Admin doesn't need to see own location
        showTrips={true} // Admin should see all active trips
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default AdminMapView;
