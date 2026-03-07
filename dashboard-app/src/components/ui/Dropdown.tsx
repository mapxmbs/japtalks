import React, { useRef, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'

export interface DropdownOption {
  value: string
  label: string
  icon?: React.ReactNode
  disabled?: boolean
}

interface DropdownProps {
  isOpen: boolean
  onClose: () => void
  options: DropdownOption[]
  value?: string
  onChange: (value: string) => void
  trigger?: React.ReactNode
  align?: 'left' | 'right'
  minWidth?: number
  maxHeight?: number
  className?: string
}

export const Dropdown: React.FC<DropdownProps> = ({
  isOpen,
  onClose,
  options,
  value,
  onChange,
  trigger,
  align = 'right',
  minWidth = 200,
  maxHeight = 384,
  className = ''
}) => {
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 })
  const [isPositioned, setIsPositioned] = useState(false)
  const triggerRef = useRef<HTMLDivElement>(null)

  // Calcula a posição do dropdown baseado no trigger
  useEffect(() => {
    if (isOpen && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop
      const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft

      let left = rect.left + scrollLeft
      
      // Alinhamento
      if (align === 'right') {
        left = rect.right + scrollLeft - minWidth
      }

      setPosition({
        top: rect.bottom + scrollTop + 4,
        left: Math.max(8, left), // Mínimo 8px da borda
        width: Math.max(rect.width, minWidth)
      })
      setIsPositioned(true)
    } else if (!isOpen) {
      setIsPositioned(false)
    }
  }, [isOpen, align, minWidth])

  // Atualiza posição no scroll e resize
  useEffect(() => {
    if (!isOpen) return

    const updatePosition = () => {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect()
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft

        let left = rect.left + scrollLeft
        
        if (align === 'right') {
          left = rect.right + scrollLeft - minWidth
        }

        setPosition({
          top: rect.bottom + scrollTop + 4,
          left: Math.max(8, left),
          width: Math.max(rect.width, minWidth)
        })
      }
    }

    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)

    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
    }
  }, [isOpen, align, minWidth])

  const handleOptionClick = (option: DropdownOption) => {
    if (option.disabled) return
    onChange(option.value)
    onClose()
  }

  return (
    <>
      {/* Trigger */}
      {trigger && (
        <div ref={triggerRef} className={className}>
          {trigger}
        </div>
      )}

      {/* Dropdown com Portal */}
      {isOpen && isPositioned && createPortal(
        <>
          {/* Backdrop invisível para fechar */}
          <div 
            className="fixed inset-0 z-40"
            onClick={onClose}
            aria-hidden="true"
          />
          
          {/* Menu Dropdown - z-50 para ficar abaixo de modais (z-100) */}
          <div
            className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 py-1 animate-in fade-in slide-in-from-top-2 duration-200"
            style={{
              top: position.top,
              left: position.left,
              minWidth: minWidth,
              maxHeight: maxHeight,
              width: align === 'left' ? position.width : 'auto'
            }}
            role="menu"
            aria-orientation="vertical"
          >
            <div className="overflow-y-auto" style={{ maxHeight: maxHeight - 8 }}>
              {options.map((option) => {
                const isSelected = value === option.value
                
                return (
                  <button
                    key={option.value}
                    onClick={() => handleOptionClick(option)}
                    disabled={option.disabled}
                    className={`
                      w-full flex items-center justify-between px-4 py-2 text-sm transition-colors
                      ${isSelected 
                        ? 'bg-blue-50 text-japhub-gray-dark font-medium' 
                        : 'text-japhub-gray-dark hover:bg-japhub-gray-light'
                      }
                      ${option.disabled 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'cursor-pointer'
                      }
                    `}
                    role="menuitem"
                  >
                    <div className="flex items-center gap-2">
                      {option.icon && (
                        <span className="flex-shrink-0">
                          {option.icon}
                        </span>
                      )}
                      <span>{option.label}</span>
                    </div>
                    
                    {isSelected && (
                      <Check className="w-4 h-4 flex-shrink-0" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </>,
        document.body
      )}
    </>
  )
}

// Componente auxiliar para facilitar o uso com botão
interface DropdownButtonProps extends Omit<DropdownProps, 'isOpen' | 'onClose' | 'trigger'> {
  buttonContent: React.ReactNode
  buttonClassName?: string
}

export const DropdownButton: React.FC<DropdownButtonProps> = ({
  buttonContent,
  buttonClassName = '',
  ...dropdownProps
}) => {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Dropdown
      {...dropdownProps}
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      trigger={
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={buttonClassName}
          aria-haspopup="true"
          aria-expanded={isOpen}
        >
          {buttonContent}
        </button>
      }
    />
  )
}

