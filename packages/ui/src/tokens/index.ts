export { colors } from './colors';
export { spacing } from './spacing';
export { motion, hoverPattern } from './motion';
export { radius } from './radius';
export type { RadiusToken } from './radius';
export { shadows } from './shadows';
export type { ShadowToken } from './shadows';
export {
  typography,
  fontFamily,
  fontWeight,
  fontSize,
  letterSpacing,
} from './typography';
export { breakpoints } from './breakpoints';
export type { BreakpointToken } from './breakpoints';

/** @deprecated Use radius instead */
export const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  full: '999px',
} as const;
