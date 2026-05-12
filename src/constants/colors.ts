/**
 * WorkersCorner Design System - Colors
 * Supports light/dark mode with semantic color tokens
 */

export type ColorScheme = 'light' | 'dark';

interface Palette {
  // Brand
  primary: string;
  primaryLight: string;
  primaryDark: string;
  secondary: string;
  tertiary: string;

  // Semantic
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
  error: string;
  errorLight: string;
  info: string;
  infoLight: string;

  // Grays
  gray100: string;
  gray200: string;
  gray300: string;
  gray400: string;
  gray500: string;
  gray600: string;
  gray700: string;
  gray800: string;
  gray900: string;

  // Backgrounds
  background: string;
  surface: string;
  card: string;
  modal: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;

  // Border
  border: string;
  borderLight: string;

  // Misc
  overlay: string;
  shadow: string;
  transparent: string;
}

const lightPalette: Palette = {
  // Brand
  primary: '#E16B3D',
  primaryLight: '#F2A98E',
  primaryDark: '#B5502A',
  secondary: '#2C5F7C',
  tertiary: '#8B5CF6',

  // Semantic
  success: '#22C55E',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',

  // Grays
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Backgrounds
  background: '#F8FAFC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  modal: '#FFFFFF',

  // Text
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',

  // Border
  border: '#E5E7EB',
  borderLight: '#F3F4F6',

  // Misc
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.1)',
  transparent: 'transparent',
};

const darkPalette: Palette = {
  // Brand
  primary: '#E87D54',
  primaryLight: '#F2A98E',
  primaryDark: '#B5502A',
  secondary: '#4A8DB8',
  tertiary: '#A78BFA',

  // Semantic
  success: '#34D399',
  successLight: '#064E3B',
  warning: '#FBBF24',
  warningLight: '#451A03',
  error: '#F87171',
  errorLight: '#450A0A',
  info: '#60A5FA',
  infoLight: '#172554',

  // Grays
  gray100: '#1F2937',
  gray200: '#374151',
  gray300: '#4B5563',
  gray400: '#6B7280',
  gray500: '#9CA3AF',
  gray600: '#D1D5DB',
  gray700: '#E5E7EB',
  gray800: '#F3F4F6',
  gray900: '#F9FAFB',

  // Backgrounds
  background: '#0F172A',
  surface: '#1E293B',
  card: '#1E293B',
  modal: '#1E293B',

  // Text
  textPrimary: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textTertiary: '#6B7280',
  textInverse: '#111827',

  // Border
  border: '#374151',
  borderLight: '#1F2937',

  // Misc
  overlay: 'rgba(0, 0, 0, 0.7)',
  shadow: 'rgba(0, 0, 0, 0.3)',
  transparent: 'transparent',
};

export const Colors = {
  light: lightPalette,
  dark: darkPalette,
};

export const getColors = (scheme: ColorScheme = 'light'): Palette =>
  Colors[scheme];

// Status colors mapping
export const StatusColors: Record<string, string> = {
  PENDING: '#F59E0B',
  APPROVED: '#22C55E',
  REJECTED: '#EF4444',
  ON_THE_MOVE: '#3B82F6',
  ARRIVED: '#8B5CF6',
  IN_PROGRESS: '#3B82F6',
  COMPLETED: '#22C55E',
  CANCELLED: '#EF4444',
  AWAITING_PAYMENT: '#F59E0B',
  PAID: '#22C55E',
};

// Classification colors
export const ClassificationColors: Record<string, string> = {
  PRIMARY: '#22C55E',
  SECONDARY: '#3B82F6',
  TERTIARY: '#8B5CF6',
};
