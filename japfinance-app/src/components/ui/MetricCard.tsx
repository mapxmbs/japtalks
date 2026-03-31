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
  up: 'border border-japhub-gray-medium/20 bg-japhub-gray-light text-japhub-gray-dark',
  down: 'border border-japhub-gray-medium/20 bg-japhub-gray-light text-japhub-gray-dark',
  neutral: 'border border-japhub-gray-medium/15 bg-japhub-gray-light/80 text-japhub-gray-medium',
};

const variantBorder: Record<MetricVariant, string> = {
  neutral: 'border-japhub-gray-medium/15',
  success: 'border-l-4 border-l-success-500 border-japhub-gray-medium/15',
  info:    'border-l-4 border-l-info-500 border-japhub-gray-medium/15',
  warning: 'border-l-4 border-l-warning-500 border-japhub-gray-medium/15',
  danger:  'border-l-4 border-l-error-500 border-japhub-gray-medium/15',
};

const variantIcon: Record<MetricVariant, string> = {
  neutral: 'text-japhub-gray-medium',
  success: 'text-success-600',
  info:    'text-info-600',
  warning: 'text-warning-600',
  danger:  'text-error-600',
};

export const MetricCard = ({
  title,
  value,
  caption,
  icon: Icon,
  variant = 'neutral',
  trend,
  layout = 'default',
  className,
  isLoading = false,
  onActivate,
}: MetricCardProps) => {
  const interactive = Boolean(onActivate) && !isLoading;
  const iconColor = variantIcon[variant];
  const shellClass = clsx(
    'rounded-xl border bg-white',
    variantBorder[variant],
    DesignTokens.animation.transition,
    'flex min-w-0 flex-col overflow-hidden',
    layout === 'default' ? 'p-5' : 'p-4',
    interactive &&
      'cursor-pointer text-left hover:border-japhub-gray-medium/30 hover:bg-japhub-gray-light/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-japhub-gray-dark/20 focus-visible:ring-offset-1',
    !interactive && 'hover:bg-japhub-gray-light/20',
    className,
  );

  const inner = (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="text-sm font-medium uppercase tracking-wide text-japhub-gray-medium">
          {title}
        </span>
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-japhub-gray-light/80">
          {typeof Icon === 'function' ? (
            <Icon className={clsx('h-3.5 w-3.5', iconColor)} strokeWidth={1.5} />
          ) : isValidElement(Icon) ? (
            Icon
          ) : null}
        </div>
      </div>

      <div className="mb-1">
        {isLoading ? (
          <div className="h-7 w-2/3 animate-pulse rounded bg-japhub-gray-medium/15" aria-hidden="true" />
        ) : (
          <p className="font-sans text-xl font-semibold tabular-nums leading-tight text-japhub-gray-dark">
            {value}
          </p>
        )}
      </div>

      {caption && (
        <p className="truncate text-sm leading-normal text-japhub-gray-medium" title={caption}>
          {caption}
        </p>
      )}
      {trend && (
        <div
          className={clsx(
            'mt-2 inline-flex items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-sm font-medium',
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
