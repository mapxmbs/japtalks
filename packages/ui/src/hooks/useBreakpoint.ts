import { useState, useEffect } from 'react';
import { breakpoints } from '../tokens/breakpoints';
import type { BreakpointToken } from '../tokens/breakpoints';

export function useBreakpoint(): BreakpointToken {
  const [current, setCurrent] = useState<BreakpointToken>(() => {
    if (typeof window === 'undefined') return 'md';
    const w = window.innerWidth;
    if (w >= breakpoints['2xl']) return '2xl';
    if (w >= breakpoints.xl) return 'xl';
    if (w >= breakpoints.lg) return 'lg';
    if (w >= breakpoints.md) return 'md';
    if (w >= breakpoints.sm) return 'sm';
    return 'sm';
  });

  useEffect(() => {
    const handler = () => {
      const w = window.innerWidth;
      if (w >= breakpoints['2xl']) setCurrent('2xl');
      else if (w >= breakpoints.xl) setCurrent('xl');
      else if (w >= breakpoints.lg) setCurrent('lg');
      else if (w >= breakpoints.md) setCurrent('md');
      else if (w >= breakpoints.sm) setCurrent('sm');
      else setCurrent('sm');
    };
    window.addEventListener('resize', handler);
    handler();
    return () => window.removeEventListener('resize', handler);
  }, []);

  return current;
}
