import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface FooterProps {
  children?: ReactNode;
  /** e.g. slogan image or text */
  className?: string;
}

export function Footer({ children, className }: FooterProps) {
  return (
    <footer
      className={cn(
        'border-t border-neutral-200/60 bg-japhub-gray-light py-5',
        className
      )}
    >
      <div className="flex items-center justify-center">{children}</div>
    </footer>
  );
}
