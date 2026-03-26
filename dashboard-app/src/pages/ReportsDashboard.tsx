import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { Charts } from '../components/reports/Charts'
import { DataTable } from '../components/reports/DataTable'
import { ExportButton } from '../components/reports/ExportButton'
import { ErrorToast, useErrorToast, redirectTo } from '@japhub/shared'
import { PageTransition, ChartSkeleton, TableSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { reportsApi, ReportFilters } from '../services/reportsApi'

export const ReportsDashboard: React.FC = () => {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [filters, setFilters] = useState<ReportFilters>({
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    },
    sector: ''
  })

  // Estado local para dados de relatórios
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<any>(null)

  // Carregar dados de relatórios quando autenticado e com permissão
  useEffect(() => {
    if (isAuthLoading) return

    if (isAuthenticated && hasPermission('view_reports')) {
      const loadReports = async () => {
        try {
          setIsLoading(true)
          const submissionsData = await reportsApi.getSubmissions(filters)
          setSubmissions(submissionsData)
        } catch (err) {
          setError(err)
          showError(err as any)
        } finally {
          setIsLoading(false)
        }
      }

      loadReports()
    } else if (!isAuthenticated) {
      redirectTo.login()
    } else if (!hasPermission('view_reports')) {
      window.location.href = '/'
    }
  }, [isAuthenticated, isAuthLoading, hasPermission, filters, showError])

  const handleExport = async (format: 'excel' | 'pdf' | 'csv') => {
    try {
      await reportsApi.exportData(filters, format)
    } catch (error) {
      showError(error as any)
    }
  }

  return (
    <PageTransition>
      <DashboardLayout
        user={null}
        header={
          <PageHeader
            variant="screen"
            title="Relatórios e Análises"
            description="Visualize dados e métricas do sistema"
          />
        }
      >
        <div className="space-y-8">
          <div className="flex justify-end">
            <ExportButton onExport={handleExport} />
          </div>

          <div>
            {isLoading ? (
              <ChartSkeleton />
            ) : (
              <Charts submissions={submissions || []} />
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            {isLoading ? (
              <TableSkeleton rows={5} cols={4} />
            ) : (
              <>
                <div className="px-6 py-4 border-b border-zinc-200">
                  <h3 className="text-base font-medium text-zinc-900">
                    Dados Detalhados
                  </h3>
                </div>
                <DataTable
                  submissions={submissions || []}
                  filters={filters}
                  onFiltersChange={setFilters}
                />
              </>
            )}
          </div>
        </div>
      </DashboardLayout>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  )
}
