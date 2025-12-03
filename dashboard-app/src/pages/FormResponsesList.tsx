import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { LoadingSpinner, ErrorToast, useErrorToast } from '@japhub/shared'
import { dashboardApi } from '../services/dashboardApi'
import { FileText, Clock, CheckCircle, XCircle, ChevronRight, Search } from 'lucide-react'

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
}

export const FormResponsesList: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [forms, setForms] = useState<Form[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'approval' | 'no-approval'>('all')

  useEffect(() => {
    if (isAuthenticated && hasPermission('view_responses')) {
      loadForms()
    } else if (!isAuthenticated) {
      navigate('/login')
    } else if (!hasPermission('view_responses')) {
      navigate('/')
    }
  }, [isAuthenticated, hasPermission, navigate])

  const loadForms = async () => {
    try {
      setIsLoading(true)
      const formsData = await dashboardApi.getForms()
      setForms(formsData)
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFormSelect = (formId: string) => {
    navigate(`/responses/${formId}`)
  }

  const filteredForms = forms.filter(form => {
    const matchesSearch = form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         form.description?.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesFilter = 
      filterStatus === 'all' ? true :
      filterStatus === 'approval' ? form.requiresApproval :
      !form.requiresApproval

    return matchesSearch && matchesFilter
  })

  const getFormIcon = (form: Form) => {
    if (form.requiresApproval) {
      return <Clock className="w-6 h-6 text-yellow-600" />
    }
    return <FileText className="w-6 h-6 text-blue-600" />
  }

  const getStatusBadge = (form: Form) => {
    if (form.requiresApproval) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <Clock className="w-3 h-3 mr-1" />
          Requer Aprovação
        </span>
      )
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
        <CheckCircle className="w-3 h-3 mr-1" />
        Sem Aprovação
      </span>
    )
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                  Respostas de Formulários
                </h1>
                <p className="mt-2 text-gray-600">
                  Selecione um formulário para visualizar suas respostas e submissões.
                </p>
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
                        placeholder="Buscar formulários..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                      />
                    </div>
                  </div>

                  {/* Filtro de Status */}
                  <div className="md:w-64">
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value as any)}
                      className="block w-full pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                    >
                      <option value="all">Todos os Formulários</option>
                      <option value="approval">Com Aprovação</option>
                      <option value="no-approval">Sem Aprovação</option>
                    </select>
                  </div>
                </div>

                {/* Contador */}
                <div className="mt-4 text-sm text-gray-600">
                  Exibindo {filteredForms.length} de {forms.length} formulário(s)
                </div>
              </div>

              {/* Lista de Formulários */}
              {filteredForms.length === 0 ? (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 mb-4">
                    <FileText className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Nenhum formulário encontrado
                  </h3>
                  <p className="text-gray-600">
                    {searchTerm 
                      ? 'Tente ajustar sua busca ou filtros.'
                      : 'Não há formulários disponíveis no momento.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredForms.map((form) => (
                    <div
                      key={form.id}
                      onClick={() => handleFormSelect(form.id)}
                      className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 cursor-pointer group"
                    >
                      <div className="p-6">
                        {/* Cabeçalho do Card */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="flex-shrink-0">
                              <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center">
                                {getFormIcon(form)}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                                {form.title}
                              </h3>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors flex-shrink-0" />
                        </div>

                        {/* Descrição */}
                        {form.description && (
                          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                            {form.description}
                          </p>
                        )}

                        {/* Status e Informações */}
                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                          <div className="flex items-center space-x-2">
                            {getStatusBadge(form)}
                          </div>
                          {form._count?.submissions !== undefined && (
                            <div className="text-sm text-gray-600">
                              <span className="font-medium text-gray-900">
                                {form._count.submissions}
                              </span>
                              {' '}resposta(s)
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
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




