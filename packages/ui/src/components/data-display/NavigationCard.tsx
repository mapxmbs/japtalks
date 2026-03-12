import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';
import { hoverPattern } from '../../tokens/motion';

export interface NavigationCardProps {
  to?: string;
  href?: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  onClick?: () => void;
  className?: string;
  active?: boolean;
}

export function NavigationCard({
  label,
  description,
  icon: Icon,
  onClick,
  className,
  active,
  to,
  href,
}: NavigationCardProps) {
  const Comp = href ? 'a' : to ? 'a' : 'button';
  const motionProps = {
    whileHover: { y: hoverPattern.translateY, scale: hoverPattern.scale },
    transition: { duration: motionTokens.base },
  };

  const content = (
    <>
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-japhub-md',
          active ? 'bg-japhub-gray-dark/20 text-japhub-gray-dark' : 'bg-japhub-gray-light text-japhub-gray-dark'
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-sm text-japhub-black">{label}</p>
        {description && <p className="text-xs text-japhub-gray-medium mt-0.5">{description}</p>}
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-japhub-gray-medium" />
    </>
  );

  const baseClasses = cn(
    'flex w-full items-center gap-3 rounded-japhub-lg border-2 p-4 text-left transition-all duration-motion-base focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2',
    active
      ? 'border-japhub-gray-dark bg-japhub-gray-dark text-japhub-white'
      : 'border-neutral-200 bg-japhub-white text-japhub-black hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-md'
  );

  if (Comp === 'a') {
    return (
      <motion.a
        href={href ?? to}
        className={cn(baseClasses, className)}
        {...motionProps}
      >
        {content}
      </motion.a>
    );
  }

  return (
    <motion.button type="button" onClick={onClick} className={cn(baseClasses, className)} {...motionProps}>
      {content}
    </motion.button>
  );
}
