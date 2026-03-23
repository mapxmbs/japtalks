import { type ReactNode } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

interface CardProps {
  children: ReactNode;
  className?: string;
}

interface CardHeaderProps {
  children: ReactNode;
  className?: string;
}

interface CardContentProps {
  children: ReactNode;
  className?: string;
}

interface CardFooterProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={clsx(
        DesignTokens.card.base,
        DesignTokens.card.padding,
        DesignTokens.card.hover,
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: CardHeaderProps) {
  return (
    <div className={clsx('border-0 bg-zinc-50/80 px-6 py-4', className)}>
      {children}
    </div>
  );
}

export function CardContent({ children, className }: CardContentProps) {
  return <div className={clsx(DesignTokens.card.padding, className)}>{children}</div>;
}

export function CardFooter({ children, className }: CardFooterProps) {
  return (
    <div className={clsx('border-0 bg-zinc-50/60 px-6 py-4', className)}>
      {children}
    </div>
  );
}
