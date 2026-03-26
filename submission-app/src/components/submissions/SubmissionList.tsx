/**
 * Lista principal de submissões
 * Layout responsivo (cards mobile, tabela desktop)
 * Paginação infinita ou numérica
 * Estados de loading com skeleton
 * Empty state com ilustração
 */

import React, { useState } from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { FormSubmission } from '../../types/form'
import { SubmissionCardList } from './SubmissionCard'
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

// Skeleton para loading — alinhado ao card compacto
const SubmissionSkeleton: React.FC = () => (
  <div className="flex rounded-xl border border-gray-200 bg-white p-3 animate-pulse">
    <div className="w-1 bg-gray-200 rounded-full flex-shrink-0 mr-3" />
    <div className="w-10 h-10 rounded-lg bg-gray-200 flex-shrink-0 mr-3" />
    <div className="flex-1 min-w-0">
      <div className="h-3.5 bg-gray-200 rounded w-2/3 mb-2" />
      <div className="flex gap-2">
        <div className="h-3 bg-gray-200 rounded w-16" />
        <div className="h-3 bg-gray-200 rounded w-12" />
        <div className="h-3 bg-gray-200 rounded w-20" />
      </div>
    </div>
    <div className="h-8 bg-gray-200 rounded w-20 flex-shrink-0 ml-2" />
  </div>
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
            <th className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'px-6 py-3 text-left text-gray-500')}>
              Formulário
            </th>
            <th className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'px-6 py-3 text-left text-gray-500')}>
              Status
            </th>
            <th className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'px-6 py-3 text-left text-gray-500')}>
              Data
            </th>
            <th className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'px-6 py-3 text-left text-gray-500')}>
              Submetido por
            </th>
            <th className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'px-6 py-3 text-right text-gray-500')}>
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
                      <span className={clsx(DesignTokens.typography.label, '!text-blue-600')}>
                        {(submission.form?.title ?? `F${submission.formId}`).charAt(0).toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className={clsx(DesignTokens.typography.label, 'text-japhub-text')}>
                      {submission.form?.title ?? `Formulário ${submission.formId}`}
                    </div>
                    {submission.form?.description && (
                      <div className={clsx(DesignTokens.typography.bodySmall, 'max-w-xs truncate text-gray-500')}>
                        {submission.form.description}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  <span
                    className={clsx(
                      DesignTokens.typography.label,
                      'inline-flex items-center rounded-full px-2.5 py-0.5',
                      submission.status === 'approved'
                        ? 'bg-green-100 text-green-800'
                        : submission.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800',
                    )}
                  >
                    {submission.status === 'approved' ? 'Aprovado' :
                     submission.status === 'rejected' ? 'Rejeitado' : 'Pendente'}
                  </span>
                </div>
              </td>
              <td className={clsx('px-6 py-4 whitespace-nowrap text-japhub-text', DesignTokens.typography.bodySmall)}>
                <div>
                  <div>{formatDate(submission.createdAt)}</div>
                  <div className="text-gray-500">{formatTime(submission.createdAt)}</div>
                </div>
              </td>
              <td className={clsx('px-6 py-4 whitespace-nowrap text-japhub-text', DesignTokens.typography.bodySmall)}>
                {submission.submitter?.name ?? '—'}
              </td>
              <td className={clsx('px-6 py-4 whitespace-nowrap text-right', DesignTokens.typography.label)}>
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
    <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-2 text-japhub-text')}>
      {isSearching ? 'Nenhuma submissão encontrada' : 'Nenhuma submissão'}
    </h3>
    <p className={clsx(DesignTokens.typography.bodySmall, 'mx-auto mb-6 max-w-md text-gray-500')}>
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
                  : 'text-gray-600 hover:text-japhub-text'
              }`}
            >
              Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-japhub-text'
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
