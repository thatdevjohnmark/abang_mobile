import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TripWithLocation } from '../hooks/useActiveTripsWithLocation';
import ReactNativeMapView from './ReactNativeMapView';

interface PassengerMapViewProps {
  onTripSelect?: (trip: TripWithLocation) => void;
  style?: any;
}

export const PassengerMapView: React.FC<PassengerMapViewProps> = ({
  onTripSelect,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <ReactNativeMapView
        onTripSelect={onTripSelect}
        showUserLocation={true}
        showTrips={true}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default PassengerMapView;