import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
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
      DesignTokens.japhub.card.baseBordered,
      DesignTokens.card.paddingLarge,
      'text-center',
      className,
    )}
  >
    <div className={clsx('inline-flex items-center justify-center w-14 h-14 rounded-xl bg-japhub-gray-light mb-5')}>
      <Icon className="h-7 w-7 text-japhub-gray-medium" strokeWidth={2} />
    </div>
    <h3 className={clsx(DesignTokens.typography.cardTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
      {title}
    </h3>
    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mb-6 max-w-md mx-auto leading-relaxed')}>
      {description}
    </p>
    {action && (
      <Button onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);
