import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  showCloseButton?: boolean
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true
}) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-full mx-4'
  }

  // Renderiza o modal usando Portal para garantir que ele sempre apareça acima de tudo
  // e não seja afetado por overflow: hidden ou z-index dos elementos pais
  // z-[100] garante que modais fiquem acima de dropdowns (z-50)
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto">
          {/* Backdrop - Fundo escurecido clicável para fechar */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Container de centralização */}
          <div className="flex min-h-full items-center justify-center p-4">
            {/* Modal Content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ 
                type: "spring", 
                damping: 25, 
                stiffness: 300,
                duration: 0.3
              }}
              className={`relative w-full ${sizeClasses[size]} overflow-hidden rounded-3xl bg-gradient-to-br from-white via-white to-japhub-gray-light/50 shadow-2xl border border-gray-200/50`}
              style={{
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0, 0, 0, 0.05)'
              }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby={title ? 'modal-title' : undefined}
            >
              {/* Decorative gradient corner */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-japhub-gray-light/40 to-japhub-gray-medium/10 rounded-full blur-3xl -z-0" />
              {/* Header */}
              {(title || showCloseButton) && (
                <div className="relative z-10 flex items-center justify-between border-b border-gray-200/50 bg-gradient-to-r from-transparent to-japhub-gray-light/30 px-8 py-5">
                  {title && (
                    <motion.h3 
                      id="modal-title" 
                      className="text-xl font-extrabold text-japhub-text"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      {title}
                    </motion.h3>
                  )}
                  {showCloseButton && (
                    <motion.button
                      onClick={onClose}
                      className="text-gray-400 hover:text-japhub-text transition-colors p-2 rounded-xl hover:bg-gradient-to-br hover:from-gray-100 hover:to-gray-200"
                      aria-label="Fechar modal"
                      whileHover={{ scale: 1.15, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      transition={{ duration: 0.2, type: "spring" }}
                    >
                      <X className="w-5 h-5" />
                    </motion.button>
                  )}
                </div>
              )}

              {/* Content */}
              <motion.div 
                className="relative z-10 px-8 py-6"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                {children}
              </motion.div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}

interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  type?: 'danger' | 'warning' | 'info'
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  type = 'info'
}) => {
  const getColors = () => {
    switch (type) {
      case 'danger':
        return {
          button: DesignTokens.button.danger,
          icon: 'text-red-600'
        }
      case 'warning':
        return {
          button: DesignTokens.button.primary,
          icon: 'text-yellow-600'
        }
      case 'info':
      default:
        return {
          button: DesignTokens.button.primary,
          icon: 'text-japhub-text'
        }
    }
  }

  const colors = getColors()

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
    >
      <div className="space-y-4">
        <p className="text-japhub-gray-medium">{message}</p>
        
        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className={clsx(DesignTokens.button.secondary)}
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              onConfirm()
              onClose()
            }}
            className={clsx(colors.button)}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  )
}

