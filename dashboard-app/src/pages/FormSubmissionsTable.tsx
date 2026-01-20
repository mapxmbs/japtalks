import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { PageTransition, TableSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'
import { exportData } from '../utils/exportUtils'
import { 
  ArrowLeft, 
  Edit2, 
  Save, 
  X, 
  CheckCircle, 
  XCircle, 
  Clock,
  Download,
  Filter,
  Search
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Form {
  id: string
  title: string
  description?: string
  requiresApproval?: boolean
}

export const FormSubmissionsTable: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [form, setForm] = useState<Form | null>(null)
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [filteredSubmissions, setFilteredSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState<string | null>(null)
  const [editData, setEditData] = useState<Record<string, any>>({})
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all')
  const [showExportMenu, setShowExportMenu] = useState(false)

  useEffect(() => {
    if (isAuthenticated && hasPermission('view_responses')) {
      loadFormAndSubmissions()
    } else if (!isAuthenticated) {
      navigate('/login')
    } else if (!hasPermission('view_responses')) {
      navigate('/')
    }
  }, [isAuthenticated, hasPermission, navigate, formId])

  useEffect(() => {
    // Filtrar submissões
    let filtered = submissions

    // Filtro por status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(sub => sub.status === statusFilter)
    }

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter(sub => {
        const searchLower = searchTerm.toLowerCase()
        return (
          sub.submitter?.name?.toLowerCase().includes(searchLower) ||
          sub.submitter?.email?.toLowerCase().includes(searchLower) ||
          sub.id.toLowerCase().includes(searchLower) ||
          Object.values(sub.submissionData).some(value => 
            String(value).toLowerCase().includes(searchLower)
          )
        )
      })
    }

    setFilteredSubmissions(filtered)
  }, [submissions, statusFilter, searchTerm])

  const loadFormAndSubmissions = async () => {
    if (!formId) return

    try {
      setIsLoading(true)
      
      // Buscar informações do formulário e suas submissões
      const [formsData, submissionsData] = await Promise.all([
        dashboardApi.getForms(),
        dashboardApi.getFormResponses(formId)
      ])
      
      const formData = formsData.find(f => f.id === formId)
      if (!formData) {
        showError({ message: 'Formulário não encontrado' })
        navigate('/responses')
        return
      }

      setForm(formData)
      setSubmissions(submissionsData)
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = (submission: FormSubmission) => {
    setIsEditing(submission.id)
    setEditData({ ...submission.submissionData })
  }

  const handleSaveEdit = async () => {
    if (!isEditing) return
    
    try {
      await dashboardApi.updateSubmission(isEditing, editData)
      await loadFormAndSubmissions()
      setIsEditing(null)
      setEditData({})
    } catch (error) {
      showError(error as any)
    }
  }

  const handleCancelEdit = () => {
    setIsEditing(null)
    setEditData({})
  }

  const handleFieldChange = (field: string, value: any) => {
    setEditData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleApprove = async (submissionId: string) => {
    try {
      await dashboardApi.approveSubmission(submissionId, true)
      await loadFormAndSubmissions()
    } catch (error) {
      showError(error as any)
    }
  }

  const handleReject = async (submissionId: string) => {
    try {
      await dashboardApi.approveSubmission(submissionId, false)
      await loadFormAndSubmissions()
    } catch (error) {
      showError(error as any)
    }
  }

  const handleExport = (format: 'excel' | 'csv' | 'pdf' | 'json' = 'excel') => {
    if (filteredSubmissions.length === 0) {
      toast.error('Não há dados para exportar')
      return
    }

    try {
      // Preparar colunas para exportação
      const fieldKeys = getFieldKeys()
      const columns = [
        {
          id: 'id',
          label: 'ID',
          key: 'id',
          visible: true
        },
        {
          id: 'submitter',
          label: 'Enviado por',
          key: 'submitter.name',
          visible: true
        },
        {
          id: 'submitterEmail',
          label: 'E-mail',
          key: 'submitter.email',
          visible: true
        },
        {
          id: 'status',
          label: 'Status',
          key: 'status',
          type: 'status',
          visible: true
        },
        {
          id: 'submittedAt',
          label: 'Data de Envio',
          key: 'submittedAt',
          type: 'date',
          visible: true
        },
        {
          id: 'approvedAt',
          label: 'Data de Aprovação',
          key: 'approvedAt',
          type: 'date',
          visible: true
        },
        // Adicionar campos dinâmicos do formulário
        ...fieldKeys.map(key => ({
          id: key,
          label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
          key: `submissionData.${key}`,
          visible: true
        }))
      ]

      // Preparar dados para exportação
      const exportDataArray = filteredSubmissions.map(sub => ({
        id: sub.id,
        submitter: sub.submitter,
        status: sub.status,
        submittedAt: sub.submittedAt,
        approvedAt: sub.approvedAt,
        submissionData: sub.submissionData
      }))

      const filename = `submissoes_${form?.title?.replace(/[^a-z0-9]/gi, '_') || 'formulario'}`
      const title = `Submissões - ${form?.title || 'Formulário'}`

      // Exportar no formato selecionado
      exportData(
        exportDataArray,
        columns,
        format,
        filename,
        title
      )

      setShowExportMenu(false)
      toast.success(`Exportação para ${format.toUpperCase()} iniciada com sucesso!`)
    } catch (error) {
      console.error('Erro ao exportar:', error)
      toast.error('Erro ao exportar dados. Tente novamente.')
    }
  }

  const formatDate = (dateString: string | undefined | null) => {
    if (!dateString) return '-'
    
    try {
      const date = new Date(dateString)
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn('Data inválida recebida:', dateString)
        return '-'
      }
      
      return {
        date: date.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        }),
        time: date.toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit'
        })
      }
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return { date: '-', time: '-' }
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { 
        label: 'Pendente', 
        icon: Clock,
        className: 'bg-yellow-100 text-yellow-800 border-yellow-200'
      },
      approved: { 
        label: 'Aprovado', 
        icon: CheckCircle,
        className: 'bg-green-100 text-green-800 border-green-200'
      },
      rejected: { 
        label: 'Rejeitado', 
        icon: XCircle,
        className: 'bg-red-100 text-red-800 border-red-200'
      }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || { 
      label: status, 
      icon: Clock,
      className: 'bg-gray-100 text-gray-800 border-gray-200'
    }
    
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.className}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </span>
    )
  }

  const getFieldKeys = () => {
    if (filteredSubmissions.length === 0) return []
    return Object.keys(filteredSubmissions[0].submissionData)
  }

  if (isLoading) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <TableSkeleton rows={5} cols={4} />
        </div>
      </PageTransition>
    )
  }

  if (!form) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Formulário não encontrado</h2>
            <button
              onClick={() => navigate('/responses')}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar para Formulários
            </button>
          </div>
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-gray-50">
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex flex-col">
            <main className="flex-1 p-6">
              <div className="max-w-7xl mx-auto">
              {/* Header com Breadcrumb */}
              <div className="mb-8">
                <button
                  onClick={() => navigate('/responses')}
                  className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900 mb-4"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  Voltar para Formulários
                </button>
                
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900">
                      {form.title}
                    </h1>
                    {form.description && (
                      <p className="mt-2 text-gray-600">
                        {form.description}
                      </p>
                    )}
                  </div>
                  <div className="relative">
                    <button
                      onClick={() => setShowExportMenu(!showExportMenu)}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Exportar
                    </button>
                    
                    {showExportMenu && (
                      <>
                        <div 
                          className="fixed inset-0 z-10" 
                          onClick={() => setShowExportMenu(false)}
                        />
                        <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                          <div className="py-1" role="menu">
                            <button
                              onClick={() => handleExport('excel')}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              role="menuitem"
                            >
                              📊 Excel (.xlsx)
                            </button>
                            <button
                              onClick={() => handleExport('csv')}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              role="menuitem"
                            >
                              📄 CSV (.csv)
                            </button>
                            <button
                              onClick={() => handleExport('pdf')}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              role="menuitem"
                            >
                              📑 PDF (.pdf)
                            </button>
                            <button
                              onClick={() => handleExport('json')}
                              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                              role="menuitem"
                            >
                              📋 JSON (.json)
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Estatísticas Rápidas */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <div className="text-sm font-medium text-gray-600 mb-1">Total</div>
                  <div className="text-3xl font-bold text-gray-900">{submissions.length}</div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-yellow-200 p-6">
                  <div className="text-sm font-medium text-yellow-600 mb-1">Pendentes</div>
                  <div className="text-3xl font-bold text-yellow-600">
                    {submissions.filter(s => s.status === 'pending').length}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-green-200 p-6">
                  <div className="text-sm font-medium text-green-600 mb-1">Aprovadas</div>
                  <div className="text-3xl font-bold text-green-600">
                    {submissions.filter(s => s.status === 'approved').length}
                  </div>
                </div>
                <div className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
                  <div className="text-sm font-medium text-red-600 mb-1">Rejeitadas</div>
                  <div className="text-3xl font-bold text-red-600">
                    {submissions.filter(s => s.status === 'rejected').length}
                  </div>
                </div>
              </div>

              {/* Filtros e Busca */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex flex-col md:flex-row gap-4">
                  {/* Busca */}
                  <div className="flex-1">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        placeholder="Buscar nas submissões..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      />
                    </div>
                  </div>

                  {/* Filtro de Status */}
                  <div className="md:w-48">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as any)}
                      className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                    >
                      <option value="all">Todos os Status</option>
                      <option value="pending">Pendentes</option>
                      <option value="approved">Aprovadas</option>
                      <option value="rejected">Rejeitadas</option>
                    </select>
                  </div>
                </div>

                {/* Contador */}
                <div className="mt-4 text-sm text-gray-600">
                  Exibindo {filteredSubmissions.length} de {submissions.length} submissão(ões)
                </div>
              </div>

              {/* Tabela de Submissões */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                {filteredSubmissions.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                      <Clock className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      Nenhuma submissão encontrada
                    </h3>
                    <p className="text-gray-600">
                      {searchTerm || statusFilter !== 'all'
                        ? 'Tente ajustar sua busca ou filtros.'
                        : 'Este formulário ainda não possui submissões.'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            ID
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Enviado por
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Data
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {filteredSubmissions.map((submission) => (
                          <tr key={submission.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-mono text-gray-900">
                                {submission.id.slice(0, 8)}...
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div>
                                  <div className="text-sm font-medium text-gray-900">
                                    {submission.submitter?.name || 'N/A'}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {submission.submitter?.email || 'N/A'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {(() => {
                                const formatted = formatDate(submission.submittedAt)
                                return (
                                  <>
                                    <div className="text-sm text-gray-900">
                                      {typeof formatted === 'string' ? formatted : formatted.date}
                                    </div>
                                    {typeof formatted !== 'string' && formatted.time !== '-' && (
                                      <div className="text-sm text-gray-500">
                                        {formatted.time}
                                      </div>
                                    )}
                                  </>
                                )
                              })()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {getStatusBadge(submission.status)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex items-center space-x-2">
                                {isEditing === submission.id ? (
                                  <>
                                    <button
                                      onClick={handleSaveEdit}
                                      className="inline-flex items-center px-3 py-1.5 border border-transparent rounded text-xs font-medium text-white bg-green-600 hover:bg-green-700"
                                    >
                                      <Save className="w-3 h-3 mr-1" />
                                      Salvar
                                    </button>
                                    <button
                                      onClick={handleCancelEdit}
                                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                      <X className="w-3 h-3 mr-1" />
                                      Cancelar
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => handleEdit(submission)}
                                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                      <Edit2 className="w-3 h-3 mr-1" />
                                      Editar
                                    </button>
                                    
                                    {form.requiresApproval && submission.status === 'pending' && (
                                      <>
                                        <button
                                          onClick={() => handleApprove(submission.id)}
                                          className="inline-flex items-center px-3 py-1.5 border border-transparent rounded text-xs font-medium text-white bg-green-600 hover:bg-green-700"
                                        >
                                          <CheckCircle className="w-3 h-3 mr-1" />
                                          Aprovar
                                        </button>
                                        <button
                                          onClick={() => handleReject(submission.id)}
                                          className="inline-flex items-center px-3 py-1.5 border border-transparent rounded text-xs font-medium text-white bg-red-600 hover:bg-red-700"
                                        >
                                          <XCircle className="w-3 h-3 mr-1" />
                                          Rejeitar
                                        </button>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Painel de Edição */}
                {isEditing && (
                  <div className="border-t border-gray-200 bg-gray-50 p-6">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">
                      Editar Resposta
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {getFieldKeys().map((field) => (
                        <div key={field}>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {field}
                          </label>
                          <input
                            type="text"
                            value={editData[field] || ''}
                            onChange={(e) => handleFieldChange(field, e.target.value)}
                            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              </div>
            </main>
          </div>
        </div>
      </div>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
    </PageTransition>
  )
}




