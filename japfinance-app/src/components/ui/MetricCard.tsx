import { isValidElement, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

type MetricVariant = 'neutral' | 'success' | 'info' | 'warning' | 'danger';

interface MetricCardProps {
  title: string;
  value: string;
  caption?: string;
  icon: LucideIcon | ReactNode;
  variant?: MetricVariant;
  trend?: {
    value: string;
    tone: 'up' | 'down' | 'neutral';
    description?: string;
  };
  layout?: 'default' | 'compact';
  className?: string;
  isLoading?: boolean;
}

const trendStyles = {
  up: 'text-japhub-gray-dark bg-gray-100 border border-gray-200',
  down: 'text-japhub-gray-dark bg-gray-100 border border-gray-200',
  neutral: 'text-japhub-gray-medium bg-japhub-gray-light border border-gray-200',
};

export const MetricCard = ({
  title,
  value,
  caption,
  icon: Icon,
  trend,
  layout = 'default',
  className,
  isLoading = false,
}: MetricCardProps) => {
  return (
    <div
      className={clsx(
        DesignTokens.japhub.card.baseBordered,
        DesignTokens.animation.transition,
        'flex flex-col min-w-0 overflow-hidden hover:shadow-card-hover',
        layout === 'default' ? DesignTokens.card.padding : DesignTokens.card.paddingSmall,
        'animate-fade-in',
        className,
      )}
      role="region"
      aria-label={`${title}: ${value}`}
      title={caption || title}
    >
      <div className={clsx('flex items-start justify-between', DesignTokens.spacing.gap, 'mb-3')}>
        <p className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.japhub.text.secondary, 'flex-1 min-w-0')}>
          {title}
        </p>
        <div className={clsx(DesignTokens.border.radius, 'bg-japhub-gray-light p-2.5 flex items-center justify-center flex-shrink-0')}>
          {typeof Icon === 'function' ? (
            <Icon className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
          ) : isValidElement(Icon) ? (
            Icon
          ) : null}
        </div>
      </div>

      <div className="mb-2">
        {isLoading ? (
          <div className="h-8 bg-gray-200 rounded animate-pulse w-3/4" aria-hidden="true" />
        ) : (
          <p
            className={clsx(
              layout === 'default' ? DesignTokens.typography.valueSmall : 'text-base font-semibold',
              DesignTokens.japhub.text.primary,
              'leading-tight tracking-tight',
            )}
            title={value}
          >
            {value}
          </p>
        )}
      </div>

      {caption && (
        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'leading-relaxed truncate')} title={caption}>
          {caption}
        </p>
      )}
      {trend && (
        <div
          className={clsx(
            'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 mt-2 whitespace-nowrap',
            DesignTokens.typography.label,
            trendStyles[trend.tone],
          )}
        >
          {trend.tone === 'up' && '↑'}
          {trend.tone === 'down' && '↓'}
          {trend.tone === 'neutral' && '→'}
          {trend.value}
        </div>
      )}
    </div>
  );
};

