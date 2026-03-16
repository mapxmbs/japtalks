/**
 * JAPHub Design System - Border radius tokens
 */
export const radius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  full: '999px',
} as const;

export type RadiusToken = keyof typeof radius;
