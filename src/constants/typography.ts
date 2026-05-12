/**
 * WorkersCorner Design System - Typography
 * Font sizes, weights, and line heights for consistent text styling
 */

export const FontFamily = {
  regular: 'System',
  medium: 'System',
  semiBold: 'System',
  bold: 'System',
};

export const FontSize = {
  // Headings
  h1: 32,
  h2: 28,
  h3: 24,
  h4: 20,
  h5: 18,

  // Body
  bodyLarge: 16,
  body: 14,
  bodySmall: 12,

  // Special
  caption: 12,
  overline: 10,
  button: 14,
  label: 12,
};

export const FontWeight = {
  thin: '100' as const,
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  black: '900' as const,
};

export const LineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
};

export const LetterSpacing = {
  tight: -0.5,
  normal: 0,
  wide: 0.5,
  wider: 1,
};

// Pre-configured text style presets
export const TextPresets = {
  h1: {
    fontSize: FontSize.h1,
    fontWeight: FontWeight.bold,
    lineHeight: FontSize.h1 * LineHeight.tight,
    letterSpacing: LetterSpacing.tight,
  },
  h2: {
    fontSize: FontSize.h2,
    fontWeight: FontWeight.bold,
    lineHeight: FontSize.h2 * LineHeight.tight,
    letterSpacing: LetterSpacing.tight,
  },
  h3: {
    fontSize: FontSize.h3,
    fontWeight: FontWeight.semiBold,
    lineHeight: FontSize.h3 * LineHeight.tight,
    letterSpacing: LetterSpacing.normal,
  },
  h4: {
    fontSize: FontSize.h4,
    fontWeight: FontWeight.semiBold,
    lineHeight: FontSize.h4 * LineHeight.normal,
    letterSpacing: LetterSpacing.normal,
  },
  h5: {
    fontSize: FontSize.h5,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.h5 * LineHeight.normal,
    letterSpacing: LetterSpacing.normal,
  },
  bodyLarge: {
    fontSize: FontSize.bodyLarge,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.bodyLarge * LineHeight.normal,
  },
  body: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.body * LineHeight.normal,
  },
  bodySmall: {
    fontSize: FontSize.bodySmall,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.bodySmall * LineHeight.normal,
  },
  caption: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.regular,
    lineHeight: FontSize.caption * LineHeight.normal,
    letterSpacing: LetterSpacing.wide,
  },
  overline: {
    fontSize: FontSize.overline,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.overline * LineHeight.normal,
    letterSpacing: LetterSpacing.wider,
    textTransform: 'uppercase' as const,
  },
  button: {
    fontSize: FontSize.button,
    fontWeight: FontWeight.semiBold,
    lineHeight: FontSize.button * LineHeight.normal,
    letterSpacing: LetterSpacing.wide,
  },
  label: {
    fontSize: FontSize.label,
    fontWeight: FontWeight.medium,
    lineHeight: FontSize.label * LineHeight.normal,
    letterSpacing: LetterSpacing.wide,
  },
};
