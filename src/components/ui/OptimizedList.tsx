import React, { memo, useCallback } from 'react';
import { FlatList, FlatListProps, ListRenderItem } from 'react-native';
import { usePerformanceMonitor, useVirtualization } from '../../hooks/usePerformance';

interface OptimizedListProps<T> extends Omit<FlatListProps<T>, 'renderItem'> {
  data: T[];
  renderItem: ListRenderItem<T>;
  itemHeight?: number;
  containerHeight?: number;
  enableVirtualization?: boolean;
  overscan?: number;
  onItemPress?: (item: T, index: number) => void;
  keyExtractor?: (item: T, index: number) => string;
}

/**
 * Performance-optimized list component with virtualization support
 */
function OptimizedList<T>({
  data,
  renderItem,
  itemHeight = 50,
  containerHeight = 400,
  enableVirtualization = false,
  overscan = 5,
  onItemPress,
  keyExtractor,
  ...props
}: OptimizedListProps<T>) {
  const { logPerformance } = usePerformanceMonitor('OptimizedList');

  // Virtualization for large lists
  const {
    visibleItems,
    totalHeight,
    offsetY,
    setScrollTop,
  } = useVirtualization(
    data,
    itemHeight,
    containerHeight,
    overscan
  );

  // Memoized key extractor
  const memoizedKeyExtractor = useCallback(
    (item: T, index: number) => {
      if (keyExtractor) {
        return keyExtractor(item, index);
      }
      return `item-${index}`;
    },
    [keyExtractor]
  );

  // Memoized render item
  const memoizedRenderItem = useCallback<ListRenderItem<T>>(
    ({ item, index }) => {
      const startTime = Date.now();
      const rendered = renderItem({ item, index });
      logPerformance('renderItem', startTime);
      return rendered;
    },
    [renderItem, logPerformance]
  );

  // Memoized onScroll handler
  const handleScroll = useCallback(
    (event: any) => {
      if (enableVirtualization) {
        const scrollTop = event.nativeEvent.contentOffset.y;
        setScrollTop(scrollTop);
      }
      props.onScroll?.(event);
    },
    [enableVirtualization, setScrollTop, props.onScroll]
  );

  // Use virtualized data if enabled
  const listData = enableVirtualization ? visibleItems : data;

  return (
    <FlatList
      {...props}
      data={listData}
      renderItem={memoizedRenderItem}
      keyExtractor={memoizedKeyExtractor}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      removeClippedSubviews={true}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={50}
      initialNumToRender={10}
      windowSize={10}
      getItemLayout={enableVirtualization ? (_, index) => ({
        length: itemHeight,
        offset: itemHeight * index,
        index,
      }) : undefined}
    />
  );
}

export default memo(OptimizedList) as <T>(props: OptimizedListProps<T>) => JSX.Element;
