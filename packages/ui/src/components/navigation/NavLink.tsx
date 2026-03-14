import { type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface NavLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  children: ReactNode;
  active?: boolean;
  activeClassName?: string;
}

export function NavLink({
  children,
  className,
  active,
  activeClassName,
  ...props
}: NavLinkProps) {
  return (
    <a
      className={cn(
        'text-sm font-medium transition-colors duration-motion-base',
        active ? 'text-japhub-text font-semibold' : 'text-japhub-gray-medium hover:text-japhub-text',
        active && activeClassName,
        className
      )}
      aria-current={active ? 'page' : undefined}
      {...props}
    >
      {children}
    </a>
  );
}
