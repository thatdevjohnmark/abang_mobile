import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface PassengerLocationMarkerProps {
  size?: number;
}

export default function PassengerLocationMarker({ 
  size = 40
}: PassengerLocationMarkerProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Image
        source={require('../../assets/images/marker/passenger.png')}
        style={[styles.passengerImage, { width: size, height: size }]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  passengerImage: {
    // No additional styling to prevent cropping
  },
});
