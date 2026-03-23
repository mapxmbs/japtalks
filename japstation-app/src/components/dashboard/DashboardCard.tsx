import React from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

interface DashboardCardProps {
  children: React.ReactNode;
  className?: string;
  /** Borda lateral (ex: risco/atraso) */
  borderLeft?: 'zinc' | 'amber' | 'red' | 'emerald';
  as?: 'div' | 'a';
  href?: string;
}

const borderLeftClass = {
  zinc: 'border-l-zinc-400',
  amber: 'border-l-amber-500',
  red: 'border-l-red-500',
  emerald: 'border-l-emerald-500',
};

export function DashboardCard({
  children,
  className,
  borderLeft,
  as: Component = 'div',
  href,
}: DashboardCardProps) {
  const base = clsx(
    DesignTokens.border.radiusLarge,
    DesignTokens.border.default,
    'p-3',
    'shadow-dashboard-card hover:shadow-dashboard-card-hover',
    DesignTokens.animation.transitionSlow,
    'hover:-translate-y-1 min-h-0 overflow-hidden'
  );
  const border = borderLeft ? `border-l-4 ${borderLeftClass[borderLeft]}` : '';

  if (Component === 'a' && href) {
    return (
      <a href={href} className={clsx(base, border, className)}>
        {children}
      </a>
    );
  }

  return <div className={clsx(base, border, className)}>{children}</div>;
}
