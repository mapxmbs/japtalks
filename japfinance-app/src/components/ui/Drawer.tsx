import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  side?: 'left' | 'right';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeClasses = {
  sm: 'w-80',
  md: 'w-96',
  lg: 'w-[28rem]',
  xl: 'w-[32rem]',
};

export const Drawer = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  side = 'right',
  size = 'md',
}: DrawerProps) => {
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <div
        className={clsx(
          'fixed inset-0 bg-black/45 backdrop-blur-sm transition-opacity',
          DesignTokens.layer.modalBackdrop,
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={drawerRef}
        className={clsx(
          'fixed flex flex-col bg-white shadow-2xl',
          DesignTokens.layer.modalContent,
          'min-h-0 max-h-[100dvh] h-[100dvh]',
          side === 'right' ? 'right-0 top-0' : 'left-0 top-0',
          sizeClasses[size],
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
      >
        {/* Borda esquerda só no painel — sem arredondar o topo (evita “triângulo”/sombra quebrada) */}
        <div className="absolute left-0 top-0 bottom-0 w-px bg-zinc-200/80" aria-hidden />

        <div className={clsx(DesignTokens.modal.header, 'flex items-center justify-between flex-shrink-0')}>
          <h2 id="drawer-title" className={DesignTokens.typography.sectionTitle}>
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={DesignTokens.button.icon}
            aria-label="Fechar"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        <div className={clsx(DesignTokens.modal.body, 'overscroll-contain')}>{children}</div>

        {footer && <div className={clsx(DesignTokens.modal.footer, 'flex-shrink-0')}>{footer}</div>}
      </div>
    </>,
    document.body,
  );
};
