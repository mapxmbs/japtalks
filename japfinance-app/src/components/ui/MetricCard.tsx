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
  /** Se definido, o cartão vira botão (acessível) e executa a ação ao clicar */
  onActivate?: () => void;
}

const trendStyles = {
  up: 'border border-japhub-gray-medium/25 bg-japhub-gray-light text-japhub-gray-dark',
  down: 'border border-japhub-gray-medium/25 bg-japhub-gray-light text-japhub-gray-dark',
  neutral: 'border border-japhub-gray-medium/20 bg-japhub-gray-light/80 text-japhub-gray-medium',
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
  onActivate,
}: MetricCardProps) => {
  const interactive = Boolean(onActivate) && !isLoading;
  const shellClass = clsx(
    DesignTokens.japhub.card.baseBordered,
    DesignTokens.animation.transition,
    'flex min-w-0 flex-col overflow-hidden animate-fade-in',
    /** Padding único nas grelhas JAPPay (`layout="compact"`); default mantém mais ar no resto do app */
    layout === 'default' ? DesignTokens.card.padding : DesignTokens.card.paddingSmall,
    interactive &&
      'cursor-pointer text-left hover:border-japhub-gray-medium/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/25 focus-visible:ring-offset-2',
    !interactive && 'hover:shadow-card-hover',
    className,
  );

  const inner = (
    <>
      <div className={clsx('mb-2 flex items-start justify-between', DesignTokens.spacing.gap)}>
        <div className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.japhub.text.secondary, 'min-w-0 flex-1')}>
          {title}
        </div>
        <div
          className={clsx(
            'flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-japhub-gray-light',
            '[&_svg]:h-5 [&_svg]:w-5 [&_svg]:shrink-0 [&_svg]:text-japhub-gray-dark',
          )}
        >
          {typeof Icon === 'function' ? (
            <Icon className="h-5 w-5 text-japhub-gray-dark" strokeWidth={2} />
          ) : isValidElement(Icon) ? (
            Icon
          ) : null}
        </div>
      </div>

      <div className="mb-2">
        {isLoading ? (
          <div className="h-8 w-3/4 animate-pulse rounded-xl bg-japhub-gray-medium/20" aria-hidden="true" />
        ) : (
          <div
            className={clsx(
              DesignTokens.typography.valueSmall,
              DesignTokens.japhub.text.primary,
              'tabular-nums leading-tight tracking-tight',
            )}
            title={value}
          >
            {value}
          </div>
        )}
      </div>

      {caption && (
        <div
          className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'truncate leading-relaxed')}
          title={caption}
        >
          {caption}
        </div>
      )}
      {trend && (
        <div
          className={clsx(
            'mt-2 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1',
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
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        className={clsx(shellClass, 'font-sans')}
        onClick={onActivate}
        aria-label={`${title}: ${value}. ${caption || ''} Abrir`.trim()}
      >
        {inner}
      </button>
    );
  }

  return (
    <div
      className={shellClass}
      role="region"
      aria-label={`${title}: ${value}`}
      title={caption || title}
    >
      {inner}
    </div>
  );
};

