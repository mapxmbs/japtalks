import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {}

export const GlassCard = forwardRef<HTMLDivElement, GlassCardProps>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        'rounded-japhub-2xl border border-neutral-200/80 bg-gradient-to-br from-japhub-white to-neutral-50/80 shadow-[0_15px_35px_rgba(0,0,0,0.08)] transition-all duration-motion-base hover:-translate-y-1 hover:scale-[1.02] hover:border-info-200/50 hover:shadow-[0_25px_55px_rgba(32,33,33,0.18)] animate-[japhub-fade-in]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

GlassCard.displayName = 'GlassCard';
