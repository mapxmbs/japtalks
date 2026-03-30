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
        className="fixed inset-0 z-[100] bg-black/45 backdrop-blur-[3px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={drawerRef}
        className={clsx(
          'fixed z-[110] flex flex-col bg-white shadow-2xl',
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

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200/90 flex-shrink-0 bg-white">
          <h2
            id="drawer-title"
            className={clsx('text-base font-semibold', DesignTokens.japhub.text.primary)}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={clsx(
              'p-2 rounded-full border border-zinc-200 bg-white',
              'hover:bg-zinc-50 transition-colors',
            )}
            aria-label="Fechar"
          >
            <X className="h-4 w-4 text-japhub-gray-medium" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>

        {footer && (
          <div className="border-t border-zinc-200/90 px-5 py-3 bg-zinc-50 flex-shrink-0">{footer}</div>
        )}
      </div>
    </>,
    document.body,
  );
};
