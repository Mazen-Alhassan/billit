export const colors = {
  background: '#FFFFFF',
  surface: '#F4F5F7',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  text: '#111827',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  success: '#16A34A',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  caption: { fontSize: 13, fontWeight: '400' },
  amount: { fontSize: 36, fontWeight: '700' },
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
} as const;

export const theme = { colors, spacing, typography, radii };

export type Theme = typeof theme;
