import clsx from 'clsx';
import { LucideIcon, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DesignTokens } from '@japhub/shared';

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'neutral' | 'success' | 'warning' | 'error';
  valueColor?: string;
  to?: string;
}

export const KPICard = ({ label, value, icon: Icon, valueColor, to }: KPICardProps) => {
  const content = (
    <div
      className={clsx(
        'flex flex-col py-3 px-4 min-w-0',
        to && 'hover:bg-japhub-gray-light/50 cursor-pointer transition-colors',
      )}
      role="region"
      aria-label={`${label}: ${value}`}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={clsx('w-3.5 h-3.5 flex-shrink-0', DesignTokens.japhub.text.secondary)} strokeWidth={2} />
        <span className={clsx(DesignTokens.japhub.card.sectionLabel, '!text-sm !tracking-wide truncate')}>
          {label}
        </span>
        {to && (
          <ChevronRight className={clsx('w-3 h-3 flex-shrink-0 ml-auto opacity-0 group-hover:opacity-60 transition-opacity', DesignTokens.japhub.text.secondary)} />
        )}
      </div>
      <p className={clsx('text-xl font-semibold tabular-nums tracking-tight truncate', valueColor || 'text-japhub-gray-dark')}>
        {value}
      </p>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="group">
        {content}
      </Link>
    );
  }

  return content;
};
