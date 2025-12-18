import { LucideIcon } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState = ({ 
  icon: Icon, 
  title, 
  description, 
  action,
  className 
}: EmptyStateProps) => (
  <div className={`glass-card p-12 text-center ${className || ''}`}>
    <div className="inline-flex items-center justify-center 
                    w-20 h-20 rounded-full bg-neutral-100 mb-6">
      <Icon className="h-10 w-10 text-japhub-gray-medium opacity-50" />
    </div>
    <h3 className="mb-2 font-sans text-xl font-semibold text-japhub-black">
      {title}
    </h3>
    <p className="mb-6 text-sm text-japhub-gray-medium max-w-md mx-auto">
      {description}
    </p>
    {action && (
      <Button onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
