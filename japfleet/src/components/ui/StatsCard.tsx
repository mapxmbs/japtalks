import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { clsx } from 'clsx';
import { motion } from 'framer-motion';

interface StatsCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant?: 'success' | 'error' | 'warning' | 'info' | 'neutral';
  change?: string;
  trend?: 'up' | 'down';
  trendValue?: string;
  index?: number;
}

const variantConfig = {
  neutral: {
    iconBg: 'linear-gradient(135deg, #3E3F40 0%, #2A2B2C 100%)',
    iconGlow: 'rgba(62, 63, 64, 0.3)',
    borderColor: '#E5E7EB',
  },
  success: {
    iconBg: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    iconGlow: 'rgba(16, 185, 129, 0.4)',
    borderColor: '#A7F3D0',
  },
  error: {
    iconBg: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    iconGlow: 'rgba(239, 68, 68, 0.4)',
    borderColor: '#FECACA',
  },
  warning: {
    iconBg: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    iconGlow: 'rgba(245, 158, 11, 0.4)',
    borderColor: '#FDE68A',
  },
  info: {
    iconBg: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    iconGlow: 'rgba(59, 130, 246, 0.4)',
    borderColor: '#BFDBFE',
  },
};

export const StatsCard: React.FC<StatsCardProps> = ({
  label,
  value,
  icon: Icon,
  variant = 'neutral',
  change,
  trend,
  trendValue,
  index = 0,
}) => {
  const config = variantConfig[variant];
  const displayChange = trendValue ?? change;

  return (
    <motion.div
      className="group relative overflow-hidden rounded-xl bg-white border shadow-card"
      style={{ borderColor: config.borderColor }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.1,
        type: 'spring',
        stiffness: 100,
      }}
      whileHover={{
        y: -8,
        scale: 1.02,
        boxShadow: `0 25px 50px -12px rgba(0, 0, 0, 0.15)`,
      }}
    >
      <div
        className="absolute top-0 right-0 w-32 h-32 opacity-5 blur-3xl pointer-events-none"
        style={{ background: config.iconBg }}
      />

      <div className="relative p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm text-gray-500 mb-1 font-medium">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {displayChange && (
              <div className="flex items-center gap-1 mt-1">
                {trend === 'up' && <TrendingUp className="w-3 h-3 text-green-600" />}
                {trend === 'down' && <TrendingDown className="w-3 h-3 text-red-600" />}
                <p
                  className={clsx(
                    'text-xs font-medium',
                    trend === 'up'
                      ? 'text-green-600'
                      : trend === 'down'
                        ? 'text-red-600'
                        : 'text-gray-500'
                  )}
                >
                  {displayChange}
                </p>
              </div>
            )}
          </div>
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg relative overflow-hidden"
            style={{
              background: config.iconBg,
              boxShadow: `0 8px 20px -4px ${config.iconGlow}`,
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
            <Icon className="w-6 h-6 text-white relative z-10" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
