import { type ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      {/* Overlay - backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
        style={{ zIndex: 1 }}
      />
      {/* Modal Container - acima do overlay */}
      <div
        className={clsx(
          DesignTokens.modal.container,
          'relative min-w-0 bg-white',
          className
        )}
        onClick={(e) => e.stopPropagation()}
        style={{ zIndex: 2 }}
      >
        {title && (
          <div className={clsx(DesignTokens.modal.header, 'flex min-w-0 items-center justify-between gap-3')}>
            <h2 id="modal-title" className={clsx(DesignTokens.typography.modalTitle, 'min-w-0 truncate pr-2')}>
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className={clsx(DesignTokens.button.icon, 'outline-none focus:outline-none focus-visible:outline-none')}
              aria-label="Fechar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className={DesignTokens.modal.body}>{children}</div>
      </div>
    </div>
  );
}
