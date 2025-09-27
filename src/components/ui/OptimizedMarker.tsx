import React, { memo, useCallback } from 'react';
import { Marker, MarkerProps } from 'react-native-maps';
import { usePerformanceMonitor } from '../../hooks/usePerformance';

interface OptimizedMarkerProps extends MarkerProps {
  markerId: string;
  onPress?: (markerId: string) => void;
  children?: React.ReactNode;
}

/**
 * Performance-optimized marker component with memoization
 */
const OptimizedMarker = memo<OptimizedMarkerProps>(({ 
  markerId, 
  onPress, 
  children, 
  ...props 
}) => {
  const { logPerformance } = usePerformanceMonitor(`Marker-${markerId}`);

  const handlePress = useCallback(() => {
    const startTime = Date.now();
    onPress?.(markerId);
    logPerformance('markerPress', startTime);
  }, [markerId, onPress, logPerformance]);

  return (
    <Marker
      {...props}
      onPress={handlePress}
    >
      {children}
    </Marker>
  );
});

OptimizedMarker.displayName = 'OptimizedMarker';

export default OptimizedMarker;
