import { type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';

export interface PageHeaderProps {
  title: string;
  description?: string;
  /** Icon or element to the left of the title */
  icon?: ReactNode;
  /** Actions (e.g. primary button) on the right */
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, icon, actions, className }: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.base }}
      className={cn('flex flex-wrap items-center justify-between gap-4 sm:gap-5', className)}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {icon && (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-japhub-lg bg-japhub-gray-light text-japhub-gray-dark sm:h-14 sm:w-14">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-sans text-2xl font-bold tracking-tight text-japhub-black sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="mt-0.5 text-base text-japhub-gray-medium">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </motion.div>
  );
}
