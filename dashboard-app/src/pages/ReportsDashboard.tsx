import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { Charts } from '../components/reports/Charts'
import { DataTable } from '../components/reports/DataTable'
import { ExportButton } from '../components/reports/ExportButton'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { PageTransition, ChartSkeleton, TableSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { reportsApi } from '../services/reportsApi'

export const ReportsDashboard: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [filters, setFilters] = useState<{
    dateRange: { start: string; end: string };
    status?: 'pending' | 'approved' | 'rejected';
    sector: string;
  }>({
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    },
    status: undefined,
    sector: ''
  })

  // Estado local para dados de relatórios
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<any>(null)

  // Carregar dados de relatórios quando autenticado e com permissão
  useEffect(() => {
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
      window.location.href = '/login'
    } else if (!hasPermission('view_reports')) {
      window.location.href = '/'
    }
  }, [isAuthenticated, hasPermission, filters, showError])

  const handleExport = async (format: 'excel' | 'pdf' | 'csv') => {
    try {
      await reportsApi.exportData(filters, format)
    } catch (error) {
      showError(error as any)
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
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                      Relatórios e Análises
                    </h1>
                    <p className="mt-2 text-gray-600">
                      Visualize dados e métricas do sistema.
                    </p>
                  </div>
                  <ExportButton onExport={handleExport} />
                </div>
              </div>

              {/* Charts */}
              <div className="mb-8">
                {isLoading ? (
                  <ChartSkeleton />
                ) : (
                  <Charts submissions={submissions || []} />
                )}
              </div>

              {/* Data Table */}
              <div className="card">
                {isLoading ? (
                  <TableSkeleton rows={5} cols={4} />
                ) : (
                  <>
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">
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
          </main>
        </div>
      </div>
      
      {/* Error Toast */}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </div>
    </PageTransition>
  )
}
