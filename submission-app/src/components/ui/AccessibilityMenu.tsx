import React, { useState } from 'react'
import { Accessibility, Check, X } from 'lucide-react'
import { useHighContrast } from '../../hooks/useHighContrast'

interface AccessibilityMenuProps {
  className?: string
}

export const AccessibilityMenu: React.FC<AccessibilityMenuProps> = ({ className = '' }) => {
  const [isOpen, setIsOpen] = useState(false)
  const { highContrast, toggleHighContrast } = useHighContrast()

  return (
    <div className={`fixed bottom-6 right-6 z-50 ${className}`}>
      {/* Menu Flutuante */}
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-white rounded-xl shadow-2xl border border-neutral-200 p-4 w-72 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-neutral-900 flex items-center gap-2">
              <Accessibility className="w-5 h-5 text-primary-600" />
              Acessibilidade
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-neutral-100 rounded-lg transition-colors"
              aria-label="Fechar menu de acessibilidade"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            {/* Alto Contraste */}
            <button
              onClick={toggleHighContrast}
              className={`
                w-full flex items-center justify-between p-3 rounded-lg border-2 transition-all duration-200
                ${highContrast 
                  ? 'bg-primary-50 border-primary-600 text-primary-900' 
                  : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-50'
                }
              `}
            >
              <div className="flex items-center gap-3">
                <div className={`
                  w-10 h-10 rounded-lg flex items-center justify-center
                  ${highContrast ? 'bg-primary-600' : 'bg-neutral-200'}
                `}>
                  <span className={`text-xl ${highContrast ? 'text-white' : 'text-neutral-600'}`}>
                    ◐
                  </span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-sm">Alto Contraste</p>
                  <p className="text-xs opacity-75">Aumenta o contraste visual</p>
                </div>
              </div>
              {highContrast && (
                <Check className="w-5 h-5 text-primary-600" />
              )}
            </button>

            {/* Informações Adicionais */}
            <div className="pt-3 border-t border-neutral-200">
              <p className="text-xs text-neutral-600">
                Este site segue as diretrizes WCAG 2.1 nível AA para acessibilidade.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Botão Flutuante */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-14 h-14 rounded-full flex items-center justify-center
          bg-gradient-primary text-white shadow-lg hover:shadow-xl
          transition-all duration-200 hover:scale-110 active:scale-95
          ${isOpen ? 'ring-4 ring-primary-200' : ''}
        `}
        aria-label="Menu de acessibilidade"
        aria-expanded={isOpen}
      >
        <Accessibility className={`w-6 h-6 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

export default AccessibilityMenu


