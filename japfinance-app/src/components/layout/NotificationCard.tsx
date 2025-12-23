import React, { useEffect, useRef } from 'react';
import { Wrench, X } from 'lucide-react';
import clsx from 'clsx';

interface NotificationCardProps {
  isOpen: boolean;
  onClose: () => void;
  anchorRef?: React.RefObject<HTMLButtonElement>;
}

export const NotificationCard: React.FC<NotificationCardProps> = ({
  isOpen,
  onClose,
  anchorRef,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  // Fechar ao clicar fora do card
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        cardRef.current &&
        !cardRef.current.contains(event.target as Node) &&
        anchorRef?.current &&
        !anchorRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose, anchorRef]);

  // Fechar ao pressionar ESC
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay escuro */}
      <div
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Card de Notificações */}
      <div
        ref={cardRef}
        className={clsx(
          'fixed z-50 w-[90vw] sm:w-96 max-w-md',
          'bg-white rounded-xl shadow-2xl border border-neutral-200',
          'animate-fade-in',
          'overflow-hidden',
          'top-16 right-4 sm:right-6 md:right-8 lg:right-10'
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Notificações"
      >
        {/* Header do Card */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-200 bg-gradient-to-r from-japhub-gray-light/50 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-japhub-gray-dark text-white">
              <Wrench className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-japhub-black">Notificações</h3>
              <p className="text-xs text-japhub-gray-medium">Em desenvolvimento</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-japhub-gray-medium transition-all duration-200 hover:bg-japhub-gray-light hover:text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 active:scale-95"
            aria-label="Fechar notificações"
          >
            <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Conteúdo do Card */}
        <div className="p-6 sm:p-8">
          <div className="flex flex-col items-center justify-center text-center space-y-4 py-8">
            <div className="rounded-full bg-warning-100 p-4">
              <Wrench className="h-8 w-8 text-warning-600" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div className="space-y-2 max-w-xs">
              <h4 className="text-lg font-semibold text-japhub-black">
                Em Desenvolvimento
              </h4>
              <p className="text-sm text-japhub-gray-medium leading-relaxed">
                O sistema de notificações está sendo desenvolvido e estará disponível em breve.
              </p>
            </div>
          </div>
        </div>

        {/* Footer do Card */}
        <div className="px-5 py-3 border-t border-neutral-200 bg-japhub-gray-light/30">
          <p className="text-xs text-center text-japhub-gray-medium">
            Você será notificado quando esta funcionalidade estiver disponível
          </p>
        </div>
      </div>
    </>
  );
};

