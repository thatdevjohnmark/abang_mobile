import React from 'react';
import { StyleSheet, View } from 'react-native';
import ReactNativeMapView from './ReactNativeMapView';

interface DriverMapViewProps {
  style?: any;
}

export const DriverMapView: React.FC<DriverMapViewProps> = ({ style }) => {
  return (
    <View style={[styles.container, style]}>
      <ReactNativeMapView
        showUserLocation={true}
        showTrips={false} // Drivers don't need to see other trips
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default DriverMapView;