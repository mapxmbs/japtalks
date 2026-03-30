import { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface OverlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
}

export const OverlayModal = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: OverlayModalProps) => {
  const widthClass = size === 'xl' ? 'max-w-4xl' : size === 'lg' ? 'max-w-2xl' : 'max-w-xl';

  useEffect(() => {
    if (!isOpen) return;

    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    document.addEventListener('keydown', handler);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener('keydown', handler);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className={DesignTokens.modal.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby={description ? 'modal-description' : undefined}
    >
      <div
        className={clsx(
          'w-full flex flex-col max-h-[90dvh] min-h-0',
          DesignTokens.layer.modalContent,
          widthClass,
          DesignTokens.bg.primary,
          DesignTokens.border.radiusLarge,
          'shadow-2xl border-0 ring-0 overflow-hidden',
        )}
      >
        <div className={clsx(DesignTokens.modal.header, 'flex items-start justify-between gap-4 flex-shrink-0')}>
          <div className="min-w-0">
            <h3 id="modal-title" className={DesignTokens.typography.modalTitle}>
              {title}
            </h3>
            {description && (
              <p id="modal-description" className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={clsx(DesignTokens.button.icon, 'flex-shrink-0')}
            aria-label="Fechar modal"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>
        <div className={clsx(DesignTokens.modal.body, 'scrollbar-thin')}>{children}</div>
        {footer && <div className={clsx(DesignTokens.modal.footer, 'flex-shrink-0')}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
};
