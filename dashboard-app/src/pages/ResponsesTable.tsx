import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { usePermissions } from '../contexts/PermissionContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { ErrorToast, useErrorToast } from '@japhub/shared'
import { PageTransition, TableSkeleton } from '../components/ui'
import { FormSubmission } from '../types/form'
import { dashboardApi } from '../services/dashboardApi'

interface Form {
  id: string
  title: string
  description?: string
  requiresApproval?: boolean
}

export const ResponsesTable: React.FC = () => {
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  
  const [forms, setForms] = useState<Form[]>([])
  const [selectedForm, setSelectedForm] = useState<Form | null>(null)
  const [responses, setResponses] = useState<FormSubmission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState<string | null>(null)
  const [editData, setEditData] = useState<Record<string, any>>({})

  useEffect(() => {
    if (isAuthenticated && hasPermission('view_responses')) {
      loadForms()
    } else if (!isAuthenticated) {
      window.location.href = '/login'
    } else if (!hasPermission('view_responses')) {
      window.location.href = '/'
    }
  }, [isAuthenticated, hasPermission])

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

  const loadResponses = async (formId: string) => {
    try {
      setIsLoading(true)
      const responsesData = await dashboardApi.getFormResponses(formId)
      setResponses(responsesData)
    } catch (error) {
      showError(error as any)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFormSelect = (form: Form) => {
    setSelectedForm(form)
    loadResponses(form.id)
  }

  const handleEdit = (submissionId: string, data: Record<string, any>) => {
    setIsEditing(submissionId)
    setEditData(data)
  }

  const handleSaveEdit = async () => {
    if (!selectedForm || !isEditing) return
    
    try {
      await dashboardApi.updateSubmission(isEditing, editData)
      await loadResponses(selectedForm.id)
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

  const getFieldValue = (submission: FormSubmission, field: string) => {
    if (isEditing === submission.id) {
      return editData[field] || submission.submissionData[field] || ''
    }
    return submission.submissionData[field] || ''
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
      
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return '-'
    }
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: 'Pendente', class: 'badge-warning' },
      approved: { label: 'Aprovado', class: 'badge-success' },
      rejected: { label: 'Rejeitado', class: 'badge-danger' }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || { label: status, class: 'badge-primary' }
    
    return (
      <span className={`badge ${config.class}`}>
        {config.label}
      </span>
    )
  }

  if (isLoading && !selectedForm) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <TableSkeleton rows={5} cols={4} />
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
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900">
                  Tabela de Respostas
                </h1>
                <p className="mt-2 text-gray-600">
                  Visualize e edite as respostas dos formulários.
                </p>
              </div>

              {/* Formulários */}
              <div className="mb-6">
                <div className="card p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Selecione um Formulário
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {forms.map((form) => (
                      <div
                        key={form.id}
                        onClick={() => handleFormSelect(form)}
                        className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedForm?.id === form.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <h4 className="font-medium text-gray-900">{form.title}</h4>
                        {form.description && (
                          <p className="text-sm text-gray-600 mt-1">{form.description}</p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {form.requiresApproval ? 'Requer Aprovação' : 'Sem Aprovação'}
                          </span>
                          {form.requiresApproval && (
                            <span className="badge badge-warning text-xs">Aprovação</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tabela de Respostas */}
              {selectedForm && (
                <div className="card">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-medium text-gray-900">
                        Respostas - {selectedForm.title}
                      </h3>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-600">
                          {responses.length} resposta{responses.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Enviado por</th>
                          <th>Data</th>
                          <th>Status</th>
                          {selectedForm.requiresApproval && (
                            <th>Ações</th>
                          )}
                          <th>Editar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {responses.map((submission) => (
                          <tr key={submission.id}>
                            <td className="font-mono text-sm">
                              {submission.id.slice(0, 8)}...
                            </td>
                            <td>
                              <div>
                                <div className="font-medium">{submission.submitter?.name || 'N/A'}</div>
                                <div className="text-sm text-gray-500">{submission.submitter?.email || 'N/A'}</div>
                              </div>
                            </td>
                            <td>
                              {formatDate(submission.submittedAt)}
                            </td>
                            <td>
                              {getStatusBadge(submission.status)}
                            </td>
                            {selectedForm.requiresApproval && (
                              <td>
                                {submission.status === 'pending' && (
                                  <div className="flex space-x-2">
                                    <button
                                      onClick={() => dashboardApi.approveSubmission(submission.id, true)}
                                      className="btn btn-success btn-sm"
                                    >
                                      Aprovar
                                    </button>
                                    <button
                                      onClick={() => dashboardApi.approveSubmission(submission.id, false)}
                                      className="btn btn-danger btn-sm"
                                    >
                                      Rejeitar
                                    </button>
                                  </div>
                                )}
                              </td>
                            )}
                            <td>
                              {isEditing === submission.id ? (
                                <div className="flex space-x-2">
                                  <button
                                    onClick={handleSaveEdit}
                                    className="btn btn-success btn-sm"
                                  >
                                    Salvar
                                  </button>
                                  <button
                                    onClick={handleCancelEdit}
                                    className="btn btn-outline btn-sm"
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleEdit(submission.id, submission.submissionData)}
                                  className="btn btn-primary btn-sm"
                                >
                                  Editar
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Campos Editáveis */}
                  {isEditing && (
                    <div className="p-6 border-t border-gray-200 bg-gray-50">
                      <h4 className="text-lg font-medium text-gray-900 mb-4">
                        Editar Resposta
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Object.keys(editData).map((field) => (
                          <div key={field} className="form-field">
                            <label className="form-label">{field}</label>
                            <input
                              type="text"
                              value={getFieldValue(responses.find(r => r.id === isEditing)!, field)}
                              onChange={(e) => handleFieldChange(field, e.target.value)}
                              className="input"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {responses.length === 0 && (
                    <div className="p-8 text-center">
                      <div className="empty-state">
                        <div className="empty-state-icon">
                          <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <h3 className="empty-state-title">
                          Nenhuma resposta encontrada
                        </h3>
                        <p className="empty-state-description">
                          Este formulário ainda não possui respostas.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </div>
    </PageTransition>
  )
}







