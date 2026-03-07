import React from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  FileText, 
  CheckCircle, 
  Table, 
  Inbox, 
  Calendar,
  Activity
} from 'lucide-react'

interface FormCardProps {
  form: {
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
}

export const FormCard: React.FC<FormCardProps> = ({ form }) => {
  const navigate = useNavigate()

  const stats = {
    total: form.stats?.total ?? form._count?.submissions ?? 0,
    pending: form.stats?.pending ?? 0,
    approved: form.stats?.approved ?? 0,
    rejected: form.stats?.rejected ?? 0,
    unread: form.stats?.unread ?? 0,
    todaySubmissions: form.stats?.todaySubmissions ?? 0
  }

  const handleViewTable = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigate(`/forms/${form.id}/table`)
  }

  const handleViewInbox = (e: React.MouseEvent) => {
    e.stopPropagation()
    navigate(`/forms/${form.id}/inbox`)
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A'
    
    try {
      const date = new Date(dateString)
      
      // Verificar se a data é válida
      if (isNaN(date.getTime())) {
        console.warn('Data inválida recebida:', dateString)
        return 'N/A'
      }
      
      const now = new Date()
      const diffTime = Math.abs(now.getTime() - date.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      
      if (diffDays === 0) return 'Hoje'
      if (diffDays === 1) return 'Ontem'
      if (diffDays < 7) return `${diffDays} dias atrás`
      if (diffDays < 30) return `${Math.floor(diffDays / 7)} semanas atrás`
      
      return date.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    } catch (error) {
      console.error('Erro ao formatar data:', error, dateString)
      return 'N/A'
    }
  }

  const hasActivity = (stats.todaySubmissions ?? 0) > 0

  return (
    <div
      className="relative bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-200 border-2 cursor-pointer group"
      style={{ borderColor: '#827F7F30' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#2563EB'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = '#827F7F30'
      }}
    >
      <div className="p-4">
        {/* Layout em Lista Horizontal */}
        <div className="flex items-center gap-4">
          {/* Ícone */}
          <div 
            className="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center shadow-md"
            style={{ backgroundColor: form.requiresApproval ? '#059669' : '#3E3F40' }}
          >
            <FileText className="w-6 h-6 text-white" />
          </div>

          {/* Nome do Formulário */}
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold line-clamp-1 mb-1" style={{ color: '#000000' }}>
              {form.title}
            </h3>
            <div className="flex items-center gap-3">
              {form.requiresApproval && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-success-50 text-success-700">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Com Aprovação
                </span>
              )}
              {hasActivity && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-japhub-gray-dark text-white">
                  <Activity className="w-3 h-3 mr-1" />
                  {stats.todaySubmissions}
                </span>
              )}
            </div>
          </div>

          {/* Número de Envios */}
          <div className="flex-shrink-0 text-center px-4">
            <div className="text-2xl font-bold" style={{ color: '#000000' }}>{stats.total}</div>
            <div className="text-xs" style={{ color: '#827F7F' }}>envios</div>
          </div>

          {/* Data de Criação */}
          <div className="flex-shrink-0 text-center px-4 border-l" style={{ borderColor: '#827F7F30' }}>
            <div className="flex items-center gap-1.5 text-sm" style={{ color: '#827F7F' }}>
              <Calendar className="w-4 h-4" />
              <span>{formatDate(form.createdAt)}</span>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="flex-shrink-0 flex items-center gap-2 border-l pl-4" style={{ borderColor: '#827F7F30' }}>
            <button
              onClick={(e) => {
                e.stopPropagation()
                handleViewInbox(e)
              }}
              className="relative flex items-center justify-center gap-2 h-10 px-4 rounded-lg shadow-sm text-sm font-semibold transition-all duration-200 border-2 bg-white"
              style={{
                borderColor: stats.unread > 0 ? '#2563EB50' : '#827F7F30',
                color: stats.unread > 0 ? '#2563EB' : '#827F7F',
              }}
              onMouseEnter={(e) => {
                if (stats.unread > 0) {
                  e.currentTarget.style.backgroundColor = '#EFF6FF'
                  e.currentTarget.style.borderColor = '#2563EB'
                } else {
                  e.currentTarget.style.backgroundColor = '#F0EFEE'
                  e.currentTarget.style.borderColor = '#827F7F'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF'
                e.currentTarget.style.borderColor = stats.unread > 0 ? '#2563EB50' : '#827F7F30'
              }}
            >
              <Inbox className="w-4 h-4" />
              <span>Inbox</span>
              {stats.unread > 0 && (
                <span 
                  className="absolute -top-1.5 -right-1.5 flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold text-white rounded-full shadow-md border-2"
                  style={{ 
                    backgroundColor: '#2563EB',
                    borderColor: '#FFFFFF'
                  }}
                >
                  {stats.unread}
                </span>
              )}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation()
                handleViewTable(e)
              }}
              className="flex items-center justify-center gap-2 h-10 px-4 border-2 rounded-lg shadow-sm text-sm font-semibold bg-white transition-all duration-200"
              style={{
                borderColor: '#827F7F30',
                color: '#827F7F',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F0EFEE'
                e.currentTarget.style.borderColor = '#3E3F40'
                e.currentTarget.style.color = '#000000'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF'
                e.currentTarget.style.borderColor = '#827F7F30'
                e.currentTarget.style.color = '#827F7F'
              }}
            >
              <Table className="w-4 h-4" />
              <span>Tabela</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

