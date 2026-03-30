import React, { useState, useEffect } from 'react'
import { X, Clock, User, Edit, Trash2, Plus, CheckCircle, XCircle, Filter, Calendar, AlertCircle } from 'lucide-react'
import { createPortal } from 'react-dom'

export interface AuditLogEntry {
  id: string
  submissionId: string
  formId: string
  userId: string
  userName: string
  action: 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'insert_row'
  entityType: 'submission' | 'column' | 'row'
  fieldChanged?: string
  oldValue?: any
  newValue?: any
  timestamp: string
  metadata?: Record<string, any>
}

interface HistoryModalProps {
  isOpen: boolean
  onClose: () => void
  submissionId?: string
  formId?: string
  title?: string
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  create: <Plus className="w-4 h-4 text-green-600" />,
  update: <Edit className="w-4 h-4 text-blue-600" />,
  delete: <Trash2 className="w-4 h-4 text-red-600" />,
  approve: <CheckCircle className="w-4 h-4 text-green-600" />,
  reject: <XCircle className="w-4 h-4 text-red-600" />,
  insert_row: <Plus className="w-4 h-4 text-purple-600" />
}

const ACTION_LABELS: Record<string, string> = {
  create: 'Criou',
  update: 'Editou',
  delete: 'Excluiu',
  approve: 'Aprovou',
  reject: 'Rejeitou',
  insert_row: 'Inseriu linha'
}

const ACTION_COLORS: Record<string, string> = {
  create: 'bg-green-50 border-green-200',
  update: 'bg-blue-50 border-blue-200',
  delete: 'bg-red-50 border-red-200',
  approve: 'bg-green-50 border-green-200',
  reject: 'bg-red-50 border-red-200',
  insert_row: 'bg-purple-50 border-purple-200'
}

export const HistoryModal: React.FC<HistoryModalProps> = ({
  isOpen,
  onClose,
  submissionId,
  formId,
  title = 'Histórico de Alterações'
}) => {
  const [history, setHistory] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [filterAction, setFilterAction] = useState<string>('all')
  const [filterUser, setFilterUser] = useState<string>('all')

  useEffect(() => {
    if (isOpen && (submissionId || formId)) {
      loadHistory()
    }
  }, [isOpen, submissionId, formId])

  const loadHistory = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const endpoint = submissionId 
        ? `http://localhost:3001/api/submissions/${submissionId}/history`
        : `http://localhost:3001/api/forms/${formId}/history`
      
      const response = await fetch(endpoint)
      const data = await response.json()
      
      if (data.success) {
        setHistory(data.data)
      } else {
        setError('Erro ao carregar histórico')
      }
    } catch (err) {
      setError('Erro ao conectar com o servidor')
      console.error('Erro ao carregar histórico:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    // Menos de 1 minuto
    if (diff < 60000) {
      return 'Agora mesmo'
    }
    
    // Menos de 1 hora
    if (diff < 3600000) {
      const minutes = Math.floor(diff / 60000)
      return `Há ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`
    }
    
    // Menos de 24 horas
    if (diff < 86400000) {
      const hours = Math.floor(diff / 3600000)
      return `Há ${hours} ${hours === 1 ? 'hora' : 'horas'}`
    }
    
    // Menos de 7 dias
    if (diff < 604800000) {
      const days = Math.floor(diff / 86400000)
      return `Há ${days} ${days === 1 ? 'dia' : 'dias'}`
    }
    
    // Formato completo
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatValue = (value: any) => {
    if (value === null || value === undefined || value === '') {
      return <span className="italic text-gray-400">(vazio)</span>
    }
    
    if (typeof value === 'boolean') {
      return value ? 'Sim' : 'Não'
    }
    
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2)
    }
    
    return String(value)
  }

  // Filtrar histórico
  const filteredHistory = history.filter(entry => {
    if (filterAction !== 'all' && entry.action !== filterAction) {
      return false
    }
    if (filterUser !== 'all' && entry.userId !== filterUser) {
      return false
    }
    return true
  })

  // Obter lista única de usuários
  const uniqueUsers = Array.from(new Set(history.map(entry => entry.userId)))
    .map(userId => {
      const entry = history.find(e => e.userId === userId)
      return { id: userId, name: entry?.userName || 'Desconhecido' }
    })

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black bg-opacity-50 p-4 sm:p-6 min-h-[100dvh]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-semibold text-japhub-text flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                {title}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {filteredHistory.length} {filteredHistory.length === 1 ? 'alteração registrada' : 'alterações registradas'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Filtros */}
        <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filtros:</span>
            </div>
            
            {/* Filtro de Ação */}
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todas as ações</option>
              <option value="create">Criação</option>
              <option value="update">Edição</option>
              <option value="delete">Exclusão</option>
              <option value="approve">Aprovação</option>
              <option value="reject">Rejeição</option>
              <option value="insert_row">Inserção de linha</option>
            </select>

            {/* Filtro de Usuário */}
            {uniqueUsers.length > 1 && (
              <select
                value={filterUser}
                onChange={(e) => setFilterUser(e.target.value)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">Todos os usuários</option>
                {uniqueUsers.map(user => (
                  <option key={user.id} value={user.id}>{user.name}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12">
              <AlertCircle className="w-12 h-12 text-red-500 mb-3" />
              <p className="text-red-600 font-medium">{error}</p>
              <button
                onClick={loadHistory}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
              >
                Tentar novamente
              </button>
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Clock className="w-12 h-12 text-gray-400 mb-3" />
              <p className="text-gray-600 font-medium">Nenhuma alteração registrada</p>
              <p className="text-sm text-gray-500 mt-1">
                {history.length > 0 
                  ? 'Tente ajustar os filtros para ver mais resultados'
                  : 'As alterações aparecerão aqui quando forem realizadas'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Timeline */}
              <div className="relative">
                {/* Linha vertical */}
                <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 via-indigo-200 to-transparent"></div>
                
                {filteredHistory.map((entry, index) => (
                  <div key={entry.id} className="relative flex gap-4 mb-6 last:mb-0">
                    {/* Ícone da ação */}
                    <div className={`flex-shrink-0 w-12 h-12 rounded-full border-2 ${ACTION_COLORS[entry.action]} flex items-center justify-center z-10`}>
                      {ACTION_ICONS[entry.action]}
                    </div>
                    
                    {/* Card de informações */}
                    <div className="flex-1 bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                      {/* Cabeçalho */}
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-semibold text-japhub-text">{entry.userName}</span>
                          <span className="text-gray-500">•</span>
                          <span className="text-sm font-medium text-gray-700">
                            {ACTION_LABELS[entry.action]}
                          </span>
                          {entry.fieldChanged && (
                            <>
                              <span className="text-gray-500">•</span>
                              <span className="text-sm text-gray-600">
                                campo <span className="font-medium text-blue-600">{entry.fieldChanged}</span>
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-500">
                          <Calendar className="w-3 h-3" />
                          {formatDate(entry.timestamp)}
                        </div>
                      </div>
                      
                      {/* Valores (se houver mudança) */}
                      {entry.fieldChanged && (entry.oldValue !== undefined || entry.newValue !== undefined) && (
                        <div className="mt-3 space-y-2">
                          {entry.oldValue !== undefined && (
                            <div className="flex items-start gap-2">
                              <span className="text-sm font-medium text-red-600 mt-0.5">Antes:</span>
                              <div className="flex-1 px-3 py-2 bg-red-50 border border-red-200 rounded text-sm text-gray-800 font-mono">
                                {formatValue(entry.oldValue)}
                              </div>
                            </div>
                          )}
                          {entry.newValue !== undefined && (
                            <div className="flex items-start gap-2">
                              <span className="text-sm font-medium text-green-600 mt-0.5">Depois:</span>
                              <div className="flex-1 px-3 py-2 bg-green-50 border border-green-200 rounded text-sm text-gray-800 font-mono">
                                {formatValue(entry.newValue)}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Metadata */}
                      {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-100">
                          <p className="text-sm font-medium text-gray-500 mb-1">Informações adicionais:</p>
                          <pre className="text-sm text-gray-600 bg-gray-50 p-2 rounded overflow-x-auto">
                            {JSON.stringify(entry.metadata, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}

