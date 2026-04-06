import React from 'react';
import { LucideIcon, Inbox } from 'lucide-react';
import { clsx } from 'clsx';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
    icon?: LucideIcon;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div className={clsx('bg-white rounded-xl border-0 shadow-card p-12 text-center', className)}>
      <div className="mx-auto w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center mb-5">
        <Icon className="h-7 w-7 text-zinc-400" />
      </div>
      <h3 className="text-lg font-semibold text-zinc-900 mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-zinc-500 max-w-sm mx-auto mb-6">{description}</p>
      )}
      {action && (
        <Button variant="primary" size="md" icon={action.icon} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
};
