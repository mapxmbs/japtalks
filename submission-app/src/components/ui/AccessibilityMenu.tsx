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
      {isOpen && (
        <div className="absolute bottom-16 right-0 bg-white rounded-xl shadow-xl border border-gray-200 p-4 w-72 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-japhub-black flex items-center gap-2">
              <Accessibility className="w-5 h-5 text-japhub-gray-dark" />
              Acessibilidade
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-japhub-gray-light rounded-lg transition-colors text-japhub-gray-medium"
              aria-label="Fechar menu de acessibilidade"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <button
              onClick={toggleHighContrast}
              className={`
                w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all duration-200
                ${highContrast 
                  ? 'bg-japhub-gray-light border-japhub-gray-dark text-japhub-black' 
                  : 'bg-white border-gray-200 text-japhub-gray-dark hover:bg-japhub-gray-light/50'
                }
              `}
            >
              <div className="flex items-center gap-3">
                <div className={`
                  w-10 h-10 rounded-lg flex items-center justify-center
                  ${highContrast ? 'bg-japhub-gray-dark' : 'bg-japhub-gray-light'}
                `}>
                  <span className={`text-xl ${highContrast ? 'text-white' : 'text-japhub-gray-medium'}`}>
                    ◐
                  </span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-sm">Alto Contraste</p>
                  <p className="text-xs opacity-75">Aumenta o contraste visual</p>
                </div>
              </div>
              {highContrast && (
                <Check className="w-5 h-5 text-japhub-gray-dark" />
              )}
            </button>

            <div className="pt-3 border-t border-gray-200">
              <p className="text-xs text-japhub-gray-medium">
                Este site segue as diretrizes WCAG 2.1 nível AA para acessibilidade.
              </p>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-12 h-12 rounded-full flex items-center justify-center
          bg-japhub-gray-dark text-white shadow-lg hover:shadow-xl hover:bg-japhub-black
          transition-all duration-200 hover:scale-105 active:scale-95
          ${isOpen ? 'ring-2 ring-japhub-gray-medium ring-offset-2' : ''}
        `}
        aria-label="Menu de acessibilidade"
        aria-expanded={isOpen}
      >
        <Accessibility className={`w-5 h-5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
    </div>
  )
}

export default AccessibilityMenu


