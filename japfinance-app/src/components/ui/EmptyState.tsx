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
  <div className={`rounded-xl border border-gray-200 bg-white p-8 sm:p-10 text-center shadow-sm ${className || ''}`}>
    <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-japhub-gray-light border border-gray-200 mb-5">
      <Icon className="h-7 w-7 text-japhub-gray-medium" strokeWidth={2} />
    </div>
    <h3 className="mb-2 text-lg font-semibold text-japhub-black">
      {title}
    </h3>
    <p className="mb-6 text-sm text-japhub-gray-medium max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {action && (
      <Button onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
