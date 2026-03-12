import { type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '../../utils/cn';
import { Button } from '../forms/Button';
import { motion as motionTokens } from '../../tokens/motion';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.base }}
      className={cn(
        'rounded-japhub-xl border border-neutral-200 bg-japhub-white p-12 text-center shadow-sm',
        className
      )}
    >
      <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100">
        <Icon className="h-10 w-10 text-japhub-gray-medium opacity-50" aria-hidden />
      </div>
      <h3 className="mb-2 font-sans text-xl font-semibold text-japhub-black">{title}</h3>
      <p className="mx-auto mb-6 max-w-md text-sm text-japhub-gray-medium">{description}</p>
      {action && (
        <Button onClick={action.onClick}>{action.label}</Button>
      )}
    </motion.div>
  );
}
