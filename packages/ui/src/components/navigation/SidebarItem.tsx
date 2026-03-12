import { type ReactNode } from 'react';
import { type LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useSidebarVariant } from '../layout/Sidebar';

export interface SidebarItemProps {
  /** Label (or use children) */
  label?: ReactNode;
  children?: ReactNode;
  icon?: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  href?: string;
  onClick?: () => void;
  className?: string;
  as?: 'a' | 'button';
}

export function SidebarItem({
  label,
  children,
  icon: Icon,
  active,
  disabled,
  href,
  onClick,
  className,
  as,
}: SidebarItemProps) {
  const variant = useSidebarVariant();
  const Comp = as ?? (href ? 'a' : 'button');
  const contentLabel = label ?? children;

  const baseClasses =
    variant === 'dark'
      ? 'flex h-10 min-h-[40px] w-full items-center gap-3 rounded-japhub-md px-3 py-2.5 text-left text-sm font-medium transition-colors duration-motion-base focus:outline-none focus:ring-2 focus:ring-white/30 focus:ring-offset-2 focus:ring-offset-japhub-gray-dark disabled:pointer-events-none disabled:opacity-50'
      : 'flex h-10 min-h-[40px] w-full items-center gap-3 rounded-japhub-md px-3 py-2.5 text-left text-sm font-medium transition-colors duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 focus:ring-offset-japhub-gray-light disabled:pointer-events-none disabled:opacity-50';

  const activeClasses =
    variant === 'dark'
      ? active
        ? 'bg-white/20 text-white'
        : 'text-white/90 hover:bg-white/10 hover:text-white'
      : active
        ? 'bg-japhub-gray-light text-japhub-gray-dark font-semibold'
        : 'text-japhub-gray-dark hover:bg-japhub-gray-light/80';

  const content = (
    <>
      {Icon && <Icon className="h-5 w-5 shrink-0" aria-hidden />}
      <span className="min-w-0 truncate">{contentLabel}</span>
    </>
  );

  const combinedClassName = cn(baseClasses, activeClasses, className);

  if (Comp === 'a' && href && !disabled) {
    return (
      <a href={href} className={combinedClassName} aria-current={active ? 'page' : undefined}>
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={combinedClassName}
      aria-current={active ? 'page' : undefined}
      aria-disabled={disabled}
    >
      {content}
    </button>
  );
}
