import React from 'react'
import { LucideIcon, Inbox } from 'lucide-react'
import { motion } from 'framer-motion'
import { Button } from './Button'

interface EmptyStateProps {
  /** Ícone a ser exibido */
  icon?: LucideIcon
  /** Título do estado vazio */
  title: string
  /** Descrição/mensagem explicativa */
  description?: string
  /** Ação opcional (botão) */
  action?: {
    label: string
    onClick: () => void
    icon?: LucideIcon
  }
  /** Classe CSS adicional */
  className?: string
}

/**
 * EmptyState - Componente de estado vazio do Design System JapHub
 * 
 * Usado quando não há conteúdo para exibir em listas, tabelas, etc.
 * - Ícone grande cinza
 * - Título e descrição
 * - Ação opcional
 * 
 * @example
 * ```tsx
 * <EmptyState
 *   icon={FileText}
 *   title="Nenhum formulário encontrado"
 *   description="Tente ajustar sua busca ou filtros"
 *   action={{
 *     label: "Criar Novo",
 *     onClick: () => navigate('/forms/new'),
 *     icon: Plus
 *   }}
 * />
 * ```
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <motion.div 
      className={`relative overflow-hidden bg-gradient-to-br from-white via-japhub-gray-light/30 to-white rounded-3xl shadow-xl border border-gray-200/50 p-16 text-center ${className}`}
      style={{
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-gradient-to-br from-japhub-gray-light/40 to-japhub-gray-medium/10 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-64 h-64 bg-gradient-to-br from-japhub-gray-medium/10 to-japhub-gray-light/40 rounded-full blur-3xl" />
      
      {/* Ícone Grande */}
      <motion.div
        className="relative z-10"
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ 
          type: "spring", 
          stiffness: 200, 
          damping: 15,
          delay: 0.1
        }}
      >
        <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-japhub-gray-light to-gray-200 flex items-center justify-center shadow-lg mb-6">
          <Icon className="h-10 w-10 text-japhub-gray-medium" />
        </div>
      </motion.div>

      {/* Título */}
      <motion.h3 
        className="text-2xl font-extrabold text-japhub-black mb-3 relative z-10" 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        {title}
      </motion.h3>

      {/* Descrição */}
      {description && (
        <motion.p 
          className="text-base max-w-md mx-auto mb-8 text-japhub-gray-medium font-medium relative z-10" 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {description}
        </motion.p>
      )}

      {/* Ação (botão) */}
      {action && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Button
            variant="primary"
            icon={action.icon}
            onClick={action.onClick}
          >
            {action.label}
          </Button>
        </motion.div>
      )}
    </motion.div>
  )
}


