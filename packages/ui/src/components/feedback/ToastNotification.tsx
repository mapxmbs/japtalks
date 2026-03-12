import { type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { motion as motionTokens } from '../../tokens/motion';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral';

export interface ToastNotificationProps {
  isVisible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  variant?: ToastVariant;
  duration?: number;
  className?: string;
}

const variantStyles: Record<ToastVariant, { bg: string; border: string; icon: ReactNode }> = {
  success: {
    bg: 'bg-success-50',
    border: 'border-success-200',
    icon: <CheckCircle2 className="h-5 w-5 text-success-600" />,
  },
  error: {
    bg: 'bg-error-50',
    border: 'border-error-200',
    icon: <AlertCircle className="h-5 w-5 text-error-600" />,
  },
  warning: {
    bg: 'bg-warning-50',
    border: 'border-warning-200',
    icon: <AlertTriangle className="h-5 w-5 text-warning-600" />,
  },
  info: {
    bg: 'bg-info-50',
    border: 'border-info-200',
    icon: <Info className="h-5 w-5 text-info-600" />,
  },
  neutral: {
    bg: 'bg-japhub-gray-light',
    border: 'border-neutral-200',
    icon: <Info className="h-5 w-5 text-japhub-gray-dark" />,
  },
};

export function ToastNotification({
  isVisible,
  onClose,
  title,
  message,
  variant = 'neutral',
  className,
}: ToastNotificationProps) {
  const styles = variantStyles[variant];

  const content = (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.96 }}
          transition={{ duration: motionTokens.base }}
          className="fixed right-4 top-4 z-[100] sm:right-6 md:right-8"
        >
          <div
            role="alert"
            className={cn(
              'flex min-w-[280px] max-w-md items-start gap-3 rounded-japhub-lg border p-4 shadow-lg',
              styles.bg,
              styles.border,
              className
            )}
          >
            <span className="shrink-0">{styles.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-japhub-black">{title}</p>
              {message && <p className="mt-0.5 text-sm text-japhub-gray-medium">{message}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded p-1 text-japhub-gray-medium hover:bg-black/5 hover:text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(content, document.body);
}
