import React from 'react';
import { CheckCircle, AlertTriangle, XCircle, Info, X, LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

type AlertVariant = 'success' | 'warning' | 'danger' | 'info';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  dismissable?: boolean;
  onDismiss?: () => void;
  className?: string;
}

const variantConfig: Record<AlertVariant, { icon: LucideIcon; className: string }> = {
  success: {
    icon: CheckCircle,
    className: 'alert-success',
  },
  warning: {
    icon: AlertTriangle,
    className: 'alert-warning',
  },
  danger: {
    icon: XCircle,
    className: 'alert-danger',
  },
  info: {
    icon: Info,
    className: 'alert-info',
  },
};

export const Alert: React.FC<AlertProps> = ({
  variant = 'info',
  title,
  children,
  dismissable = false,
  onDismiss,
  className = '',
}) => {
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <motion.div
      className={`${config.className} ${className}`}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex gap-3">
        <Icon className="h-5 w-5 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          {title && <p className="font-semibold mb-1">{title}</p>}
          <div className="text-sm">{children}</div>
        </div>
        {dismissable && (
          <button
            onClick={onDismiss}
            className="p-1 rounded-lg hover:bg-black/10 transition-colors flex-shrink-0"
            aria-label="Fechar alerta"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </motion.div>
  );
};
