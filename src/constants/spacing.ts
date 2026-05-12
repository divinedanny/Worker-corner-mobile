/**
 * WorkersCorner Design System - Spacing
 * 4px grid system for consistent layout spacing
 */

const BASE = 4;

export const Spacing = {
  // Base grid multiples
  xxs: BASE * 0.5,    // 2
  xs: BASE,            // 4
  sm: BASE * 2,        // 8
  md: BASE * 3,        // 12
  lg: BASE * 4,        // 16
  xl: BASE * 5,        // 20
  xxl: BASE * 6,       // 24
  xxxl: BASE * 8,      // 32
  xxxxl: BASE * 10,    // 40
  huge: BASE * 12,     // 48
  xhuge: BASE * 16,    // 64

  // Common layout values
  screenPadding: BASE * 5,     // 20
  sectionGap: BASE * 6,        // 24
  cardPadding: BASE * 4,       // 16
  inputHeight: 52,
  buttonHeight: 50,
  tabBarHeight: 60,
  headerHeight: 56,
  maxContentWidth: 480,

  // Border radius
  radiusXs: BASE,           // 4
  radiusSm: BASE * 2,       // 8
  radiusMd: BASE * 3,       // 12
  radiusLg: BASE * 4,       // 16
  radiusXl: BASE * 6,       // 24
  radiusRound: 9999,
};

// Shadow definitions for both platforms
export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
};
