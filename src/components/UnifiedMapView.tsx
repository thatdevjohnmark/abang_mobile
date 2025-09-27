import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TripWithLocation } from '../hooks/useActiveTripsWithLocation';
import ReactNativeMapView from './ReactNativeMapView';

interface UnifiedMapViewProps {
  onTripSelect?: (trip: TripWithLocation) => void;
  showUserLocation?: boolean;
  showTrips?: boolean;
  style?: any;
}

const UnifiedMapView: React.FC<UnifiedMapViewProps> = ({
  onTripSelect,
  showUserLocation = true,
  showTrips = true,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <ReactNativeMapView
        onTripSelect={onTripSelect}
        showUserLocation={showUserLocation}
        showTrips={showTrips}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default UnifiedMapView;
