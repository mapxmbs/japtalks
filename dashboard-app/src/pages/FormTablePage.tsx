import React, { useState, useEffect, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
// import { Sidebar } from '../components/dashboard/Sidebar' // Removido da página de tabela
import { AdvancedDataTable, ErrorToast, useErrorToast, HistoryModal, apiUrl } from '@japhub/shared'
import { PageTransition, TableSkeleton } from '../components/ui'
import { Modal } from '../components/ui/Modal'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'
import { formService } from '../services/formService'
import toast from 'react-hot-toast'
import { 
  ArrowLeft, 
  Inbox,
  BarChart3,
  Home,
  Clock
} from 'lucide-react'

interface Form {
  id: string
  title: string
  description?: string
  requiresApproval?: boolean
  formSchema?: {
    fields: FormField[]
    settings?: any
  }
}

interface FormField {
  id: string
  type: 'text' | 'email' | 'number' | 'select' | 'textarea' | 'checkbox' | 'date'
  label: string
  required: boolean
  options?: string[]
}

interface Column {
  id: string
  label: string
  key: string
  type?: 'text' | 'date' | 'status' | 'number' | 'select' | 'image'
  width?: number
  pinned?: boolean
  visible?: boolean
  sortable?: boolean
  editable?: boolean
  options?: string[]
}

export const FormTablePage: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [form, setForm] = useState<Form | null>(null)
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedSubmissions, setSelectedSubmissions] = useState<string[]>([])
  const [viewingSubmission, setViewingSubmission] = useState<FormSubmission | null>(null)
  const [columns, setColumns] = useState<Column[]>([])
  const [customColumnsFromBackend, setCustomColumnsFromBackend] = useState<Column[]>([])
  const [showHistoryModal, setShowHistoryModal] = useState(false)

  useEffect(() => {
    if (isAuthenticated && hasPermission('view_responses')) {
      loadFormAndSubmissions()
    } else if (!isAuthenticated) {
      navigate('/login')
    } else if (!hasPermission('view_responses')) {
      navigate('/')
    }
  }, [isAuthenticated, hasPermission, navigate, formId])

  // Mapear tipo do campo do formulário para tipo da coluna
  const mapFieldTypeToColumnType = (fieldType: string): 'text' | 'date' | 'status' | 'number' | 'select' | 'image' | 'email' | 'textarea' | 'phone' | 'cpf' | 'cnpj' | 'cep' | 'url' | 'checkbox' | 'radio' | 'file' | 'signature' | 'table' | 'rating' => {
    switch (fieldType) {
      case 'number':
        return 'number'
      case 'date':
        return 'date'
      case 'select':
        return 'select'
      case 'email':
        return 'email' // ✨ CORRIGIDO: Mapear email para email
      case 'textarea':
        return 'textarea' // ✨ CORRIGIDO: Mapear textarea para textarea
      case 'phone':
        return 'phone' // ✨ NOVO: Mapear phone para phone
      case 'cpf':
        return 'cpf' // ✨ NOVO: Mapear cpf para cpf
      case 'cnpj':
        return 'cnpj' // ✨ NOVO: Mapear cnpj para cnpj
      case 'cep':
        return 'cep' // ✨ NOVO: Mapear cep para cep
      case 'url':
        return 'url' // ✨ NOVO: Mapear url para url
      case 'checkbox':
        return 'checkbox' // ✨ CORRIGIDO: Mapear checkbox para checkbox
      case 'radio':
        return 'radio' // ✨ NOVO: Mapear radio para radio
      case 'file':
        return 'file' // ✨ NOVO: Mapear file para file
      case 'signature':
        return 'signature' // ✨ NOVO: Mapear signature para signature
      case 'table':
        return 'table' // ✨ NOVO: Mapear table para table
      case 'rating':
        return 'rating' // ✨ NOVO: Mapear rating para rating
      default:
        return 'text'
    }
  }

  // Inicializar colunas baseadas no schema do formulário
  useEffect(() => {
    console.log('🔄 [FormTablePage] useEffect executado:', {
      hasForm: !!form,
      hasFormSchema: !!form?.formSchema?.fields,
      formSchemaFields: form?.formSchema?.fields?.length || 0,
      submissionsLength: submissions.length,
      customColumnsLength: customColumnsFromBackend.length
    })
    
    if (form?.formSchema?.fields) {
      console.log('✅ [FormTablePage] Entrando na lógica de colunas dinâmicas')
      console.log('🔍 [FormTablePage] Criando colunas dinâmicas...')
      const dynamicColumns: Column[] = [
        {
          id: 'id',
          label: 'ID',
          key: 'id',
          type: 'text',
          width: 100,
          pinned: true,
          visible: false,
          sortable: true,
          editable: false
        },
        {
          id: 'submitter_name',
          label: 'Solicitante',
          key: 'submitter.name',
          type: 'text',
          width: 180,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false
        },
        {
          id: 'submitted_at',
          label: 'Data de Submissão',
          key: 'submittedAt',
          type: 'date',
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false
        }
      ]

      // Adicionar coluna de status SOMENTE se o formulário requer aprovação
      const requiresApproval = form ? ((form as any).approvalWorkflow?.requiresApproval || form.requiresApproval) : false
      
      if (requiresApproval) {
        dynamicColumns.push({
          id: 'status',
          label: 'Status de Aprovação',
          key: 'status',
          type: 'status', // ✅ CORRIGIDO: Mudado de 'select' para 'status' para aplicar cores padrão (verde/vermelho/amarelo) e labels em português
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: true,
          options: ['pending', 'approved', 'rejected']
        })
      }

      // Adicionar colunas dinâmicas baseadas no schema do formulário
      console.log('🔍 [FormTablePage] Processando campos do schema:', form.formSchema.fields.length)
      form.formSchema.fields.forEach((field, index) => {
        console.log(`🔍 [FormTablePage] Processando campo ${index + 1}/${form.formSchema.fields.length}:`, field.label)
        const columnType = mapFieldTypeToColumnType(field.type)
        console.log(`🔍 [FormTablePage] Tipo mapeado para ${field.label}:`, columnType)
        
        dynamicColumns.push({
          id: field.id,
          label: field.label,
          key: field.id, // Usar o ID do campo como key
          type: columnType,
          width: 200,
          pinned: false,
          visible: true,
          sortable: true,
          editable: true,
          options: field.options // Para campos select
        })
        console.log(`✅ [FormTablePage] Campo ${field.label} adicionado às colunas`)
      })

      console.log('✅ [FormTablePage] Colunas dinâmicas criadas:', dynamicColumns.length)
      
      // Adicionar colunas customizadas do backend
      console.log('🔍 [FormTablePage] Combinando colunas:', {
        dynamicColumns: dynamicColumns.length,
        customColumns: customColumnsFromBackend.length,
        customColumnsData: customColumnsFromBackend
      })
      const allColumns = [...dynamicColumns, ...customColumnsFromBackend]
      console.log('✅ [FormTablePage] Total de colunas:', allColumns.length)
      setColumns(allColumns)
    } else if (submissions.length > 0) {
      // Fallback: usar primeira submissão se não houver schema
      const firstSubmission = submissions[0]
      const dynamicColumns: Column[] = [
        {
          id: 'id',
          label: 'ID',
          key: 'id',
          type: 'text',
          width: 100,
          pinned: true,
          visible: false,
          sortable: true,
          editable: false
        },
        {
          id: 'submitter_name',
          label: 'Solicitante',
          key: 'submitter.name',
          type: 'text',
          width: 180,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false
        },
        {
          id: 'submitted_at',
          label: 'Data de Submissão',
          key: 'submittedAt',
          type: 'date',
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: false
        }
      ]

      // Adicionar coluna de status SOMENTE se o formulário requer aprovação
      const requiresApproval = form ? ((form as any).approvalWorkflow?.requiresApproval || form.requiresApproval) : false
      
      if (requiresApproval) {
        dynamicColumns.push({
          id: 'status',
          label: 'Status de Aprovação',
          key: 'status',
          type: 'status', // ✅ CORRIGIDO: Mudado de 'select' para 'status' para aplicar cores padrão (verde/vermelho/amarelo) e labels em português
          width: 160,
          pinned: false,
          visible: true,
          sortable: true,
          editable: true,
          options: ['pending', 'approved', 'rejected']
        })
      }

      // Adicionar colunas dinâmicas baseadas nos dados de submissão (fallback)
      Object.keys(firstSubmission.submissionData || {}).forEach((key, index) => {
        dynamicColumns.push({
          id: key,
          label: key,
          key: key,
          type: 'text',
          width: 200,
          pinned: false,
          visible: true,
          sortable: true,
          editable: true
        })
      })

      console.log('✅ [FormTablePage] Colunas dinâmicas criadas:', dynamicColumns.length)
      
      // Adicionar colunas customizadas do backend
      console.log('🔍 [FormTablePage] Combinando colunas:', {
        dynamicColumns: dynamicColumns.length,
        customColumns: customColumnsFromBackend.length,
        customColumnsData: customColumnsFromBackend
      })
      const allColumns = [...dynamicColumns, ...customColumnsFromBackend]
      console.log('✅ [FormTablePage] Total de colunas:', allColumns.length)
      setColumns(allColumns)
    } else {
      console.log('⚠️ [FormTablePage] Sem schema do formulário, mas temos colunas customizadas:', customColumnsFromBackend.length)
      
      // Mesmo sem schema, mostrar colunas customizadas
      if (customColumnsFromBackend.length > 0) {
        console.log('🔍 [FormTablePage] Apenas colunas customizadas:', {
          customColumns: customColumnsFromBackend.length,
          customColumnsData: customColumnsFromBackend
        })
        setColumns(customColumnsFromBackend)
      }
    }
  }, [form, submissions, customColumnsFromBackend])

  // Função auxiliar para obter headers com autenticação
  const getAuthHeaders = (): HeadersInit => {
    const token = localStorage.getItem('japhub_token')
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  }

  const loadFormAndSubmissions = async () => {
    if (!formId) return

    try {
      setIsLoading(true)
      
      const [formData, submissionsData, customColumnsResponse] = await Promise.all([
        formService.getForm(formId), // ✅ Busca diretamente pelo ID (sem paginação)
        dashboardApi.getFormResponses(formId),
        fetch(apiUrl.forms.columns.list(formId), {
          headers: getAuthHeaders() // ✅ Adicionado Authorization header
        }).then(r => r.json()).catch(() => ({ success: true, data: [] }))
      ])

      setForm(formData)
      setSubmissions(submissionsData)
      
      // Carregar colunas customizadas do backend
      if (customColumnsResponse.success && customColumnsResponse.data.length > 0) {
        console.log('✅ [FormTablePage] Colunas customizadas carregadas do backend:', customColumnsResponse.data)
        setCustomColumnsFromBackend(customColumnsResponse.data)
      } else {
        console.log('ℹ️ [FormTablePage] Nenhuma coluna customizada encontrada no backend')
        setCustomColumnsFromBackend([])
      }
    } catch (error: any) {
      // Se for erro 404, significa que o formulário não foi encontrado
      if (error?.status === 404 || error?.message?.includes('não encontrado') || error?.message?.includes('not found')) {
        showError({ message: 'Formulário não encontrado' } as any)
        navigate('/forms')
        return
      }
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  // Transformar dados para a tabela
  const tableData = useMemo(() => {
    return submissions.map(submission => {
      // Dados base
      const rowData: any = {
        id: submission.id,
        'submitter.name': submission.submitter?.name || 'N/A',
        'submitter.email': submission.submitter?.email || 'N/A',
        'submittedAt': submission.submittedAt,
        'status': submission.status
      }

      // Adicionar dados dos campos do formulário
      if (submission.submissionData) {
        Object.keys(submission.submissionData).forEach(key => {
          rowData[key] = submission.submissionData[key]
        })
      }

      // ✨ NOVO: Garantir que colunas personalizadas estejam no rowData
      customColumnsFromBackend.forEach(col => {
        if (!(col.id in rowData)) {
          rowData[col.id] = '' // Valor padrão vazio
        }
      })

      return rowData as { id: string; [key: string]: any }
    })
  }, [submissions, customColumnsFromBackend])

  // Função auxiliar para registrar no audit log
  const logAudit = async (submissionId: string, action: string, fieldChanged?: string, oldValue?: any, newValue?: any) => {
    if (!user || !formId) return
    
    try {
      await fetch(apiUrl.audit.log(), {
        method: 'POST',
        headers: getAuthHeaders(), // ✅ Adicionado Authorization header
        body: JSON.stringify({
          submissionId,
          formId,
          userId: user.id,
          userName: user.name || user.email,
          action,
          entityType: 'submission',
          fieldChanged,
          oldValue,
          newValue
        })
      })
    } catch (error) {
      console.error('Erro ao registrar audit log:', error)
    }
  }

  const handleDataChange = async (id: string, field: string, value: any) => {
    try {
      const submission = submissions.find(s => s.id === id)
      if (!submission) return

      // Se for o campo de status, usar API de aprovação
      if (field === 'status') {
        // Mapear status para aprovação/rejeição
        if (value === 'approved' && submission.status !== 'approved') {
          await dashboardApi.approveSubmission(id, true, 'Aprovado via tabela')
        } else if (value === 'rejected' && submission.status !== 'rejected') {
          await dashboardApi.approveSubmission(id, false, 'Rejeitado via tabela')
        } else if (value === 'pending' && submission.status !== 'pending') {
          // Reverter para pendente
          await dashboardApi.updateSubmission(id, { status: 'pending' })
        }
        
        // ✨ Atualizar estado local ao invés de recarregar tudo
        setSubmissions(prevSubmissions => 
          prevSubmissions.map(s => 
            s.id === id ? { ...s, status: value } : s
          )
        )
        
        // 🎉 Feedback visual de sucesso
        toast.success('Status atualizado com sucesso!', {
          duration: 2000,
          position: 'bottom-right'
        })
        return
      }

      // Verificar se é uma coluna personalizada
      const isCustomColumn = customColumnsFromBackend.some(col => col.id === field)
      console.log('🔍 [FormTablePage] Verificando campo:', { 
        field, 
        isCustomColumn, 
        customColumns: customColumnsFromBackend.map(col => col.id),
        submissionData: submission.submissionData
      })
      
      // Verificar se é um campo do formulário (presente no submissionData)
      const isFormField = submission.submissionData && field in submission.submissionData
      console.log('🔍 [FormTablePage] isFormField:', isFormField)
      
      if (isCustomColumn || isFormField) {
        console.log('✅ [FormTablePage] Processando como coluna personalizada ou campo do formulário')
        // Capturar valor antigo
        const oldValue = submission.submissionData?.[field] || (submission as any)[field]
        
        // Para colunas personalizadas e campos do formulário, atualizar submissionData
        const updatedData = { ...submission.submissionData, [field]: value }
        await dashboardApi.updateSubmission(id, { submissionData: updatedData })
        
        // ✨ Atualizar estado local ao invés de recarregar tudo
        setSubmissions(prevSubmissions => 
          prevSubmissions.map(s => 
            s.id === id ? { ...s, submissionData: { ...s.submissionData, [field]: value } } : s
          )
        )
        
        // 📝 Registrar no audit log
        await logAudit(id, 'update', field, oldValue, value)
        
        // 🎉 Feedback visual de sucesso
        toast.success('Dados salvos com sucesso!', {
          duration: 2000,
          position: 'bottom-right'
        })
      } else {
        // Capturar valor antigo
        const oldValue = (submission as any)[field]
        
        // Para campos do sistema, fazer update direto
        await dashboardApi.updateSubmission(id, { [field]: value })
        
        // ✨ Atualizar estado local ao invés de recarregar tudo
        setSubmissions(prevSubmissions => 
          prevSubmissions.map(s => 
            s.id === id ? { ...s, [field]: value } : s
          )
        )
        
        // 📝 Registrar no audit log
        await logAudit(id, 'update', field, oldValue, value)
        
        // 🎉 Feedback visual de sucesso
        toast.success('Campo atualizado com sucesso!', {
          duration: 2000,
          position: 'bottom-right'
        })
      }
    } catch (error) {
      showError(error as any)
      toast.error('Erro ao salvar alterações', {
        duration: 3000,
        position: 'bottom-right'
      })
    }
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

  const handleExport = () => {
    // A exportação será feita pelo AdvancedDataTable
    console.log('Exportação iniciada')
  }

  const handleColumnChange = (newColumns: Column[]) => {
    setColumns(newColumns)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { 
        label: 'Pendente', 
        className: 'bg-yellow-100 text-yellow-800'
      },
      approved: { 
        label: 'Aprovado', 
        className: 'bg-green-100 text-green-800'
      },
      rejected: { 
        label: 'Rejeitado', 
        className: 'bg-red-100 text-red-800'
      }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || { 
      label: status, 
      className: 'bg-gray-100 text-gray-800'
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
        {config.label}
      </span>
    )
  }

  const stats = useMemo(() => {
    return {
      total: submissions.length,
      pending: submissions.filter(s => s.status === 'pending').length,
      approved: submissions.filter(s => s.status === 'approved').length,
      rejected: submissions.filter(s => s.status === 'rejected').length
    }
  }, [submissions])

  if (!form && !isLoading) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-gray-100 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Formulário não encontrado</h2>
            <button
              onClick={() => navigate('/forms')}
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
      <div className="min-h-screen bg-gray-100">
        <div className="flex flex-col h-screen overflow-hidden">
          <main className="flex-1 overflow-auto">
          <div className="h-full flex flex-col px-6 py-4">
              {/* Header Compacto */}
              <div className="flex-shrink-0 mb-4">
                <div className="flex items-center justify-between mb-3">
                  {isLoading ? (
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="h-6 w-16 bg-gray-200 rounded animate-pulse" />
                      <div className="h-6 w-24 bg-gray-200 rounded animate-pulse" />
                      <div className="h-6 w-48 bg-gray-200 rounded animate-pulse" />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-4">
                      <button
                        onClick={() => navigate('/')}
                        className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
                        title="Voltar ao Dashboard"
                      >
                        <Home className="w-4 h-4 mr-1" />
                        Início
                      </button>
                      
                      <div className="border-l border-gray-300 h-6"></div>
                      
                      <button
                        onClick={() => navigate('/forms')}
                        className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
                      >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Formulários
                      </button>
                      
                      <div className="border-l border-gray-300 h-6"></div>
                      
                      <div>
                        <h1 className="text-xl font-bold text-gray-900">
                          {form?.title}
                        </h1>
                        {form?.description && (
                          <p className="text-xs text-gray-600 mt-0.5">
                            {form.description}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {!isLoading && (
                    <div className="flex items-center space-x-2">
                      {/* Estatísticas Inline */}
                      <div className="flex items-center space-x-3 mr-4 text-sm">
                      <div className="flex items-center">
                        <span className="text-gray-600">Total:</span>
                        <span className="ml-1.5 font-semibold text-gray-900">{stats.total}</span>
                      </div>
                      {stats.pending > 0 && (
                        <div className="flex items-center">
                          <span className="w-2 h-2 bg-yellow-500 rounded-full mr-1.5"></span>
                          <span className="font-semibold text-yellow-700">{stats.pending}</span>
                        </div>
                      )}
                      {stats.approved > 0 && (
                        <div className="flex items-center">
                          <span className="w-2 h-2 bg-green-500 rounded-full mr-1.5"></span>
                          <span className="font-semibold text-green-700">{stats.approved}</span>
                        </div>
                      )}
                      {stats.rejected > 0 && (
                        <div className="flex items-center">
                          <span className="w-2 h-2 bg-red-500 rounded-full mr-1.5"></span>
                          <span className="font-semibold text-red-700">{stats.rejected}</span>
                        </div>
                      )}
                    </div>
                    
                    {form?.requiresApproval && stats.pending > 0 && (
                      <button
                        onClick={() => navigate(`/forms/${formId}/inbox`)}
                        className="inline-flex items-center px-3 py-1.5 border border-yellow-300 rounded-md text-sm font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 relative"
                      >
                        <Inbox className="w-4 h-4 mr-1.5" />
                        Inbox
                        <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white bg-yellow-600 rounded-full">
                          {stats.pending}
                        </span>
                      </button>
                    )}
                    
                    <button
                      onClick={() => navigate(`/forms/${formId}/dashboard`)}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-100"
                    >
                      <BarChart3 className="w-4 h-4 mr-1.5" />
                      Dashboard
                    </button>
                    
                    <button
                      onClick={() => setShowHistoryModal(true)}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-100"
                      title="Ver histórico de alterações"
                    >
                      <Clock className="w-4 h-4 mr-1.5" />
                      Histórico
                    </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Tabela Avançada - Ocupa todo espaço restante */}
              <div className="flex-1 min-h-0">
                {isLoading ? (
                  <TableSkeleton rows={8} cols={5} />
                ) : (
                  <AdvancedDataTable
                  data={tableData}
                  columns={columns}
                  customColumnIds={customColumnsFromBackend.map(col => col.id)}
                  formId={formId}
                  onDataChange={handleDataChange}
                  onColumnReorder={handleColumnChange}
                  onRowInsert={async (position, referenceRowId) => {
                    console.log(`📝 Inserir linha ${position} da linha:`, referenceRowId)
                    
                    try {
                      // Criar dados vazios baseados no schema do formulário
                      const emptySubmissionData: Record<string, any> = {}
                      if (form?.formSchema?.fields) {
                        form.formSchema.fields.forEach(field => {
                          // Definir valor padrão baseado no tipo do campo
                          switch (field.type) {
                            case 'checkbox':
                              emptySubmissionData[field.id] = false
                              break
                            case 'number':
                              emptySubmissionData[field.id] = 0
                              break
                            case 'date':
                              emptySubmissionData[field.id] = new Date().toISOString().split('T')[0]
                              break
                            default:
                              emptySubmissionData[field.id] = ''
                          }
                        })
                      }
                      
                      // Criar nova submissão no backend
                      const requestBody = {
                        formId: formId,
                        submissionData: emptySubmissionData,
                        isTableInsert: true // Flag para identificar inserção direta na tabela
                      }
                      
                      console.log('🔍 [FormTablePage] Enviando requisição:', {
                        url: apiUrl.submissions.create(),
                        method: 'POST',
                        body: requestBody
                      })
                      
                      const response = await fetch(apiUrl.submissions.create(), {
                        method: 'POST',
                        headers: getAuthHeaders(), // ✅ Adicionado Authorization header
                        body: JSON.stringify(requestBody)
                      })
                      
                      console.log('🔍 [FormTablePage] Status da resposta:', response.status, response.statusText)
                      
                      if (!response.ok) {
                        const errorText = await response.text()
                        console.error('❌ [FormTablePage] Erro na resposta:', errorText)
                        throw new Error(`Erro ao criar nova submissão: ${response.status} ${response.statusText}`)
                      }
                      
                      const result = await response.json()
                      console.log('🔍 [FormTablePage] Resposta completa do servidor:', result)
                      console.log('🔍 [FormTablePage] result.data:', result.data)
                      console.log('🔍 [FormTablePage] result.success:', result.success)
                      
                      // Verificar se result.data existe ou se a resposta é direta
                      let submissionData
                      if (result.data) {
                        // Nova estrutura: {success: true, data: {...}}
                        submissionData = result.data
                        console.log('✅ [FormTablePage] Usando estrutura nova (com data)')
                      } else if (result.id) {
                        // Estrutura antiga: resposta direta
                        submissionData = result
                        console.log('✅ [FormTablePage] Usando estrutura antiga (resposta direta)')
                      } else {
                        console.error('❌ [FormTablePage] Estrutura da resposta inválida:', {
                          hasData: !!result.data,
                          hasSuccess: !!result.success,
                          hasId: !!result.id,
                          resultKeys: Object.keys(result),
                          fullResult: result
                        })
                        throw new Error('Resposta do servidor inválida: formato não reconhecido')
                      }
                      
                      // Criar objeto de submissão completo
                      const newSubmission: any = {
                        ...submissionData,
                        submittedAt: submissionData.createdAt || new Date().toISOString(),
                        submitter: {
                          id: user?.id || 'unknown',
                          name: user?.name || 'Novo',
                          email: user?.email || ''
                        }
                      }
                      
                      // Encontrar índice da linha de referência
                      const refIndex = submissions.findIndex(s => s.id === referenceRowId)
                      
                      // Inserir na posição correta no estado local
                      if (refIndex !== -1) {
                        const newSubmissions = [...submissions]
                        const insertIndex = position === 'above' ? refIndex : refIndex + 1
                        newSubmissions.splice(insertIndex, 0, newSubmission)
                        setSubmissions(newSubmissions)
                      } else {
                        // Se não encontrar, adicionar no final
                        setSubmissions([...submissions, newSubmission])
                      }
                      
                      // 📝 Registrar no audit log
                      await logAudit(newSubmission.id, 'insert_row', undefined, undefined, undefined)
                      
                      // 🎉 Feedback de sucesso
                      toast.success('Nova linha inserida com sucesso!', {
                        duration: 2000,
                        position: 'bottom-right'
                      })
                      console.log('✨ Linha inserida com sucesso!')
                    } catch (error) {
                      console.error('❌ [FormTablePage] Erro ao inserir linha:', error)
                      showError({ message: 'Erro ao inserir nova linha', type: 'error' })
                      toast.error('Erro ao inserir nova linha', {
                        duration: 3000,
                        position: 'bottom-right'
                      })
                    }
                  }}
                  onColumnVisibilityChange={(columnId, visible) => {
                    const updated = columns.map(col =>
                      col.id === columnId ? { ...col, visible } : col
                    )
                    setColumns(updated)
                  }}
                  onColumnPin={(columnId, pinned) => {
                    const updated = columns.map(col =>
                      col.id === columnId ? { ...col, pinned } : col
                    )
                    setColumns(updated)
                  }}
                  onColumnAdd={async (newColumn) => {
                    try {
                      const columnToAdd = {
                        ...newColumn,
                        id: `col_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
                      }
                      
                      console.log('📤 [FormTablePage] Salvando coluna no backend:', columnToAdd)
                      console.log('🔍 [FormTablePage] Opções da coluna:', columnToAdd.options)
                      
                      // Salvar no backend
                      const response = await fetch(apiUrl.forms.columns.create(formId), {
                        method: 'POST',
                        headers: getAuthHeaders(), // ✅ Adicionado Authorization header
                        body: JSON.stringify(columnToAdd)
                      })
                      
                      if (!response.ok) {
                        throw new Error('Erro ao salvar coluna no backend')
                      }
                      
                      const result = await response.json()
                      console.log('✅ [FormTablePage] Coluna salva no backend:', result.data)
                      
                      // Atualizar estado de colunas customizadas do backend
                      setCustomColumnsFromBackend(prev => [...prev, result.data])
                      
                      // 🎉 Feedback de sucesso
                      toast.success('Coluna adicionada com sucesso!', {
                        duration: 2000,
                        position: 'bottom-right'
                      })
                    } catch (error) {
                      console.error('❌ [FormTablePage] Erro ao salvar coluna:', error)
                      showError({ message: 'Erro ao salvar coluna', type: 'error' })
                      toast.error('Erro ao adicionar coluna', {
                        duration: 3000,
                        position: 'bottom-right'
                      })
                    }
                  }}
                  onColumnDelete={async (columnId) => {
                    try {
                      console.log('🗑️ [FormTablePage] Excluindo coluna:', columnId)
                      
                      // Excluir do backend
                      const response = await fetch(apiUrl.forms.columns.delete(formId, columnId), {
                        method: 'DELETE',
                        headers: getAuthHeaders() // ✅ Adicionado Authorization header
                      })
                      
                      if (!response.ok) {
                        throw new Error('Erro ao excluir coluna no backend')
                      }
                      
                      console.log('✅ [FormTablePage] Coluna excluída do backend')
                      
                      // Atualizar estado local - remover das colunas customizadas
                      setCustomColumnsFromBackend(prev => prev.filter(col => col.id !== columnId))
                      
                      // Atualizar estado de todas as colunas
                      setColumns(prev => prev.filter(col => col.id !== columnId))
                      
                      // 🎉 Feedback de sucesso
                      toast.success('Coluna excluída com sucesso!', {
                        duration: 2000,
                        position: 'bottom-right'
                      })
                    } catch (error) {
                      console.error('❌ [FormTablePage] Erro ao excluir coluna:', error)
                      showError({ message: 'Erro ao excluir coluna', type: 'error' })
                      toast.error('Erro ao excluir coluna', {
                        duration: 3000,
                        position: 'bottom-right'
                      })
                    }
                  }}
                  onColumnUpdate={async (columnId, updates) => {
                    try {
                      console.log('🔄 [FormTablePage] Atualizando coluna:', columnId, updates)
                      
                      // Atualizar no backend
                      const response = await fetch(apiUrl.forms.columns.update(formId, columnId), {
                        method: 'PUT',
                        headers: getAuthHeaders(), // ✅ Adicionado Authorization header
                        body: JSON.stringify(updates)
                      })
                      
                      if (!response.ok) {
                        throw new Error('Erro ao atualizar coluna no backend')
                      }
                      
                      const result = await response.json()
                      console.log('✅ [FormTablePage] Coluna atualizada no backend:', result.data)
                      
                      // Atualizar estado local - colunas customizadas
                      setCustomColumnsFromBackend(prev => 
                        prev.map(col => col.id === columnId ? { ...col, ...updates } : col)
                      )
                      
                      // Atualizar estado de todas as colunas
                      setColumns(prev => 
                        prev.map(col => col.id === columnId ? { ...col, ...updates } : col)
                      )
                      
                      // 🎉 Feedback de sucesso (apenas se não for colorConfig, pois já tem toast no modal)
                      if (!updates.colorConfig) {
                        toast.success('Coluna atualizada com sucesso!', {
                          duration: 2000,
                          position: 'bottom-right'
                        })
                      }
                    } catch (error) {
                      console.error('❌ [FormTablePage] Erro ao atualizar coluna:', error)
                      showError({ message: 'Erro ao atualizar coluna', type: 'error' })
                      toast.error('Erro ao atualizar coluna', {
                        duration: 3000,
                        position: 'bottom-right'
                      })
                      throw error // Re-throw para o AdvancedDataTable saber que falhou
                    }
                  }}
                  loading={isLoading}
                  searchable={true}
                  filterable={true}
                  selectable={true}
                  onSelectionChange={setSelectedSubmissions}
                  pageSize={25}
                  showPagination={true}
                  exportFilename={`${form?.title || 'formulario'}_respostas`}
                  exportTitle={`Respostas - ${form?.title || 'Formulário'}`}
                  allowAddColumns={true}
                  />
                )}
              </div>
            </div>
        </main>
      </div>
      
      {/* Modal de Visualização */}
      <Modal
        isOpen={!!viewingSubmission}
        onClose={() => setViewingSubmission(null)}
        title="Detalhes da Submissão"
        size="lg"
      >
        {viewingSubmission && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 pb-4 border-b">
              <div>
                <dt className="text-sm font-medium text-gray-600">Enviado por</dt>
                <dd className="mt-1 text-sm text-gray-900">{viewingSubmission.submitter?.name}</dd>
                <dd className="text-sm text-gray-500">{viewingSubmission.submitter?.email}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Data/Hora</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {(() => {
                    try {
                      const date = new Date(viewingSubmission.submittedAt)
                      return !isNaN(date.getTime()) ? date.toLocaleString('pt-BR') : '-'
                    } catch {
                      return '-'
                    }
                  })()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">Status</dt>
                <dd className="mt-1">{getStatusBadge(viewingSubmission.status)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-600">ID</dt>
                <dd className="mt-1 text-sm font-mono text-gray-900">{viewingSubmission.id}</dd>
              </div>
            </div>
            
            <div>
              <h4 className="text-sm font-medium text-gray-900 mb-3">Dados Enviados</h4>
              <dl className="space-y-3">
                {Object.entries(viewingSubmission.submissionData).map(([key, value]) => (
                  <div key={key} className="bg-gray-100 p-3 rounded">
                    <dt className="text-xs font-medium text-gray-600 mb-1">{key}</dt>
                    <dd className="text-sm text-gray-900">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </Modal>
      
      {/* Modal de Histórico */}
      <HistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        formId={formId}
        title={`Histórico - ${form?.title || 'Formulário'}`}
      />
      
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </div>
    </PageTransition>
  )
}

