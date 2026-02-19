import React, { useState, useEffect, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { InboxItem } from '../components/inbox/InboxItem'
import { ApprovalModal, ApprovalModalMode } from '../components/inbox/ApprovalModal'
import { DropdownButton } from '../components/ui/Dropdown'
import { LoadingSpinner, ErrorToast, useErrorToast } from '@japhub/shared'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'
import { requiresApproval } from '../utils/approvalHelpers'
import { mapSubmissionDataToLabels } from '../utils/fieldMapping'
import { toast } from 'react-hot-toast'
import { 
  Inbox, 
  Search, 
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Menu,
  Home,
  FileText,
  ChevronDown,
  Star,
  MailOpen,
  User
} from 'lucide-react'

type FilterStatus = 'pending' | 'all' | 'approved' | 'rejected' | 'starred'
type SortBy = 'recent' | 'oldest' | 'submitter'

interface Form {
  id: string
  title: string
  description?: string
}

export const InboxPage: React.FC = () => {
  const navigate = useNavigate()
  const { formId } = useParams<{ formId?: string }>()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [forms, setForms] = useState<Form[]>([])
  const [selectedForm, setSelectedForm] = useState<Form | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchInput, setSearchInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all')
  const [filterFormId, setFilterFormId] = useState<string>(formId || 'all')
  const [sortBy, setSortBy] = useState<SortBy>('recent')
  const [selectedSubmission, setSelectedSubmission] = useState<FormSubmission | null>(null)

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [starredIds, setStarredIds] = useState<Set<string>>(new Set())

  // Modal de aprovação/rejeição
  const [approvalModal, setApprovalModal] = useState<{
    mode: ApprovalModalMode
    submissionId?: string
    submissionName?: string
  } | null>(null)
  const [isApproving, setIsApproving] = useState(false)

  // Ref para debounce do salvamento de estrelas
  const saveSelectionTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Helper function para formatar datas com segurança
  const formatDate = (dateString: string | undefined | null, options?: Intl.DateTimeFormatOptions) => {
    if (!dateString) return '-'
    
    try {
      const date = new Date(dateString)
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn('Data inválida recebida:', dateString)
        return '-'
      }
      
      return date.toLocaleDateString('pt-BR', options || {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return '-'
    }
  }

  useEffect(() => {
    if (isAuthenticated && hasPermission('approve_submissions')) {
      loadData()
    } else if (!isAuthenticated) {
      navigate('/login')
    } else if (!hasPermission('approve_submissions')) {
      navigate('/')
    }
  }, [isAuthenticated, hasPermission, navigate])

  useEffect(() => {
    if (formId) {
      setFilterFormId(formId)
    }
  }, [formId])

  // Debounce da busca — só recalcula 300ms após o usuário parar de digitar
  useEffect(() => {
    const timeout = setTimeout(() => setSearchTerm(searchInput), 300)
    return () => clearTimeout(timeout)
  }, [searchInput])

  // Carrega estrelas salvas ao montar
  useEffect(() => {
    dashboardApi.getSelection()
      .then(({ starredIds: saved }) => {
        if (saved?.length) setStarredIds(new Set(saved))
      })
      .catch(() => {})
  }, [])

  const filterSubmissions = (raw: FormSubmission[]) =>
    raw.filter(s =>
      s.isTableInsert !== true &&
      s.status !== 'draft' &&
      !((!s.submissionData || Object.keys(s.submissionData).length === 0) && (!s.submittedBy || s.submittedBy === ''))
    )

  const loadData = async (keepSelectedId?: string) => {
    try {
      setIsLoading(true)
      
      const formsData = await dashboardApi.getForms()
      setForms(formsData)

      let allSubmissions: FormSubmission[] = []

      if (formId) {
        const form = formsData.find(f => f.id === formId)
        setSelectedForm(form || null)
        
        if (form) {
          const submissionsData = await dashboardApi.getFormResponses(formId, user?.id)
          allSubmissions = filterSubmissions(submissionsData)
          setSubmissions(allSubmissions)
        }
      } else {
        // Requisição única — sem N+1 queries por formulário
        const allSubsData = await dashboardApi.getAllSubmissions(user?.id)
        allSubmissions = filterSubmissions(allSubsData)
        setSubmissions(allSubmissions)
      }

      // Se deve manter uma submissão selecionada, encontrá-la e atualizar
      if (keepSelectedId) {
        const updatedSubmission = allSubmissions.find(s => s.id === keepSelectedId)
        if (updatedSubmission) {
          setSelectedSubmission(updatedSubmission)
        }
      }
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  const handleApprove = async (id: string, comments?: string) => {
    try {
      await dashboardApi.approveSubmission(id, true, comments || undefined)
      toast.success('Submissão aprovada com sucesso!', { duration: 3000, position: 'top-right' })
      await new Promise(resolve => setTimeout(resolve, 300))
      await loadData(id)
    } catch (error: any) {
      if (error.message?.includes('permissão')) {
        const submission = submissions.find(s => s.id === id)
        showError({
          message: `Sem permissão para aprovar. Aprovadores: ${submission?.form?.approvalWorkflow?.approvers?.join(', ') || 'não configurado'}`,
          type: 'error'
        })
      } else {
        showError(error as any)
      }
    }
  }

  const handleReject = async (id: string, comments?: string) => {
    try {
      await dashboardApi.approveSubmission(id, false, comments || undefined)
      toast.success('Submissão rejeitada', { duration: 3000, position: 'top-right' })
      await new Promise(resolve => setTimeout(resolve, 300))
      await loadData(id)
    } catch (error: any) {
      if (error.message?.includes('permissão')) {
        showError({ message: 'Você não tem permissão para rejeitar esta submissão', type: 'error' })
      } else {
        showError(error as any)
      }
    }
  }

  const handleViewSubmission = async (submission: FormSubmission) => {
    setSelectedSubmission(submission)
    setShowViewer(true)
    
    // Marcar como lida no backend
    if (submission.isNew && user?.id) {
      try {
        await dashboardApi.markSubmissionAsRead(submission.id, user.id)
        
        // Atualizar localmente
        setSubmissions(prev => 
          prev.map(s => s.id === submission.id ? { ...s, isNew: false } : s)
        )
      } catch (error) {
        console.error('Erro ao marcar como lida:', error)
      }
    }
  }

  const handleMarkAllRead = async () => {
    const unreadCount = submissions.filter(s => s.isNew).length
    if (unreadCount === 0) return
    try {
      await dashboardApi.markAllAsRead(user?.id || '')
      setSubmissions(prev => prev.map(s => ({ ...s, isNew: false })))
      toast.success(`${unreadCount} submissão(ões) marcada(s) como lida(s)`, { duration: 2000 })
    } catch (error) {
      showError(error as any)
    }
  }

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }

  const handleSelectAll = () => {
    if (selectedIds.size === filteredAndSortedSubmissions.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredAndSortedSubmissions.map(s => s.id)))
    }
  }

  const handleToggleStar = (id: string) => {
    setStarredIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) newSet.delete(id)
      else newSet.add(id)

      // Persiste no backend com debounce de 1s
      if (saveSelectionTimeoutRef.current) clearTimeout(saveSelectionTimeoutRef.current)
      saveSelectionTimeoutRef.current = setTimeout(() => {
        dashboardApi.saveSelection([], Array.from(newSet)).catch(() => {})
      }, 1000)

      return newSet
    })
  }

  const executeBulkAction = async (approve: boolean, comment?: string) => {
    const submissionsToProcess = submissions.filter(
      sub => selectedIds.has(sub.id) && requiresApproval(sub.form)
    )

    if (submissionsToProcess.length === 0) {
      showError({ message: 'Nenhuma das submissões selecionadas requer aprovação', type: 'warning' })
      return
    }

    const results = await Promise.allSettled(
      submissionsToProcess.map(sub =>
        dashboardApi.approveSubmission(sub.id, approve, comment || undefined)
      )
    )

    const success = results.filter(r => r.status === 'fulfilled').length
    const fail = results.filter(r => r.status === 'rejected').length

    if (fail === 0) {
      toast.success(`${success} submissão(ões) ${approve ? 'aprovada(s)' : 'rejeitada(s)'}!`, { duration: 3000 })
    } else if (success === 0) {
      toast.error(`Falha ao ${approve ? 'aprovar' : 'rejeitar'} submissões`, { duration: 3000 })
    } else {
      toast.success(`${success} ${approve ? 'aprovada(s)' : 'rejeitada(s)'}, ${fail} falha(s)`, { duration: 3000 })
    }

    setSelectedIds(new Set())
    await new Promise(resolve => setTimeout(resolve, 300))
    await loadData()
  }

  // Abre modal para ações individuais ou em massa
  const handleOpenApproval = (mode: ApprovalModalMode, submissionId?: string) => {
    const sub = submissionId ? submissions.find(s => s.id === submissionId) : undefined
    setApprovalModal({
      mode,
      submissionId,
      submissionName: sub?.submitter?.name || sub?.submitter?.email,
    })
  }

  // Chamado pelo modal ao confirmar
  const handleModalConfirm = async (comment: string) => {
    if (!approvalModal) return
    setIsApproving(true)
    try {
      const { mode, submissionId } = approvalModal
      if (mode === 'approve' && submissionId) {
        await handleApprove(submissionId, comment)
      } else if (mode === 'reject' && submissionId) {
        await handleReject(submissionId, comment)
      } else if (mode === 'bulk-approve') {
        await executeBulkAction(true, comment)
      } else if (mode === 'bulk-reject') {
        await executeBulkAction(false, comment)
      }
      setApprovalModal(null)
    } finally {
      setIsApproving(false)
    }
  }

  // Filtros e ordenação
  const filteredAndSortedSubmissions = useMemo(() => {
    let filtered = submissions

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter(sub =>
        sub.submitter?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.submitter?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.form?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sub.id.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filtro por status
    if (filterStatus === 'starred') {
      filtered = filtered.filter(sub => starredIds.has(sub.id))
    } else if (filterStatus === 'pending') {
      filtered = filtered.filter(sub =>
        sub.status === 'pending' && requiresApproval(sub.form)
      )
    } else if (filterStatus !== 'all') {
      filtered = filtered.filter(sub => sub.status === filterStatus)
    }

    // Filtro por formulário
    if (filterFormId !== 'all') {
      filtered = filtered.filter(sub => sub.formId === filterFormId)
    }

    // Ordenação
    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.submittedAt || a.createdAt).getTime() - new Date(b.submittedAt || b.createdAt).getTime()
        case 'submitter':
          return (a.submitter?.name || '').localeCompare(b.submitter?.name || '')
        case 'recent':
        default:
          return new Date(b.submittedAt || b.createdAt).getTime() - new Date(a.submittedAt || a.createdAt).getTime()
      }
    })

    return sorted
  }, [submissions, searchTerm, filterStatus, filterFormId, sortBy, starredIds])

  // Estatísticas
  const stats = useMemo(() => {
    // Verificar se há formulários que requerem aprovação
    const hasApprovalWorkflow = submissions.some(s => 
      requiresApproval(s.form)
    )
    
    // Apenas contar como "pending" se requer aprovação
    const pending = submissions.filter(s => 
      s.status === 'pending' && 
      requiresApproval(s.form)
    ).length
    
    // Contar aprovadas/rejeitadas apenas de formulários com aprovação
    const approved = submissions.filter(s => 
      s.status === 'approved' && 
      requiresApproval(s.form)
    ).length
    
    const rejected = submissions.filter(s => 
      s.status === 'rejected' && 
      requiresApproval(s.form)
    ).length
    
    const starred = submissions.filter(s => starredIds.has(s.id)).length

    return { 
      total: submissions.length, 
      pending, 
      approved, 
      rejected,
      starred,
      hasApprovalWorkflow 
    }
  }, [submissions, starredIds])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      {/* Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between shadow-sm" style={{ borderColor: '#827F7F20' }}>
        <div className="flex items-center gap-2 lg:gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={() => navigate('/')}
            className="lg:hidden p-2 transition-colors"
            style={{ color: '#827F7F' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#000000'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            title="Menu Principal"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 transition-colors"
              style={{ color: '#827F7F' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#2563EB'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            >
              <Home className="w-5 h-5" />
              <span className="font-medium">Dashboard</span>
            </button>
            
            <div className="h-6 w-px" style={{ backgroundColor: '#827F7F50' }}></div>
            
            <button
              onClick={() => navigate('/forms')}
              className="flex items-center gap-2 transition-colors"
              style={{ color: '#827F7F' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#2563EB'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            >
              <FileText className="w-5 h-5" />
              <span className="font-medium">Formulários</span>
            </button>
          </div>

          {/* Mobile Navigation */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1 transition-colors text-sm"
              style={{ color: '#827F7F' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#2563EB'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
            
            <div className="h-4 w-px" style={{ backgroundColor: '#827F7F50' }}></div>
            
            <button
              onClick={() => navigate('/forms')}
              className="flex items-center gap-1 transition-colors text-sm"
              style={{ color: '#827F7F' }}
              onMouseEnter={(e) => e.currentTarget.style.color = '#2563EB'}
              onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            >
              <FileText className="w-4 h-4" />
              <span>Forms</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg" style={{ color: '#2563EB', backgroundColor: '#EFF6FF' }}>
            <Inbox className="w-4 h-4" />
            <span className="hidden sm:inline font-medium">Inbox</span>
          </div>
          
          <button
            onClick={loadData}
            className="p-2 transition-colors"
            style={{ color: '#827F7F' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#2563EB'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#827F7F'}
            title="Atualizar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex flex-col lg:flex-row h-[calc(100vh-4rem)]">
        {/* Left Sidebar - Submissions List */}
        <div className="w-full lg:w-80 xl:w-96 bg-white border-r flex flex-col flex-shrink-0 h-1/2 lg:h-full shadow-sm" style={{ borderColor: '#827F7F20' }}>
          {/* Header */}
          <div className="p-3 lg:p-4 border-b flex-shrink-0" style={{ borderColor: '#827F7F30' }}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shadow-md" style={{ backgroundColor: '#3E3F40' }}>
                  <Inbox className="w-4 h-4 text-white" />
                </div>
                <h1 className="text-lg font-semibold" style={{ color: '#000000' }}>
                  {formId && selectedForm ? selectedForm.title : 'Caixa de Envios'}
                </h1>
              </div>
              {submissions.some(s => s.isNew) && (
                <button
                  onClick={handleMarkAllRead}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors"
                  style={{ color: '#2563EB', backgroundColor: '#EFF6FF' }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#DBEAFE')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#EFF6FF')}
                  title="Marcar todas como lidas"
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Marcar lidas</span>
                </button>
              )}
            </div>

            {/* Tabs */}
            <div className="flex space-x-1 mb-3 lg:mb-4 overflow-x-auto">
                <button
                  onClick={() => setFilterStatus('all')}
                  className="px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2"
                  style={{
                    backgroundColor: filterStatus === 'all' ? '#3E3F40' : 'transparent',
                    color: filterStatus === 'all' ? '#FFFFFF' : '#827F7F',
                  }}
                  onMouseEnter={(e) => {
                    if (filterStatus !== 'all') {
                      e.currentTarget.style.backgroundColor = '#F0EFEE'
                      e.currentTarget.style.color = '#000000'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (filterStatus !== 'all') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                      e.currentTarget.style.color = '#827F7F'
                    }
                  }}
                >
                Caixa de Envios
                <span 
                  className="px-2 py-0.5 text-xs rounded-full font-semibold"
                  style={{
                    backgroundColor: filterStatus === 'all' ? '#000000' : '#F0EFEE',
                    color: filterStatus === 'all' ? '#FFFFFF' : '#827F7F',
                  }}
                >
                  {stats.total}
                </span>
              </button>
              
              {/* Aba Favoritas — sempre visível se houver pelo menos 1 estrela */}
              {stats.starred > 0 && (
                <button
                  onClick={() => setFilterStatus('starred')}
                  className="px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2"
                  style={{
                    backgroundColor: filterStatus === 'starred' ? '#3E3F40' : 'transparent',
                    color: filterStatus === 'starred' ? '#FFFFFF' : '#827F7F',
                  }}
                  onMouseEnter={(e) => {
                    if (filterStatus !== 'starred') {
                      e.currentTarget.style.backgroundColor = '#F0EFEE'
                      e.currentTarget.style.color = '#000000'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (filterStatus !== 'starred') {
                      e.currentTarget.style.backgroundColor = 'transparent'
                      e.currentTarget.style.color = '#827F7F'
                    }
                  }}
                >
                  <Star className="w-3.5 h-3.5" style={{ fill: filterStatus === 'starred' ? '#F59E0B' : 'none', color: filterStatus === 'starred' ? '#F59E0B' : 'inherit' }} />
                  Favoritas
                  <span
                    className="px-2 py-0.5 text-xs rounded-full font-semibold"
                    style={{
                      backgroundColor: filterStatus === 'starred' ? '#F59E0B' : '#F0EFEE',
                      color: filterStatus === 'starred' ? '#FFFFFF' : '#827F7F',
                    }}
                  >
                    {stats.starred}
                  </span>
                </button>
              )}

              {/* Só mostrar tabs de aprovação se houver formulários com aprovação */}
              {stats.hasApprovalWorkflow && (
                <>
                  <button 
                    onClick={() => setFilterStatus('pending')}
                    className="px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2"
                    style={{
                      backgroundColor: filterStatus === 'pending' ? '#3E3F40' : 'transparent',
                      color: filterStatus === 'pending' ? '#FFFFFF' : '#827F7F',
                    }}
                    onMouseEnter={(e) => {
                      if (filterStatus !== 'pending') {
                        e.currentTarget.style.backgroundColor = '#F0EFEE'
                        e.currentTarget.style.color = '#000000'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (filterStatus !== 'pending') {
                        e.currentTarget.style.backgroundColor = 'transparent'
                        e.currentTarget.style.color = '#827F7F'
                      }
                    }}
                  >
                    Aguardando
                    <span 
                      className="px-2 py-0.5 text-xs rounded-full font-semibold"
                      style={{
                        backgroundColor: filterStatus === 'pending' ? '#F59E0B' : '#F0EFEE',
                        color: filterStatus === 'pending' ? '#FFFFFF' : '#827F7F',
                      }}
                    >
                      {stats.pending}
                    </span>
                  </button>
                  <button 
                    onClick={() => setFilterStatus('approved')}
                    className="px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200 flex items-center gap-2"
                    style={{
                      backgroundColor: filterStatus === 'approved' ? '#3E3F40' : 'transparent',
                      color: filterStatus === 'approved' ? '#FFFFFF' : '#827F7F',
                    }}
                    onMouseEnter={(e) => {
                      if (filterStatus !== 'approved') {
                        e.currentTarget.style.backgroundColor = '#F0EFEE'
                        e.currentTarget.style.color = '#000000'
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (filterStatus !== 'approved') {
                        e.currentTarget.style.backgroundColor = 'transparent'
                        e.currentTarget.style.color = '#827F7F'
                      }
                    }}
                  >
                    Aprovadas
                    <span 
                      className="px-2 py-0.5 text-xs rounded-full font-semibold"
                      style={{
                        backgroundColor: filterStatus === 'approved' ? '#059669' : '#F0EFEE',
                        color: filterStatus === 'approved' ? '#FFFFFF' : '#827F7F',
                      }}
                    >
                      {stats.approved}
                    </span>
                  </button>
                </>
              )}
            </div>

            {/* Search */}
            <div className="relative mb-3 lg:mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: '#827F7F' }} />
              <input
                type="text"
                placeholder="Pesquisar submissões..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                style={{
                  borderColor: '#827F7F30',
                  backgroundColor: '#F0EFEE',
                  color: '#000000',
                }}
                onFocus={(e) => e.currentTarget.style.backgroundColor = '#FFFFFF'}
                onBlur={(e) => e.currentTarget.style.backgroundColor = '#F0EFEE'}
              />
            </div>

            {/* Counter and Sort */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="text-sm" style={{ color: '#827F7F' }}>
                  {filteredAndSortedSubmissions.length} de {submissions.length} envios
                </div>
                {(() => {
                  const unreadCount = submissions.filter(s => (s as any).isNew === true).length
                  return unreadCount > 0 ? (
                    <span 
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: '#2563EB' }}
                    >
                      {unreadCount} nova{unreadCount > 1 ? 's' : ''}
                    </span>
                  ) : null
                })()}
              </div>
              
              {/* Sort Dropdown */}
              <DropdownButton
                value={sortBy}
                onChange={(value) => setSortBy(value as SortBy)}
                options={[
                  { value: 'recent', label: 'Mais recentes' },
                  { value: 'oldest', label: 'Mais antigos' },
                  { value: 'submitter', label: 'Por nome' }
                ]}
                buttonContent={
                  <>
                    {sortBy === 'recent' && 'Mais recentes'}
                    {sortBy === 'oldest' && 'Mais antigos'}
                    {sortBy === 'submitter' && 'Por nome'}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </>
                }
                buttonClassName="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border rounded-lg hover:bg-gray-50 transition-colors"
                align="right"
                minWidth={192}
              />
            </div>

            {/* Select All / Bulk Actions */}
            {selectedIds.size > 0 && (
              <div className="mt-3 p-3 bg-blue-50 border rounded-lg flex items-center justify-between animate-slide-up" style={{ borderColor: '#2563EB50' }}>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleSelectAll}
                    className="font-medium text-sm hover:underline"
                    style={{ color: '#2563EB' }}
                  >
                    {selectedIds.size === filteredAndSortedSubmissions.length ? 'Desmarcar todos' : 'Selecionar todos'}
                  </button>
                  <span className="text-sm" style={{ color: '#2563EB' }}>
                    {selectedIds.size} selecionado{selectedIds.size > 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenApproval('bulk-approve')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg transition-colors"
                    style={{ backgroundColor: '#059669' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#047857'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#059669'}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Aprovar
                  </button>
                  <button
                    onClick={() => handleOpenApproval('bulk-reject')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white rounded-lg transition-colors"
                    style={{ backgroundColor: '#DC2626' }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#B91C1C'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#DC2626'}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Rejeitar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Submissions List */}
          <div className="flex-1 overflow-y-auto p-2">
            {filteredAndSortedSubmissions.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox className="w-12 h-12 mx-auto mb-4" style={{ color: '#827F7F60' }} />
                <p className="text-sm" style={{ color: '#827F7F' }}>Nenhuma submissão encontrada</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredAndSortedSubmissions.map((submission) => (
                  <div
                    key={submission.id}
                    onClick={() => handleViewSubmission(submission)}
                    className="cursor-pointer"
                  >
                    <InboxItem
                      submission={submission}
                      isSelected={selectedIds.has(submission.id)}
                      onSelect={handleToggleSelect}
                      onToggleStar={handleToggleStar}
                      isStarred={starredIds.has(submission.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Content - Submission Details */}
        <div className="flex-1 flex flex-col min-w-0 h-1/2 lg:h-full" style={{ backgroundColor: '#F0EFEE' }}>
          {selectedSubmission ? (
            <>
              {/* Approval Status Banner - apenas se requer aprovação */}
              {selectedSubmission.status === 'pending' && 
               requiresApproval(selectedSubmission.form) && (
                <div className="p-4 lg:p-6 bg-warning-50 border-b flex-shrink-0" style={{ borderColor: '#F59E0B30' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: '#F59E0B' }}>
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold" style={{ color: '#000000' }}>
                        Aguardando aprovação
                      </p>
                      <p className="text-sm" style={{ color: '#827F7F' }}>
                        Revisor: {user?.email || 'administrador'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {selectedSubmission.status === 'approved' && (
                <div className="p-4 lg:p-6 bg-success-50 border-b flex-shrink-0" style={{ borderColor: '#05966930' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: '#059669' }}>
                      <CheckCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold" style={{ color: '#000000' }}>
                        Submissão aprovada
                      </p>
                      {selectedSubmission.reviewedAt && (
                        <p className="text-sm" style={{ color: '#827F7F' }}>
                          {formatDate(selectedSubmission.reviewedAt, {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selectedSubmission.status === 'rejected' && (
                <div className="p-4 lg:p-6 bg-danger-50 border-b flex-shrink-0" style={{ borderColor: '#DC262630' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: '#DC2626' }}>
                      <XCircle className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-semibold" style={{ color: '#000000' }}>
                        Submissão rejeitada
                      </p>
                      {selectedSubmission.reviewedAt && (
                        <p className="text-sm" style={{ color: '#827F7F' }}>
                          {formatDate(selectedSubmission.reviewedAt, {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons - Conditional based on approval workflow */}
              {selectedSubmission.status === 'pending' && (() => {
                const needsApproval = requiresApproval(selectedSubmission.form);
                
                if (needsApproval) {
                  return (
                    <div className="p-4 lg:p-6 bg-blue-50 border-b flex-shrink-0" style={{ borderColor: '#2563EB30' }}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center shadow-md" style={{ backgroundColor: '#3E3F40' }}>
                            <CheckCircle className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold text-sm" style={{ color: '#000000' }}>
                              Esta submissão requer aprovação
                            </p>
                            <p className="text-xs" style={{ color: '#827F7F' }}>
                              Revise os dados e tome uma ação
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleOpenApproval('approve', selectedSubmission.id)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-lg shadow-md hover:shadow-lg transition-all"
                            style={{ backgroundColor: '#059669' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#047857'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#059669'}
                          >
                            <CheckCircle className="w-4 h-4" />
                            Aprovar
                          </button>
                          <button
                            onClick={() => handleOpenApproval('reject', selectedSubmission.id)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-lg shadow-md hover:shadow-lg transition-all"
                            style={{ backgroundColor: '#DC2626' }}
                            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#B91C1C'}
                            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#DC2626'}
                          >
                            <XCircle className="w-4 h-4" />
                            Rejeitar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div className="p-4 bg-blue-50 border-b flex-shrink-0" style={{ borderColor: '#2563EB30' }}>
                      <div className="flex items-center gap-2 text-sm" style={{ color: '#2563EB' }}>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Este formulário não requer aprovação manual</span>
                      </div>
                    </div>
                  );
                }
              })()}

              {/* Submission Details */}
              <div className="flex-1 p-4 lg:p-6 overflow-y-auto bg-white">
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: '#000000' }}>
                      {selectedSubmission.submitter?.name || 'Sem nome'}
                    </h3>
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {(() => {
                        if (!selectedSubmission.submissionData) return 'Sem dados disponíveis';
                        
                        // Try to find a description or summary field first
                        const descriptionField = Object.entries(selectedSubmission.submissionData).find(([key, value]) => 
                          key.toLowerCase().includes('descricao') || 
                          key.toLowerCase().includes('description') ||
                          key.toLowerCase().includes('observacao') ||
                          key.toLowerCase().includes('motivo') ||
                          key.toLowerCase().includes('necessidade') ||
                          key.toLowerCase().includes('pedido') ||
                          key.toLowerCase().includes('solicitacao')
                        );
                        
                        if (descriptionField) {
                          return descriptionField[1]?.toString();
                        }
                        
                        // Fallback to first non-empty field
                        const firstField = Object.values(selectedSubmission.submissionData).find(value => 
                          value && value.toString().trim() !== ''
                        );
                        
                        return firstField ? firstField.toString() : 'Sem descrição disponível';
                      })()}
                    </p>
                  </div>

                  {/* Form Data - Dynamic from Backend */}
                  <div className="space-y-4">
                    {/* Always show submission date */}
                    <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Data de Envio
                            </label>
                            <p className="text-sm text-gray-900 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                        {formatDate(selectedSubmission.submittedAt || selectedSubmission.createdAt, {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>

                    {/* Always show submitter */}
                    <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Solicitante
                            </label>
                            <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs shadow-md ${
                                (() => {
                                  const name = selectedSubmission.submitter?.name || 'Sem nome'
                                  const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-green-500', 'bg-yellow-500', 'bg-indigo-500', 'bg-red-500', 'bg-teal-500']
                                  return colors[name.charCodeAt(0) % colors.length]
                                })()
                              }`}>
                                {(() => {
                                  const name = selectedSubmission.submitter?.name || 'Sem nome'
                                  const parts = name.trim().split(' ')
                                  if (parts.length >= 2) {
                                    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                                  }
                                  return name.substring(0, 2).toUpperCase()
                                })()}
                              </div>
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {selectedSubmission.submitter?.name || 'Não informado'}
                                </p>
                                {selectedSubmission.submitter?.email && (
                                  <p className="text-xs text-gray-600">
                                    {selectedSubmission.submitter.email}
                                  </p>
                                )}
                              </div>
                            </div>
                    </div>

                    {/* Dynamic fields from submissionData */}
                    {selectedSubmission.submissionData && mapSubmissionDataToLabels(selectedSubmission.submissionData, selectedSubmission.form).map(({ fieldId, label, value }) => {
                      // Skip empty values
                      if (!value || value === '') return null;
                      
                      // Check if it's a status/priority field for special styling
                      const isStatusField = label.toLowerCase().includes('status') || 
                                          label.toLowerCase().includes('prioridade') || 
                                          label.toLowerCase().includes('impacto') ||
                                          label.toLowerCase().includes('unidade') ||
                                          label.toLowerCase().includes('categoria');
                      
                      // Verificar se parece ser uma data
                      const mightBeDate = (
                        label.toLowerCase().includes('data') || 
                        label.toLowerCase().includes('date')
                      ) && !label.toLowerCase().includes('envio');
                      
                      // Validar se é data válida
                      const isValidDate = (val: any): boolean => {
                        try {
                          const date = new Date(val);
                          // Verificar se é data válida E se o valor parece uma data ISO
                          return !isNaN(date.getTime()) && 
                                 (val.toString().match(/^\d{4}-\d{2}-\d{2}/) !== null ||
                                  val.toString().match(/^\d{2}\/\d{2}\/\d{4}/) !== null);
                        } catch {
                          return false;
                        }
                      };
                      
                      const isDateField = mightBeDate && isValidDate(value);
                      
                        return (
                          <div key={fieldId}>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              {label}
                            </label>
                          {isStatusField ? (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 border border-blue-300 shadow-sm">
                              {value.toString()}
                            </span>
                          ) : isDateField ? (
                            <p className="text-sm text-gray-900 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                              {new Date(value.toString()).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          ) : (
                            <p className="text-sm text-gray-900 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200 whitespace-pre-wrap">
                              {value.toString()}
                            </p>
                          )}
                        </div>
                      );
                    })}

                    {/* Bloco de revisão — mostra revisor, data e comentário quando disponíveis */}
                    {(selectedSubmission.reviewedAt || selectedSubmission.approver || selectedSubmission.comments || selectedSubmission.reviewNotes) && (
                      <div className="border-t border-gray-100 pt-4 mt-2 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Revisão
                        </p>

                        {/* Revisor */}
                        {selectedSubmission.approver ? (
                          <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                            {(() => {
                              const name = selectedSubmission.approver!.name || 'Revisor'
                              const colors = ['bg-blue-500', 'bg-purple-500', 'bg-pink-500', 'bg-green-500', 'bg-yellow-500', 'bg-indigo-500', 'bg-red-500', 'bg-teal-500']
                              const initials = (() => {
                                const parts = name.trim().split(' ')
                                return parts.length >= 2
                                  ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                                  : name.substring(0, 2).toUpperCase()
                              })()
                              return (
                                <>
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs shadow-sm flex-shrink-0 ${colors[name.charCodeAt(0) % colors.length]}`}>
                                    {initials}
                                  </div>
                                  <div>
                                    <p className="text-sm font-medium text-gray-900">{name}</p>
                                    {selectedSubmission.approver!.email && (
                                      <p className="text-xs text-gray-500">{selectedSubmission.approver!.email}</p>
                                    )}
                                  </div>
                                </>
                              )
                            })()}
                          </div>
                        ) : selectedSubmission.reviewedBy && (
                          <div className="flex items-center gap-3 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                            <div className="w-8 h-8 rounded-full bg-gray-400 flex items-center justify-center flex-shrink-0">
                              <User className="w-4 h-4 text-white" />
                            </div>
                            <p className="text-sm text-gray-700">{selectedSubmission.reviewedBy}</p>
                          </div>
                        )}

                        {/* Data da revisão */}
                        {selectedSubmission.reviewedAt && (
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              {selectedSubmission.status === 'approved' ? 'Aprovado em' : 'Rejeitado em'}
                            </label>
                            <p className="text-sm text-gray-900 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-2.5 rounded-lg border border-gray-200">
                              {formatDate(selectedSubmission.reviewedAt, {
                                day: 'numeric',
                                month: 'long',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        )}

                        {/* Comentários do revisor */}
                        {(selectedSubmission.comments || selectedSubmission.reviewNotes) && (
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              Observação do revisor
                            </label>
                            <p className="text-sm text-gray-900 bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3 rounded-lg border border-gray-200 whitespace-pre-wrap leading-relaxed">
                              {selectedSubmission.comments || selectedSubmission.reviewNotes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-white">
              <div className="text-center p-8">
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg" style={{ backgroundColor: '#F0EFEE' }}>
                  <Inbox className="w-10 h-10" style={{ color: '#827F7F' }} />
                </div>
                <h3 className="text-xl font-semibold mb-3" style={{ color: '#000000' }}>
                  Selecione uma submissão
                </h3>
                <p className="max-w-sm mx-auto leading-relaxed" style={{ color: '#827F7F' }}>
                  Escolha uma submissão da lista ao lado para visualizar os detalhes completos
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
      <ErrorToast error={errorToast} onDismiss={dismissError} />

      {/* Modal de aprovação/rejeição */}
      <ApprovalModal
        isOpen={!!approvalModal}
        mode={approvalModal?.mode ?? 'approve'}
        submissionName={approvalModal?.submissionName}
        count={
          approvalModal?.mode === 'bulk-approve' || approvalModal?.mode === 'bulk-reject'
            ? selectedIds.size
            : undefined
        }
        onConfirm={handleModalConfirm}
        onClose={() => !isApproving && setApprovalModal(null)}
        isLoading={isApproving}
      />
    </div>
  )
}