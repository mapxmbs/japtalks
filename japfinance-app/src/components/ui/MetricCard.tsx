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

const variantTokens: Record<MetricVariant, { background: string; border: string; iconBg: string; iconColor: string }> = {
  neutral: {
    background: 'linear-gradient(135deg, #FFFFFF 0%, #F6F5F4 100%)',
    border: 'rgba(130, 127, 127, 0.3)',
    iconBg: '#3E3F40',
    iconColor: '#FFFFFF',
  },
  success: {
    background: 'linear-gradient(135deg, #FFFFFF 0%, #F0FDF4 100%)',
    border: 'rgba(5, 150, 105, 0.35)',
    iconBg: '#059669',
    iconColor: '#FFFFFF',
  },
  info: {
    background: 'linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%)',
    border: 'rgba(37, 99, 235, 0.3)',
    iconBg: '#2563EB',
    iconColor: '#FFFFFF',
  },
  warning: {
    background: 'linear-gradient(135deg, #FFFFFF 0%, #FFFBEB 100%)',
    border: 'rgba(245, 158, 11, 0.35)',
    iconBg: '#F59E0B',
    iconColor: '#FFFFFF',
  },
  danger: {
    background: 'linear-gradient(135deg, #FFFFFF 0%, #FEF2F2 100%)',
    border: 'rgba(220, 38, 38, 0.35)',
    iconBg: '#DC2626',
    iconColor: '#FFFFFF',
  },
};

const trendStyles = {
  up: 'text-success-700 bg-success-50 border border-success-200',
  down: 'text-error-700 bg-error-50 border border-error-200',
  neutral: 'text-japhub-gray-medium bg-japhub-gray-light border border-neutral-200',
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
  const tokens = variantTokens[variant];

  return (
    <div
      className={clsx(
        'rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden',
        'flex flex-col min-w-0',
        'animate-fade-in',
        layout === 'default' ? 'p-6' : 'p-5',
        className,
      )}
      style={{
        background: tokens.background,
        borderColor: tokens.border,
      }}
      role="region"
      aria-label={`${title}: ${value}`}
      title={caption || title}
    >
      {/* Header com ícone e título */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-neutral-500 uppercase tracking-wide mb-1">{title}</p>
        </div>
        <div
          className="rounded-full p-3 flex items-center justify-center flex-shrink-0 shadow-sm"
          style={{
            backgroundColor: tokens.iconBg,
            color: tokens.iconColor,
          }}
        >
          {(() => {
            if (typeof Icon === 'function') {
              const IconComponent = Icon as LucideIcon;
              return <IconComponent className="h-6 w-6" strokeWidth={2.5} />;
            }
            if (isValidElement(Icon)) {
              return Icon;
            }
            return null;
          })()}
        </div>
      </div>

      {/* Valor - Hero Element */}
      <div className="mb-3 min-w-0 w-full flex items-center justify-center">
        {isLoading ? (
          <div className="h-10 bg-neutral-200 rounded animate-pulse" aria-hidden="true" />
        ) : (
          <p 
            className={clsx(
              'font-bold text-japhub-black leading-none tracking-tight text-center',
              'overflow-hidden text-ellipsis max-w-full px-2',
              layout === 'default' ? 'text-xl sm:text-2xl md:text-3xl' : 'text-lg sm:text-xl md:text-2xl'
            )}
            title={value}
            style={{ 
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              wordBreak: 'break-word'
            }}
          >
            {value}
          </p>
        )}
      </div>

      {/* Caption e Trend */}
      <div className="flex items-center justify-between gap-2 mt-auto min-w-0">
        {caption && (
          <p className="text-xs text-neutral-600 leading-relaxed flex-1 min-w-0 truncate" title={caption}>
            {caption}
          </p>
        )}
        {trend && (
          <div
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap flex-shrink-0',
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
    </div>
  );
};

