import React from 'react';
import { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface StatsCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  change?: string;
  trend?: 'up' | 'down';
}

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon: Icon,
  variant = 'neutral',
  change,
  trend,
}) => {
  const variants = {
    success: 'bg-green-50 text-green-600',
    error: 'bg-red-50 text-red-600',
    warning: 'bg-yellow-50 text-yellow-600',
    info: 'bg-blue-50 text-blue-600',
    neutral: 'bg-gray-50 text-gray-600',
  };

  return (
    <div className="bg-white rounded-xl p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-gray-500 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          {change && (
            <p
              className={clsx(
                'text-xs mt-1',
                trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'
              )}
            >
              {change}
            </p>
          )}
        </div>
        <div
          className={clsx(
            'w-10 h-10 rounded-lg flex items-center justify-center',
            variants[variant]
          )}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
