import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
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
  className,
}: EmptyStateProps) => (
  <div
    className={clsx(
      'rounded-xl border border-japhub-gray-medium/15 bg-white p-8 text-center sm:p-10',
      className,
    )}
  >
    <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-japhub-gray-light/80">
      <Icon className="h-5 w-5 text-japhub-gray-medium" strokeWidth={1.5} />
    </div>
    <h3 className="mb-1 font-sans text-base font-semibold text-japhub-gray-dark">
      {title}
    </h3>
    <p className="mx-auto mb-5 max-w-sm text-sm leading-relaxed text-japhub-gray-medium">
      {description}
    </p>
    {action && (
      <Button onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
