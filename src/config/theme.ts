// Theme configuration for the Abang app - Apple Design System Inspired

export const colors = {
  // Apple-inspired Primary Colors
  primary: '#007AFF',        // iOS Blue - Primary actions, links
  primaryDark: '#0051D5',    // Darker blue for pressed states
  primaryLight: '#E3F2FD',   // Very light blue for backgrounds
  
  // Apple System Colors
  systemBlue: '#007AFF',
  systemGreen: '#34C759',    // Success states
  systemOrange: '#FF9500',   // Warning states
  systemRed: '#FF3B30',      // Error states
  systemYellow: '#FFCC00',   // Caution states
  systemPurple: '#AF52DE',   // Accent color
  systemPink: '#FF2D92',     // Accent color
  systemTeal: '#5AC8FA',     // Accent color
  systemIndigo: '#5856D6',   // Accent color
  
  // Status Colors (Apple-inspired)
  success: '#34C759',        // System Green
  warning: '#FF9500',        // System Orange
  error: '#FF3B30',          // System Red
  info: '#007AFF',           // System Blue
  
  // Neutral Colors
  white: '#FFFFFF',
  black: '#000000',
  
  // Apple Gray Scale
  gray1: '#F2F2F7',          // System Gray 6 - Background
  gray2: '#E5E5EA',          // System Gray 5 - Separators
  gray3: '#D1D1D6',          // System Gray 4 - Borders
  gray4: '#C7C7CC',          // System Gray 3 - Inactive elements
  gray5: '#AEAEB2',          // System Gray 2 - Placeholder text
  gray6: '#8E8E93',          // System Gray - Secondary textr
  gray7: '#636366',          // System Gray 2 - Primary text (dark mode)
  gray8: '#48484A',          // System Gray 3 (dark mode)
  gray9: '#3A3A3C',          // System Gray 4 (dark mode)
  gray10: '#2C2C2E',         // System Gray 5 (dark mode)
  gray11: '#1C1C1E',         // System Gray 6 (dark mode)
  
  // Semantic Colors
  background: '#F2F2F7',     // System background
  surface: '#FFFFFF',        // Card/container background
  card: '#FFFFFF',           // Card background
  
  // Text Colors
  textPrimary: '#000000',    // Primary text (light mode)
  textSecondary: '#8E8E93',  // Secondary text
  textTertiary: '#C7C7CC',   // Tertiary text
  textDisabled: '#C7C7CC',   // Disabled text
  textOnPrimary: '#FFFFFF',  // White text on primary background
  textOnSecondary: '#FFFFFF', // White text on secondary background
  
  // Legacy support (mapped to new colors)
  gray50: '#F2F2F7',
  gray100: '#E5E5EA',
  gray200: '#D1D1D6',
  gray300: '#C7C7CC',
  gray400: '#AEAEB2',
  gray500: '#8E8E93',
  gray600: '#636366',
  gray700: '#48484A',
  gray800: '#3A3A3C',
  gray900: '#1C1C1E',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  // Apple-specific spacing
  section: 16,    // Standard section spacing
  group: 12,      // Group spacing
  item: 8,        // Item spacing
};

export const borderRadius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  xxl: 16,
  xxxl: 20,
  full: 9999,
  // Apple-specific radius
  button: 8,      // Standard button radius
  card: 12,       // Standard card radius
  input: 8,       // Standard input radius
};

export const typography = {
  fontFamily: {
    // Apple-style font stack
    system: 'System',        // iOS system font
    heading: 'System',       // Use system font for headings
    body: 'System',          // Use system font for body
    mono: 'Menlo',           // Monospace font
  },
  fontSize: {
    // Apple iOS font sizes
    largeTitle: 34,          // Large Title
    title1: 28,              // Title 1
    title2: 22,              // Title 2
    title3: 20,              // Title 3
    headline: 17,            // Headline
    body: 17,                // Body
    callout: 16,             // Callout
    subhead: 15,             // Subhead
    footnote: 13,            // Footnote
    caption1: 12,            // Caption 1
    caption2: 11,            // Caption 2
    
    // Legacy support
    xs: 11,
    sm: 12,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 22,
    xxxl: 28,
  },
  fontWeight: {
    ultraLight: '100' as const,
    thin: '200' as const,
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
    black: '900' as const,
    
    // Legacy support
    normal: '400' as const,
  },
  lineHeight: {
    largeTitle: 41,
    title1: 34,
    title2: 28,
    title3: 25,
    headline: 22,
    body: 22,
    callout: 21,
    subhead: 20,
    footnote: 18,
    caption1: 16,
    caption2: 13,
    
    // Legacy support
    xs: 13,
    sm: 16,
    md: 20,
    lg: 22,
    xl: 25,
    xxl: 28,
    xxxl: 34,
  },
  // Apple-style typography hierarchy
  largeTitle: {
    fontFamily: 'System',
    fontSize: 34,
    fontWeight: '400' as const,
    lineHeight: 41,
  },
  title1: {
    fontFamily: 'System',
    fontSize: 28,
    fontWeight: '400' as const,
    lineHeight: 34,
  },
  title2: {
    fontFamily: 'System',
    fontSize: 22,
    fontWeight: '400' as const,
    lineHeight: 28,
  },
  title3: {
    fontFamily: 'System',
    fontSize: 20,
    fontWeight: '400' as const,
    lineHeight: 25,
  },
  headline: {
    fontFamily: 'System',
    fontSize: 17,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontFamily: 'System',
    fontSize: 17,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  callout: {
    fontFamily: 'System',
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 21,
  },
  subhead: {
    fontFamily: 'System',
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  footnote: {
    fontFamily: 'System',
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  caption1: {
    fontFamily: 'System',
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
  caption2: {
    fontFamily: 'System',
    fontSize: 11,
    fontWeight: '400' as const,
    lineHeight: 13,
  },
};

export const shadows = {
  // Apple-style shadows
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  xl: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  // Apple-specific shadows
  card: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  button: {
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
};

// Apple-style design tokens
export const brand = {
  // Button styles
  button: {
    primary: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
      textColor: colors.white,
      shadow: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
    },
    secondary: {
      backgroundColor: colors.gray2,
      borderColor: colors.gray3,
      textColor: colors.textPrimary,
      shadow: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      },
    },
    tertiary: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      textColor: colors.primary,
      shadow: {},
    },
    destructive: {
      backgroundColor: colors.error,
      borderColor: colors.error,
      textColor: colors.white,
      shadow: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
      },
    },
  },
  
  // Input styles
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.gray3,
    textColor: colors.textPrimary,
    placeholderColor: colors.gray5,
    focusBorderColor: colors.primary,
    shadow: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
  },
  
  // Card styles
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.gray2,
    shadow: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 2,
    },
  },
  
  // Navigation styles
  navigation: {
    backgroundColor: colors.surface,
    textColor: colors.textPrimary,
    activeColor: colors.primary,
    inactiveColor: colors.gray5,
  },
  
  // Status indicators
  status: {
    online: colors.success,
    offline: colors.error,
    pending: colors.warning,
    active: colors.primary,
    inactive: colors.gray4,
  },
};

// Mobile-specific spacing
export const mobile = {
  // Safe areas
  safeArea: {
    top: 44,    // Status bar height
    bottom: 34, // Home indicator height
  },
  
  // Touch targets (minimum 44pt for accessibility)
  touchTarget: {
    min: 44,
    comfortable: 48,
    large: 56,
  },
  
  // Common mobile dimensions
  dimensions: {
    headerHeight: 56,
    tabBarHeight: 60,
    fabSize: 56,
    cardPadding: 16,
  },
};
