/**
 * Estados refinados de loading e erro
 * Skeleton loading personalizado
 * Estados de erro contextuais
 * Empty states com ilustrações
 * Retry inteligente
 */

import React from 'react'
import { AlertCircle, RefreshCw, Search, Filter, FileText } from 'lucide-react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

interface SubmissionStatesProps {
  type: 'loading' | 'error' | 'empty' | 'no-results' | 'offline' | 'retry'
  title?: string
  message?: string
  action?: {
    label: string
    onClick: () => void
    variant?: 'primary' | 'secondary' | 'outline'
  }
  icon?: React.ReactNode
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showIllustration?: boolean
}

// Skeleton para loading
export const SubmissionSkeleton: React.FC<{ count?: number; variant?: 'card' | 'table' }> = ({ 
  count = 3, 
  variant = 'card' 
}) => {
  if (variant === 'table') {
    return (
      <div className="space-y-3">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="animate-pulse">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="h-6 bg-gray-200 rounded-full w-16"></div>
                  <div className="h-8 bg-gray-200 rounded w-20"></div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse">
          <Card className="p-6">
            <div className="space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded-full w-20"></div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 rounded w-full"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </div>
              <div className="flex justify-between items-center pt-4">
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-8 bg-gray-200 rounded w-20"></div>
              </div>
            </div>
          </Card>
        </div>
      ))}
    </div>
  )
}

// Estado de loading principal
export const SubmissionLoadingState: React.FC<{ 
  message?: string
  showSkeleton?: boolean
  skeletonCount?: number
  skeletonVariant?: 'card' | 'table'
}> = ({ 
  message = 'Carregando submissões...', 
  showSkeleton = true,
  skeletonCount = 6,
  skeletonVariant = 'card'
}) => {
  return (
    <div className="space-y-6">
      {showSkeleton && (
        <SubmissionSkeleton count={skeletonCount} variant={skeletonVariant} />
      )}
      <div className="flex justify-center">
        <div className="flex items-center space-x-3 text-gray-600">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span className="text-sm">{message}</span>
        </div>
      </div>
    </div>
  )
}

// Estado de erro refinado
export const SubmissionErrorState: React.FC<{
  error: string
  onRetry?: () => void
  onRefresh?: () => void
  showDetails?: boolean
  errorType?: 'network' | 'server' | 'permission' | 'unknown'
}> = ({ 
  error, 
  onRetry, 
  onRefresh, 
  showDetails = false,
  errorType = 'unknown'
}) => {
  const getErrorIcon = () => {
    switch (errorType) {
      case 'network':
        return <AlertCircle className="w-8 h-8 text-red-500" />
      case 'server':
        return <AlertCircle className="w-8 h-8 text-orange-500" />
      case 'permission':
        return <AlertCircle className="w-8 h-8 text-yellow-500" />
      default:
        return <AlertCircle className="w-8 h-8 text-red-500" />
    }
  }

  const getErrorTitle = () => {
    switch (errorType) {
      case 'network':
        return 'Problema de Conexão'
      case 'server':
        return 'Erro do Servidor'
      case 'permission':
        return 'Acesso Negado'
      default:
        return 'Erro ao Carregar'
    }
  }

  const getErrorMessage = () => {
    switch (errorType) {
      case 'network':
        return 'Verifique sua conexão com a internet e tente novamente.'
      case 'server':
        return 'O servidor está temporariamente indisponível. Tente novamente em alguns minutos.'
      case 'permission':
        return 'Você não tem permissão para acessar este conteúdo.'
      default:
        return 'Ocorreu um erro inesperado. Tente novamente.'
    }
  }

  return (
    <Card className="p-8 text-center border-red-200 bg-red-50">
      <div className="space-y-4">
        {getErrorIcon()}
        <div>
          <h3 className="text-lg font-semibold text-red-800 mb-2">
            {getErrorTitle()}
          </h3>
          <p className="text-red-600 text-sm mb-4">
            {getErrorMessage()}
          </p>
          {showDetails && (
            <details className="text-xs text-red-500 text-left bg-red-100 p-3 rounded">
              <summary className="cursor-pointer font-medium">Detalhes técnicos</summary>
              <pre className="mt-2 whitespace-pre-wrap">{error}</pre>
            </details>
          )}
        </div>
        <div className="flex justify-center space-x-3">
          {onRetry && (
            <Button onClick={onRetry} variant="primary">
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          )}
          {onRefresh && (
            <Button onClick={onRefresh} variant="outline">
              Atualizar Página
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

// Estado vazio refinado
export const SubmissionEmptyState: React.FC<{
  title?: string
  message?: string
  action?: {
    label: string
    onClick: () => void
  }
  illustration?: 'default' | 'search' | 'filter' | 'submissions'
}> = ({ 
  title = 'Nenhuma submissão encontrada',
  message = 'Você ainda não possui submissões registradas.',
  action,
  illustration = 'default'
}) => {
  const getIllustration = () => {
    switch (illustration) {
      case 'search':
        return <Search className="w-16 h-16 text-gray-300" />
      case 'filter':
        return <Filter className="w-16 h-16 text-gray-300" />
      case 'submissions':
        return <FileText className="w-16 h-16 text-gray-300" />
      default:
        return (
          <div className="text-6xl mb-4">
            📋
          </div>
        )
    }
  }

  return (
    <Card className="p-12 text-center">
      <div className="space-y-6">
        {getIllustration()}
        <div>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">
            {title}
          </h3>
          <p className="text-gray-600 max-w-md mx-auto">
            {message}
          </p>
        </div>
        {action && (
          <Button onClick={action.onClick} variant="primary">
            {action.label}
          </Button>
        )}
      </div>
    </Card>
  )
}

// Estado de "nenhum resultado" para busca/filtros
export const SubmissionNoResultsState: React.FC<{
  searchQuery?: string
  onClearSearch?: () => void
  onClearFilters?: () => void
  hasActiveFilters?: boolean
}> = ({ 
  searchQuery, 
  onClearSearch, 
  onClearFilters,
  hasActiveFilters = false
}) => {
  return (
    <Card className="p-8 text-center">
      <div className="space-y-4">
        <Search className="w-12 h-12 text-gray-300 mx-auto" />
        <div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            Nenhum resultado encontrado
          </h3>
          <p className="text-gray-600 mb-4">
            {searchQuery ? (
              <>Não encontramos submissões para "<span className="font-medium">{searchQuery}</span>"</>
            ) : (
              'Tente ajustar os filtros ou termos de busca.'
            )}
          </p>
        </div>
        <div className="flex justify-center space-x-3">
          {searchQuery && onClearSearch && (
            <Button onClick={onClearSearch} variant="outline">
              Limpar Busca
            </Button>
          )}
          {hasActiveFilters && onClearFilters && (
            <Button onClick={onClearFilters} variant="outline">
              Limpar Filtros
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

// Estado offline
export const SubmissionOfflineState: React.FC<{
  onRetry?: () => void
}> = ({ onRetry }) => {
  return (
    <Card className="p-8 text-center border-yellow-200 bg-yellow-50">
      <div className="space-y-4">
        <div className="text-4xl">📡</div>
        <div>
          <h3 className="text-lg font-semibold text-yellow-800 mb-2">
            Você está offline
          </h3>
          <p className="text-yellow-600 text-sm">
            Verifique sua conexão com a internet para continuar.
          </p>
        </div>
        {onRetry && (
          <Button onClick={onRetry} variant="primary">
            <RefreshCw className="w-4 h-4 mr-2" />
            Tentar Novamente
          </Button>
        )}
      </div>
    </Card>
  )
}

// Estado de retry
export const SubmissionRetryState: React.FC<{
  message?: string
  onCancel?: () => void
}> = ({ 
  message = 'Tentando novamente...', 
  onCancel 
}) => {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="text-center space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
        <div>
          <p className="text-gray-600 text-sm">{message}</p>
          {onCancel && (
            <Button 
              onClick={onCancel} 
              variant="ghost" 
              size="sm" 
              className="mt-2"
            >
              Cancelar
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Componente principal de estados
export const SubmissionStates: React.FC<SubmissionStatesProps> = ({
  type,
  title,
  message,
  action,
  icon,
  className = '',
  size = 'md',
  showIllustration = true
}) => {
  const sizeClasses = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8'
  }

  const getDefaultContent = () => {
    switch (type) {
      case 'loading':
        return {
          title: 'Carregando...',
          message: 'Buscando suas submissões',
          icon: <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        }
      case 'error':
        return {
          title: 'Erro ao carregar',
          message: 'Não foi possível carregar as submissões',
          icon: <AlertCircle className="w-8 h-8 text-red-500" />
        }
      case 'empty':
        return {
          title: 'Nenhuma submissão',
          message: 'Você ainda não possui submissões',
          icon: <FileText className="w-8 h-8 text-gray-400" />
        }
      case 'no-results':
        return {
          title: 'Nenhum resultado',
          message: 'Tente ajustar os filtros de busca',
          icon: <Search className="w-8 h-8 text-gray-400" />
        }
      case 'offline':
        return {
          title: 'Você está offline',
          message: 'Verifique sua conexão com a internet',
          icon: <div className="text-4xl">📡</div>
        }
      case 'retry':
        return {
          title: 'Tentando novamente...',
          message: 'Aguarde enquanto tentamos novamente',
          icon: <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
        }
      default:
        return {
          title: 'Estado desconhecido',
          message: 'Algo inesperado aconteceu',
          icon: <AlertCircle className="w-8 h-8 text-gray-400" />
        }
    }
  }

  const content = getDefaultContent()
  const finalTitle = title || content.title
  const finalMessage = message || content.message
  const finalIcon = icon || content.icon

  return (
    <Card className={`text-center ${sizeClasses[size]} ${className}`}>
      <div className="space-y-4">
        {showIllustration && (
          <div className="flex justify-center">
            {finalIcon}
          </div>
        )}
        <div>
          <h3 className={`font-semibold text-gray-800 mb-2 ${
            size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-base' : 'text-lg'
          }`}>
            {finalTitle}
          </h3>
          <p className={`text-gray-600 ${
            size === 'lg' ? 'text-base' : 'text-sm'
          }`}>
            {finalMessage}
          </p>
        </div>
        {action && (
          <Button 
            onClick={action.onClick} 
            variant={action.variant || 'primary'}
            size={size}
          >
            {action.label}
          </Button>
        )}
      </div>
    </Card>
  )
}

export default SubmissionStates
