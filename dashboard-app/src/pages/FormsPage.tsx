import React, { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { FormCard } from '../components/forms/FormCard'
import { FormCardSkeletonGrid } from '../components/forms/FormCardSkeleton'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { dashboardApi } from '../services/dashboardApi'
import { StatsCard } from '../components/ui/StatsCard'
import { SearchBar } from '../components/ui/SearchBar'
import { FilterTabs } from '../components/ui/FilterTabs'
import { EmptyState } from '../components/ui/EmptyState'
import { 
  Clock,
  CheckCircle,
  FileText,
  TrendingUp
} from 'lucide-react'

interface Form {
  id: string
  title: string
  description?: string
  requiresApproval?: boolean
  createdAt?: string
  updatedAt?: string
  _count?: {
    submissions: number
  }
  stats?: {
    total: number
    pending: number
    approved: number
    rejected: number
    unread: number
    todaySubmissions?: number
  }
}

type SortBy = 'recent' | 'name' | 'submissions' | 'pending'
type FilterStatus = 'all' | 'approval' | 'no-approval'

export const FormsPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [forms, setForms] = useState<Form[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    if (isAuthenticated && hasPermission('view_responses')) {
      loadForms()
    } else if (!isAuthenticated) {
      navigate('/login')
    } else if (!hasPermission('view_responses')) {
      navigate('/')
    }
  }, [isAuthenticated, hasPermission, navigate])

  // Atualizar quando a página volta ao foco (usuário voltou do inbox)
  useEffect(() => {
    const handleFocus = () => {
      if (isAuthenticated && hasPermission('view_responses')) {
        loadForms()
      }
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [isAuthenticated, hasPermission])

  const loadForms = async () => {
    try {
      setIsLoading(true)
      const formsData = await dashboardApi.getForms()
      
      // OTIMIZAÇÃO: Carregar estatísticas de forma mais eficiente
      // TODO: Backend deveria retornar stats junto com os forms
      // Por enquanto, carregamos apenas um resumo
      const formsWithStats = await Promise.all(
        formsData.map(async (form) => {
          try {
            // Busca apenas o count, não todos os dados
            const submissions = await dashboardApi.getFormResponses(form.id, user?.id)
            
            // Calcula estatísticas
            const today = new Date().toDateString()
            const stats = {
              total: submissions.length,
              pending: submissions.filter(s => s.status === 'pending').length,
              approved: submissions.filter(s => s.status === 'approved').length,
              rejected: submissions.filter(s => s.status === 'rejected').length,
              unread: submissions.filter(s => (s as any).isNew === true).length,
              todaySubmissions: submissions.filter(s => {
                try {
                  if (!s.submittedAt) return false
                  const submittedDate = new Date(s.submittedAt)
                  if (isNaN(submittedDate.getTime())) return false
                  return submittedDate.toDateString() === today
                } catch {
                  return false
                }
              }).length
            }
            
            return { ...form, stats }
          } catch (error) {
            // Se falhar, retorna form sem stats
            console.error('Erro ao carregar stats do form:', form.id, error)
            return {
              ...form,
              stats: {
                total: form._count?.submissions || 0,
                pending: 0,
                approved: 0,
                rejected: 0,
                unread: 0,
                todaySubmissions: 0
              }
            }
          }
        })
      )
      
      setForms(formsWithStats)
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  // Filtros e ordenação
  const filteredAndSortedForms = useMemo(() => {
    let filtered = forms

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter(form =>
        form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        form.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filtro por status de aprovação
    if (filterStatus !== 'all') {
      filtered = filtered.filter(form =>
        filterStatus === 'approval' ? form.requiresApproval : !form.requiresApproval
      )
    }

    // Ordenação
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.title.localeCompare(b.title)
        case 'submissions':
          return (b.stats?.total || 0) - (a.stats?.total || 0)
        case 'pending':
          return (b.stats?.pending || 0) - (a.stats?.pending || 0)
        case 'recent':
        default:
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      }
    })

    return sorted
  }, [forms, searchTerm, filterStatus, sortBy])

  // Estatísticas gerais
  const overallStats = useMemo(() => {
    return {
      totalForms: forms.length,
      totalSubmissions: forms.reduce((sum, f) => sum + (f.stats?.total || 0), 0),
      totalPending: forms.reduce((sum, f) => sum + (f.stats?.pending || 0), 0),
      formsWithApproval: forms.filter(f => f.requiresApproval).length
    }
  }, [forms])

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      <div className="flex">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <div className="mb-6">
                  <h1 className="text-2xl font-bold mb-1" style={{ color: '#000000' }}>
                    Meus Formulários
                  </h1>
                  <p className="text-sm" style={{ color: '#827F7F' }}>
                    Gerencie todos os seus formulários e submissões
                  </p>
                </div>

                {/* Estatísticas Rápidas - Usando StatsCard */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatsCard
                    icon={FileText}
                    label="Formulários"
                    value={isLoading ? '...' : overallStats.totalForms}
                    variant="neutral"
                  />
                  
                  <StatsCard
                    icon={TrendingUp}
                    label="Submissões"
                    value={isLoading ? '...' : overallStats.totalSubmissions}
                    variant="success"
                  />
                  
                  <StatsCard
                    icon={Clock}
                    label="Pendentes"
                    value={isLoading ? '...' : overallStats.totalPending}
                    variant="neutral"
                  />
                  
                  <StatsCard
                    icon={CheckCircle}
                    label="Com Aprovação"
                    value={isLoading ? '...' : overallStats.formsWithApproval}
                    variant="success"
                  />
                </div>
              </div>

              {/* Search Bar - Usando SearchBar Component */}
              <div className="mb-6">
                <SearchBar
                  value={searchTerm}
                  onChange={setSearchTerm}
                  placeholder="Buscar formulários por título ou descrição..."
                />
              </div>

              {/* Filter Tabs - Usando FilterTabs Component */}
              <div className="mb-6">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                  <FilterTabs
                    tabs={[
                      { 
                        id: 'all', 
                        label: 'Todos', 
                        count: forms.length,
                        variant: 'neutral'
                      },
                      { 
                        id: 'approval', 
                        label: 'Com Aprovação', 
                        count: overallStats.formsWithApproval,
                        variant: 'success'
                      },
                      { 
                        id: 'no-approval', 
                        label: 'Sem Aprovação', 
                        count: forms.length - overallStats.formsWithApproval,
                        variant: 'neutral'
                      }
                    ]}
                    activeTab={filterStatus}
                    onChange={(id) => setFilterStatus(id as FilterStatus)}
                  />

                  {/* Ordenação */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortBy)}
                    className="px-3 py-2 text-sm border focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg bg-white transition-all"
                    style={{ 
                      borderColor: '#827F7F50',
                      color: '#000000'
                    }}
                  >
                    <option value="recent">Mais Recentes</option>
                    <option value="name">Nome (A-Z)</option>
                    <option value="submissions">Mais Submissões</option>
                    <option value="pending">Mais Pendentes</option>
                  </select>
                </div>

                {/* Contador */}
                {!isLoading && (
                  <div className="mt-4 text-sm" style={{ color: '#827F7F' }}>
                    Exibindo <span className="font-semibold" style={{ color: '#000000' }}>{filteredAndSortedForms.length}</span> de{' '}
                    <span className="font-semibold" style={{ color: '#000000' }}>{forms.length}</span> formulário(s)
                  </div>
                )}
              </div>

              {/* Lista de Formulários */}
              {isLoading ? (
                <div className="space-y-4">
                  <FormCardSkeletonGrid count={6} />
                </div>
              ) : filteredAndSortedForms.length === 0 ? (
                // Empty State - Usando EmptyState Component
                <EmptyState
                  icon={FileText}
                  title="Nenhum formulário encontrado"
                  description={
                    searchTerm || filterStatus !== 'all'
                      ? 'Tente ajustar sua busca ou filtros para encontrar o que procura.'
                      : 'Nenhum formulário disponível no momento.'
                  }
                />
              ) : (
                <div className="space-y-4">
                  {filteredAndSortedForms.map((form) => (
                    <FormCard key={form.id} form={form} />
                  ))}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </div>
  )
}

