import React, { useState, useMemo } from 'react'
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  ChevronUp, 
  ChevronDown,
  MoreVertical
} from 'lucide-react'
import { FormSubmission } from '../../types/form'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

interface DataTableProps {
  submissions: FormSubmission[]
  filters: any
  onFiltersChange: (filters: any) => void
}

export const DataTable: React.FC<DataTableProps> = ({
  submissions,
  filters,
  onFiltersChange
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [sortField, setSortField] = useState<keyof FormSubmission>('submittedAt')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  const filteredAndSortedData = useMemo(() => {
    let filtered = submissions.filter(submission => {
      const searchLower = searchTerm.toLowerCase()
      return (
        submission.form?.title?.toLowerCase().includes(searchLower) ||
        submission.submitter?.name?.toLowerCase().includes(searchLower) ||
        submission.submitter?.email?.toLowerCase().includes(searchLower) ||
        submission.status.toLowerCase().includes(searchLower)
      )
    })

    filtered.sort((a, b) => {
      const aValue = a[sortField]
      const bValue = b[sortField]
      
      if (aValue && bValue) {
        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1
      }
      return 0
    })

    return filtered
  }, [submissions, searchTerm, sortField, sortDirection])

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredAndSortedData.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredAndSortedData, currentPage, itemsPerPage])

  const totalPages = Math.ceil(filteredAndSortedData.length / itemsPerPage)

  const handleSort = (field: keyof FormSubmission) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <span className="badge badge-success">Aprovada</span>
      case 'rejected':
        return <span className="badge badge-danger">Rejeitada</span>
      case 'pending':
      default:
        return <span className="badge badge-warning">Pendente</span>
    }
  }

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: ptBR })
  }

  const SortIcon = ({ field }: { field: keyof FormSubmission }) => {
    if (sortField !== field) {
      return <ChevronUp className="w-4 h-4 text-gray-400" />
    }
    return sortDirection === 'asc' 
      ? <ChevronUp className="w-4 h-4 text-japhub-gray-medium" />
      : <ChevronDown className="w-4 h-4 text-japhub-gray-medium" />
  }

  return (
    <div className="overflow-hidden">
      {/* Header com busca e filtros */}
      <div className="px-6 py-4 border-b border-gray-200 bg-japhub-gray-light">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-japhub-gray-dark pointer-events-none" aria-hidden />
              <input
                type="text"
                placeholder="Buscar submissões..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input input-with-icon-left w-64"
              />
            </div>
            <button className="btn btn-outline flex items-center space-x-2">
              <Filter className="w-4 h-4" />
              <span>Filtros</span>
            </button>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-japhub-gray-medium">
              {filteredAndSortedData.length} de {submissions.length} submissões
            </span>
            <button className="btn btn-primary flex items-center space-x-2">
              <Download className="w-4 h-4" />
              <span>Exportar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto">
        <table className="table">
          <thead className="table-header">
            <tr>
              <th 
                className="table-header-cell cursor-pointer hover:bg-japhub-gray-light"
                onClick={() => handleSort('formId')}
              >
                <div className="flex items-center space-x-1">
                  <span>Formulário</span>
                  <SortIcon field="formId" />
                </div>
              </th>
              <th 
                className="table-header-cell cursor-pointer hover:bg-japhub-gray-light"
                onClick={() => handleSort('submittedBy')}
              >
                <div className="flex items-center space-x-1">
                  <span>Submetido por</span>
                  <SortIcon field="submittedBy" />
                </div>
              </th>
              <th 
                className="table-header-cell cursor-pointer hover:bg-japhub-gray-light"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center space-x-1">
                  <span>Status</span>
                  <SortIcon field="status" />
                </div>
              </th>
              <th 
                className="table-header-cell cursor-pointer hover:bg-japhub-gray-light"
                onClick={() => handleSort('submittedAt')}
              >
                <div className="flex items-center space-x-1">
                  <span>Data de Submissão</span>
                  <SortIcon field="submittedAt" />
                </div>
              </th>
              <th 
                className="table-header-cell cursor-pointer hover:bg-japhub-gray-light"
                onClick={() => handleSort('reviewedAt')}
              >
                <div className="flex items-center space-x-1">
                  <span>Data de Aprovação</span>
                  <SortIcon field="reviewedAt" />
                </div>
              </th>
              <th className="table-header-cell">Ações</th>
            </tr>
          </thead>
          <tbody className="table-body">
            {paginatedData.map((submission) => (
              <tr key={submission.id} className="table-row">
                <td className="table-cell">
                  <div>
                    <div className="font-medium text-japhub-black">
                      {submission.form?.title || 'N/A'}
                    </div>
                    {submission.form?.description && (
                      <div className="text-sm text-japhub-gray-medium">
                        {submission.form.description}
                      </div>
                    )}
                  </div>
                </td>
                <td className="table-cell">
                  <div>
                    <div className="font-medium text-japhub-black">
                      {submission.submitter?.name || submission.submittedBy}
                    </div>
                    <div className="text-sm text-japhub-gray-medium">
                      {submission.submitter?.email || 'N/A'}
                    </div>
                  </div>
                </td>
                <td className="table-cell">
                  {getStatusBadge(submission.status)}
                </td>
                <td className="table-cell">
                  <div className="text-sm text-japhub-black">
                    {formatDate(submission.submittedAt || '')}
                  </div>
                </td>
                <td className="table-cell">
                  <div className="text-sm text-japhub-black">
                    {submission.reviewedAt ? formatDate(submission.reviewedAt) : '-'}
                  </div>
                </td>
                <td className="table-cell">
                  <div className="flex items-center space-x-2">
                    <button
                      className="p-1 text-gray-400 hover:text-japhub-gray-medium"
                      title="Visualizar detalhes"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      className="p-1 text-gray-400 hover:text-japhub-gray-medium"
                      title="Mais opções"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="px-6 py-4 border-t border-gray-200 bg-japhub-gray-light">
          <div className="flex items-center justify-between">
            <div className="text-sm text-japhub-gray-medium">
              Mostrando {((currentPage - 1) * itemsPerPage) + 1} a {Math.min(currentPage * itemsPerPage, filteredAndSortedData.length)} de {filteredAndSortedData.length} resultados
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="btn btn-outline btn-sm disabled:opacity-50"
              >
                Anterior
              </button>
              <div className="flex items-center space-x-1">
                {[...Array(totalPages)].map((_, index) => {
                  const page = index + 1
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`btn btn-sm ${
                        currentPage === page ? 'btn-primary' : 'btn-outline'
                      }`}
                    >
                      {page}
                    </button>
                  )
                })}
              </div>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="btn btn-outline btn-sm disabled:opacity-50"
              >
                Próximo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Estado vazio */}
      {filteredAndSortedData.length === 0 && (
        <div className="px-6 py-12 text-center">
          <div className="empty-state">
            <div className="empty-state-icon">
              <Search className="w-12 h-12" />
            </div>
            <h3 className="empty-state-title">
              Nenhuma submissão encontrada
            </h3>
            <p className="empty-state-description">
              Tente ajustar os filtros ou termo de busca.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
