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
}: MetricCardProps) => {
  const tokens = variantTokens[variant];

  return (
    <div
      className={clsx(
        'relative overflow-hidden rounded-3xl border shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl',
        layout === 'default' ? 'p-8' : 'p-6',
        'flex flex-col items-center justify-center text-center',
        className,
      )}
      style={{ background: tokens.background, borderColor: tokens.border }}
    >
      <div className="flex flex-col items-center justify-center gap-4 w-full">
        <div
          className="rounded-2xl p-4 shadow-md flex items-center justify-center"
          style={{
            backgroundColor: tokens.iconBg,
            color: tokens.iconColor,
          }}
        >
          {(() => {
            if (typeof Icon === 'function') {
              const IconComponent = Icon as LucideIcon;
              return <IconComponent className="h-8 w-8" strokeWidth={1.5} />;
            }
            if (isValidElement(Icon)) {
              return Icon;
            }
            return null;
          })()}
        </div>
        <div className="flex flex-col items-center justify-center gap-2 w-full px-2">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium">{title}</p>
          <p className={clsx(
            'font-sans text-japhub-black font-bold break-words text-center w-full',
            layout === 'default' 
              ? value.length > 20 
                ? 'text-xl' 
                : value.length > 12
                ? 'text-2xl'
                : 'text-3xl'
              : value.length > 15
              ? 'text-lg'
              : 'text-xl'
          )}>
            {value}
          </p>
          {caption && <p className="mt-1 text-sm text-japhub-gray-medium max-w-xs">{caption}</p>}
        </div>
      </div>
      {trend && (
        <div
          className={clsx(
            'mt-6 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em]',
            trendStyles[trend.tone],
          )}
        >
          {trend.value}
          {trend.description && (
            <span className="font-normal normal-case text-japhub-gray-medium">{trend.description}</span>
          )}
        </div>
      )}
      <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/40 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-16 -left-12 h-32 w-32 rounded-full bg-white/50 blur-2xl" />
    </div>
  );
};

