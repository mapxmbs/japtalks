import React from 'react'
import { LucideIcon, Inbox } from 'lucide-react'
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
    <div className={`bg-white rounded-lg shadow-sm p-12 text-center ${className}`}>
      {/* Ícone Grande */}
      <Icon className="mx-auto h-16 w-16 mb-4" style={{ color: '#827F7F60' }} />

      {/* Título */}
      <h3 className="text-lg font-medium mb-2" style={{ color: '#000000' }}>
        {title}
      </h3>

      {/* Descrição */}
      {description && (
        <p className="text-sm max-w-md mx-auto mb-6" style={{ color: '#827F7F' }}>
          {description}
        </p>
      )}

      {/* Ação (botão) */}
      {action && (
        <Button
          variant="primary"
          icon={action.icon}
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </div>
  )
}


