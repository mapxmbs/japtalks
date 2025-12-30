import { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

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

  // Prevenir scroll do body e adicionar handler de Escape
  useEffect(() => {
    if (!isOpen) return;

    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    // Salvar a posição de scroll atual
    const scrollY = window.scrollY;
    
    // Bloquear scroll do body e manter posição
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
    
    document.addEventListener('keydown', handler);

    return () => {
      // Restaurar scroll do body
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      
      document.removeEventListener('keydown', handler);
      
      // Restaurar posição de scroll após um pequeno delay para garantir que os estilos foram removidos
      requestAnimationFrame(() => {
        window.scrollTo(0, scrollY);
      });
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      aria-describedby={description ? "modal-description" : undefined}
    >
      <div className={`relative w-full ${widthClass} overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-2xl max-h-[90vh] flex flex-col`}>
        <div className="flex items-start justify-between border-b border-neutral-200 px-6 py-5 flex-shrink-0">
          <div>
            <h3 id="modal-title" className="font-sans text-2xl font-semibold text-japhub-black">{title}</h3>
            {description && (
              <p id="modal-description" className="mt-1 text-sm text-japhub-gray-medium">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-neutral-200 bg-white p-2 text-japhub-gray-dark transition-all duration-200 hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:text-japhub-black focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
            aria-label="Fechar modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 scrollbar-thin">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t border-neutral-200 bg-japhub-gray-light px-6 py-4 flex-shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

