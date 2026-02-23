import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { SubmissionCard } from '../components/approval/SubmissionCard'
import { SubmissionFilters } from '../components/approval/SubmissionFilters'
import { ErrorToast, useErrorToast, ApiError, ErrorType } from '@japhub/shared'
import { PageTransition, ListSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { approvalApi } from '../services/approvalApi'
import { mapUserToApproverId } from '../utils/approverMapping'

export const ApprovalDashboard: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [filters, setFilters] = useState({
    status: 'pending',
    sector: '',
    dateRange: {
      start: '',
      end: ''
    }
  })

  // Estado local para submissões
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<any>(null)

  // Carregar submissões quando autenticado e com permissão
  useEffect(() => {
    if (isAuthenticated && hasPermission('approve_submissions')) {
      const loadSubmissions = async () => {
        try {
          setIsLoading(true)
          const submissionsData = await approvalApi.getPendingSubmissions(filters)
          setSubmissions(submissionsData)
        } catch (err) {
          setError(err)
          showError(err as any)
        } finally {
          setIsLoading(false)
        }
      }
      
      loadSubmissions()
    } else if (!isAuthenticated) {
      window.location.href = '/login'
    } else if (!hasPermission('approve_submissions')) {
      window.location.href = '/'
    }
  }, [isAuthenticated, hasPermission, filters, showError])

  const handleApproval = async (submissionId: string, approved: boolean, comments?: string) => {
    try {
      // Mapear usuário logado para ID de aprovador mockado
      const approverId = mapUserToApproverId(user)
      
      console.log('🔍 [ApprovalDashboard] Tentando aprovar:', {
        submissionId,
        userEmail: user?.email,
        userRole: user?.role,
        approverId,
        action: approved ? 'approve' : 'reject'
      });
      
      await approvalApi.approveSubmission(submissionId, approved, comments)
      
      // Recarregar dados após aprovação
      window.location.reload()
    } catch (error: any) {
      console.error('❌ Erro ao aprovar:', error);
      // Mostrar erro específico se for problema de permissão
      if (error.message?.includes('permissão')) {
        const approverId = mapUserToApproverId(user);
        showError(new ApiError({
          message: `Você não tem permissão. Seu ID de aprovador: ${approverId}`,
          userMessage: `Você não tem permissão. Seu ID de aprovador: ${approverId}`,
          type: ErrorType.FORBIDDEN,
          timestamp: new Date().toISOString()
        }))
      } else {
        showError(error as any)
      }
    }
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
        <Sidebar user={user} />
        
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                  Aprovação de Submissões
                </h1>
                <p className="mt-2 text-gray-600">
                  Revise e aprove as submissões pendentes.
                </p>
              </div>

              {/* Filters */}
              <div className="mb-6">
                <SubmissionFilters 
                  filters={filters}
                  onFiltersChange={setFilters}
                />
              </div>

              {/* Submissions List */}
              <div className="space-y-4">
                {isLoading ? (
                  <ListSkeleton items={5} />
                ) : submissions && submissions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">
                      <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="empty-state-title">
                      Nenhuma submissão pendente
                    </h3>
                    <p className="empty-state-description">
                      Não há submissões aguardando aprovação no momento.
                    </p>
                  </div>
                ) : (
                  submissions?.map((submission) => (
                    <SubmissionCard
                      key={submission.id}
                      submission={submission}
                      onApproval={handleApproval}
                    />
                  ))
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
      
      {/* Error Toast */}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </div>
    </PageTransition>
  )
}
