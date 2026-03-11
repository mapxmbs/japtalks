/**
 * Lista principal de submissões
 * Layout responsivo (cards mobile, tabela desktop)
 * Paginação infinita ou numérica
 * Estados de loading com skeleton
 * Empty state com ilustração
 */

import React, { useState } from 'react'
import { FormSubmission } from '../../types/form'
import { SubmissionCardList } from './SubmissionCard'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { AnimatedWrapper } from '../ui/AnimatedWrapper'

interface SubmissionListProps {
  submissions: FormSubmission[]
  isLoading?: boolean
  isLoadingMore?: boolean
  hasMore?: boolean
  onLoadMore?: () => void
  onViewDetails?: (submission: FormSubmission) => void
  onResubmit?: (submission: FormSubmission) => void
  onDownload?: (submission: FormSubmission) => void
  variant?: 'cards' | 'table' | 'auto'
  className?: string
}

// Skeleton para loading
const SubmissionSkeleton: React.FC = () => (
  <Card className="p-3 sm:p-4 animate-pulse">
    <div className="flex justify-between items-start">
      <div className="flex-1 min-w-0 pr-3">
        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
        <div className="flex space-x-2 sm:space-x-4">
          <div className="h-3 bg-gray-200 rounded w-20 sm:w-24"></div>
          <div className="h-3 bg-gray-200 rounded w-16 sm:w-20"></div>
        </div>
      </div>
      <div className="flex flex-col items-end space-y-2 flex-shrink-0">
        <div className="h-6 bg-gray-200 rounded-full w-12 sm:w-16"></div>
        <div className="h-8 bg-gray-200 rounded w-16 sm:w-20"></div>
      </div>
    </div>
  </Card>
)

// Tabela para desktop
const SubmissionTable: React.FC<{
  submissions: FormSubmission[]
  onViewDetails?: (submission: FormSubmission) => void
  onResubmit?: (submission: FormSubmission) => void
  onDownload?: (submission: FormSubmission) => void
}> = ({ submissions, onViewDetails, onResubmit, onDownload }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
      <table className="min-w-full divide-y divide-gray-300">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Formulário
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Data
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Submetido por
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Ações
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {submissions.map((submission) => (
            <tr key={submission.id} className="hover:bg-gray-50 transition-colors duration-150">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10">
                    <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <span className="text-blue-600 font-medium text-sm">
                        {(submission.form?.title ?? `F${submission.formId}`).charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {submission.form?.title ?? `Formulário ${submission.formId}`}
                    </div>
                    {submission.form?.description && (
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {submission.form.description}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    submission.status === 'approved' ? 'bg-green-100 text-green-800' :
                    submission.status === 'rejected' ? 'bg-red-100 text-red-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {submission.status === 'approved' ? 'Aprovado' :
                     submission.status === 'rejected' ? 'Rejeitado' : 'Pendente'}
                  </span>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                <div>
                  <div>{formatDate(submission.createdAt)}</div>
                  <div className="text-gray-500">{formatTime(submission.createdAt)}</div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                {submission.submitter?.name ?? '—'}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <div className="flex justify-end space-x-2">
                  {onViewDetails && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDetails(submission)}
                    >
                      Ver
                    </Button>
                  )}
                  {submission.status === 'pending' && onResubmit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onResubmit(submission)}
                    >
                      Reenviar
                    </Button>
                  )}
                  {onDownload && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDownload(submission)}
                    >
                      PDF
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// Empty state
const EmptyState: React.FC<{
  isSearching?: boolean
  hasFilters?: boolean
  onClearFilters?: () => void
}> = ({ isSearching = false, hasFilters = false, onClearFilters }) => (
  <div className="text-center py-12">
    <div className="text-6xl mb-4">📋</div>
    <h3 className="text-xl font-medium text-gray-900 mb-2">
      {isSearching ? 'Nenhuma submissão encontrada' : 'Nenhuma submissão'}
    </h3>
    <p className="text-gray-500 mb-6 max-w-md mx-auto">
      {isSearching || hasFilters
        ? 'Tente ajustar os filtros ou termos de busca para encontrar suas submissões.'
        : 'Você ainda não fez nenhuma submissão. Comece preenchendo um formulário!'
      }
    </p>
    <div className="flex justify-center space-x-3">
      {(isSearching || hasFilters) && onClearFilters && (
        <Button variant="outline" onClick={onClearFilters}>
          Limpar Filtros
        </Button>
      )}
      <Button onClick={() => window.location.href = '/'}>
        Ver Formulários
      </Button>
    </div>
  </div>
)

export const SubmissionList: React.FC<SubmissionListProps> = ({
  submissions,
  isLoading = false,
  isLoadingMore = false,
  hasMore = false,
  onLoadMore,
  onViewDetails,
  onResubmit,
  onDownload,
  variant = 'auto',
  className = ''
}) => {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards')

  // Determinar o modo de visualização
  const displayMode = variant === 'auto' 
    ? (window.innerWidth >= 768 ? 'table' : 'cards')
    : variant

  // Loading principal
  if (isLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {[...Array(3)].map((_, index) => (
          <SubmissionSkeleton key={index} />
        ))}
      </div>
    )
  }

  // Empty state
  if (submissions.length === 0) {
    return (
      <div className={className}>
        <EmptyState />
      </div>
    )
  }

  return (
    <div className={className}>
      {/* Toggle de visualização (apenas para variant auto) */}
      {variant === 'auto' && (
        <div className="flex justify-end mb-4">
          <div className="flex rounded-lg border border-gray-200 p-1">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === 'cards'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Tabela
            </button>
          </div>
        </div>
      )}

      {/* Lista de submissões */}
      <AnimatedWrapper type="fadeIn">
        {displayMode === 'table' ? (
          <SubmissionTable
            submissions={submissions}
            onViewDetails={onViewDetails}
            onResubmit={onResubmit}
            onDownload={onDownload}
          />
        ) : (
          <SubmissionCardList
            submissions={submissions}
            onViewDetails={onViewDetails}
            onResubmit={onResubmit}
            onDownload={onDownload}
            variant="default"
          />
        )}
      </AnimatedWrapper>

      {/* Loading mais itens */}
      {isLoadingMore && (
        <div className="mt-4 space-y-4">
          {[...Array(2)].map((_, index) => (
            <SubmissionSkeleton key={index} />
          ))}
        </div>
      )}

      {/* Botão carregar mais */}
      {hasMore && !isLoadingMore && onLoadMore && (
        <div className="flex justify-center mt-6">
          <Button
            onClick={onLoadMore}
            variant="outline"
            className="px-8"
          >
            Carregar Mais
          </Button>
        </div>
      )}
    </div>
  )
}

export default SubmissionList
