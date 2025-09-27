import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

interface DriverLocationMarkerProps {
  size?: number;
}

export default function DriverLocationMarker({ 
  size = 40
}: DriverLocationMarkerProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View style={[styles.iconContainer, { width: size, height: size }]}>
        <Ionicons 
          name="car" 
          size={size * 0.7} 
          color="#007AFF" 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#007AFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
