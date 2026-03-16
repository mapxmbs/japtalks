import { isValidElement, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import clsx from 'clsx';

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

/* Estilo único neutro — sem cores por variante; alinhado à identidade Japurá */
const variantTokens: Record<MetricVariant, { background: string; border: string; iconBg: string; iconColor: string }> = {
  neutral: {
    background: '#FFFFFF',
    border: '#E5E7EB',
    iconBg: '#F0EFEE',
    iconColor: '#202121',
  },
  success: {
    background: '#FFFFFF',
    border: '#E5E7EB',
    iconBg: '#F0EFEE',
    iconColor: '#202121',
  },
  info: {
    background: '#FFFFFF',
    border: '#E5E7EB',
    iconBg: '#F0EFEE',
    iconColor: '#202121',
  },
  warning: {
    background: '#FFFFFF',
    border: '#E5E7EB',
    iconBg: '#F0EFEE',
    iconColor: '#202121',
  },
  danger: {
    background: '#FFFFFF',
    border: '#E5E7EB',
    iconBg: '#F0EFEE',
    iconColor: '#202121',
  },
};

const trendStyles = {
  up: 'text-japhub-text bg-gray-100 border border-gray-200',
  down: 'text-japhub-text bg-gray-100 border border-gray-200',
  neutral: 'text-japhub-gray-medium bg-japhub-gray-light border border-gray-200',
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
}: MetricCardProps) => {
  return (
    <div
      className={clsx(
        'rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden',
        'flex flex-col min-w-0 transition-shadow hover:shadow-md',
        'animate-fade-in',
        layout === 'default' ? 'p-5' : 'p-4',
        className,
      )}
      role="region"
      aria-label={`${title}: ${value}`}
      title={caption || title}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wide flex-1 min-w-0 line-clamp-2">
          {title}
        </p>
        <div className="rounded-xl bg-japhub-gray-light p-2.5 flex items-center justify-center flex-shrink-0">
          {(() => {
            if (typeof Icon === 'function') {
              const IconComponent = Icon as LucideIcon;
              return <IconComponent className="h-5 w-5 text-japhub-text" strokeWidth={2} />;
            }
            if (isValidElement(Icon)) {
              return Icon;
            }
            return null;
          })()}
        </div>
      </div>

      <div className="mb-2">
        {isLoading ? (
          <div className="h-8 bg-gray-200 rounded animate-pulse w-3/4" aria-hidden="true" />
        ) : (
          <p
            className={clsx(
              'font-semibold text-japhub-text leading-tight tracking-tight',
              layout === 'default' ? 'text-lg sm:text-xl' : 'text-base sm:text-lg',
            )}
            title={value}
          >
            {value}
          </p>
        )}
      </div>

      {caption && (
        <p className="text-xs text-japhub-gray-medium leading-relaxed truncate" title={caption}>
          {caption}
        </p>
      )}
      {trend && (
        <div
          className={clsx(
            'inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap mt-2',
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

