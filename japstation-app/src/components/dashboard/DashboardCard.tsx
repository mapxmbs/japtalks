import React from 'react';
import clsx from 'clsx';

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
  const base = 'rounded-3xl border border-zinc-200/80 p-4 shadow-dashboard-card hover:shadow-dashboard-card-hover transition-all duration-300 hover:-translate-y-1 min-h-0';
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
