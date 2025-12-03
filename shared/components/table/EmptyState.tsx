import React from 'react'
import { FileQuestion, Search, Filter, Inbox } from 'lucide-react'

interface EmptyStateProps {
  type?: 'no-data' | 'no-results' | 'no-filter' | 'loading'
  title?: string
  description?: string
  action?: {
    label: string
    onClick: () => void
  }
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type = 'no-data',
  title,
  description,
  action
}) => {
  const getIcon = () => {
    switch (type) {
      case 'no-data':
        return <Inbox className="w-16 h-16" />
      case 'no-results':
        return <Search className="w-16 h-16" />
      case 'no-filter':
        return <Filter className="w-16 h-16" />
      default:
        return <FileQuestion className="w-16 h-16" />
    }
  }

  const getDefaultTitle = () => {
    switch (type) {
      case 'no-data':
        return 'Nenhum dado disponível'
      case 'no-results':
        return 'Nenhum resultado encontrado'
      case 'no-filter':
        return 'Nenhum item corresponde aos filtros'
      default:
        return 'Sem dados'
    }
  }

  const getDefaultDescription = () => {
    switch (type) {
      case 'no-data':
        return 'Ainda não há dados para exibir. Adicione novos itens para começar.'
      case 'no-results':
        return 'Tente ajustar sua pesquisa ou usar termos diferentes.'
      case 'no-filter':
        return 'Ajuste os filtros aplicados ou limpe-os para ver todos os itens.'
      default:
        return 'Não há informações para mostrar no momento.'
    }
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="text-gray-400 mb-4">
        {getIcon()}
      </div>
      
      <h3 className="text-lg font-semibold text-gray-900 mb-2">
        {title || getDefaultTitle()}
      </h3>
      
      <p className="text-sm text-gray-600 text-center max-w-md mb-6">
        {description || getDefaultDescription()}
      </p>
      
      {action && (
        <button
          onClick={action.onClick}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}

