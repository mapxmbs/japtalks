import { LucideIcon } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'neutral' | 'success' | 'warning' | 'error';
}

const variantBorderClasses = {
  neutral: 'border-gray-200',
  success: 'border-success-200',
  warning: 'border-warning-200',
  error: 'border-error-200',
};

export const KPICard = ({ label, value, icon: Icon, variant = 'neutral' }: KPICardProps) => (
  <div
    className={`rounded-xl border bg-white p-4 shadow-sm transition-shadow hover:shadow-md min-w-0 ${variantBorderClasses[variant]}`}
    role="region"
    aria-label={`${label}: ${value}`}
  >
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium truncate">
          {label}
        </p>
        <p className="mt-1 text-lg font-bold text-japhub-black truncate">{value}</p>
      </div>
      <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-japhub-gray-light border border-gray-200 flex items-center justify-center">
        <Icon className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
      </div>
    </div>
  </div>
);
