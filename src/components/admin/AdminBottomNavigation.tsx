import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { borderRadius, colors, spacing, typography } from '../../config/theme';
import { BodyText } from '../ui';

interface TabItem {
  id: string;
  label: string;
  icon: string;
  activeIcon?: string;
}

interface AdminBottomNavigationProps {
  activeTab: string;
  onTabPress: (tabId: string) => void;
}

const tabs: TabItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'grid-outline',
    activeIcon: 'grid'
  },
  {
    id: 'users',
    label: 'Users',
    icon: 'people-outline',
    activeIcon: 'people'
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    icon: 'car-outline',
    activeIcon: 'car'
  },
  {
    id: 'routes',
    label: 'Routes',
    icon: 'map-outline',
    activeIcon: 'map'
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: 'analytics-outline',
    activeIcon: 'analytics'
  }
];

export default function AdminBottomNavigation({ activeTab, onTabPress }: AdminBottomNavigationProps) {
  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const iconName = isActive ? (tab.activeIcon || tab.icon) : tab.icon;
          
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, isActive && styles.activeTab]}
              onPress={() => onTabPress(tab.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.tabIcon, isActive && styles.activeTabIcon]}>
                <Ionicons 
                  name={iconName as any} 
                  size={24} 
                  color={isActive ? colors.white : colors.textSecondary} 
                />
              </View>
              <BodyText style={[
                styles.tabLabel,
                isActive && styles.activeTabLabel
              ]}>
                {tab.label}
              </BodyText>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    paddingBottom: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  activeTab: {
    backgroundColor: colors.primary + '10',
  },
  tabIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  activeTabIcon: {
    backgroundColor: colors.primary,
  },
  tabLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  activeTabLabel: {
    color: colors.primary,
    fontWeight: typography.fontWeight.medium,
  },
});
