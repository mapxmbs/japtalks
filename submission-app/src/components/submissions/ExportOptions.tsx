/**
 * Opções de exportação de dados
 * Export para PDF, Excel, CSV
 * Filtros de exportação
 * Configurações avançadas
 * Progresso de exportação
 */

import React, { useState } from 'react'
import { 
  Download, 
  FileText, 
  FileSpreadsheet, 
  File, 
  Settings
} from 'lucide-react'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { FormSubmission } from '../../types/form'

interface ExportFormat {
  id: string
  label: string
  description: string
  icon: React.ReactNode
  extension: string
  mimeType: string
}

interface ExportOptionsProps {
  submissions: FormSubmission[]
  onExport: (format: string, options: ExportOptions) => void
  isExporting?: boolean
  exportProgress?: number
  className?: string
  variant?: 'dropdown' | 'modal' | 'inline'
}

interface ExportOptions {
  format: string
  includeResponses: boolean
  includeMetadata: boolean
  includeComments: boolean
  dateRange?: {
    start: string
    end: string
  }
  statusFilter?: string[]
  formFilter?: string[]
  groupBy?: 'form' | 'status' | 'date' | 'none'
  sortBy?: 'date' | 'status' | 'form' | 'submitter'
  sortOrder?: 'asc' | 'desc'
}

const EXPORT_FORMATS: ExportFormat[] = [
  {
    id: 'pdf',
    label: 'PDF',
    description: 'Documento PDF com layout formatado',
    icon: <FileText className="w-5 h-5" />,
    extension: 'pdf',
    mimeType: 'application/pdf'
  },
  {
    id: 'excel',
    label: 'Excel',
    description: 'Planilha Excel (.xlsx)',
    icon: <FileSpreadsheet className="w-5 h-5" />,
    extension: 'xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  },
  {
    id: 'csv',
    label: 'CSV',
    description: 'Arquivo CSV para importação',
    icon: <File className="w-5 h-5" />,
    extension: 'csv',
    mimeType: 'text/csv'
  }
]

// Componente de configurações de exportação
const ExportSettings: React.FC<{
  options: ExportOptions
  onOptionsChange: (options: ExportOptions) => void
  submissions: FormSubmission[]
}> = ({ options, onOptionsChange, submissions }) => {
  const updateOptions = (updates: Partial<ExportOptions>) => {
    onOptionsChange({ ...options, ...updates })
  }

  // Obter opções únicas para filtros
  const uniqueForms = Array.from(new Set(submissions.map(s => s.form?.title).filter((t): t is string => !!t)))
  const uniqueStatuses = Array.from(new Set(submissions.map(s => s.status)))

  return (
    <div className="space-y-6">
      {/* Configurações básicas */}
      <div>
        <h4 className="text-sm font-medium text-japhub-text mb-3">Conteúdo a incluir</h4>
        <div className="space-y-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={options.includeResponses}
              onChange={(e) => updateOptions({ includeResponses: e.target.checked })}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Respostas do formulário</span>
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={options.includeMetadata}
              onChange={(e) => updateOptions({ includeMetadata: e.target.checked })}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Metadados (data, status, etc.)</span>
          </label>
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={options.includeComments}
              onChange={(e) => updateOptions({ includeComments: e.target.checked })}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Comentários e observações</span>
          </label>
        </div>
      </div>

      {/* Filtros */}
      <div>
        <h4 className="text-sm font-medium text-japhub-text mb-3">Filtros</h4>
        <div className="space-y-4">
          {/* Filtro por status */}
          <div>
            <label className="block text-sm text-gray-700 mb-2">Status</label>
            <div className="space-y-2">
              {uniqueStatuses.map(status => (
                <label key={status} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.statusFilter?.includes(status) || false}
                    onChange={(e) => {
                      const current = options.statusFilter || []
                      const updated = e.target.checked
                        ? [...current, status]
                        : current.filter(s => s !== status)
                      updateOptions({ statusFilter: updated })
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700 capitalize">{status}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Filtro por formulário */}
          <div>
            <label className="block text-sm text-gray-700 mb-2">Formulário</label>
            <div className="space-y-2">
              {uniqueForms.map(form => (
                <label key={form} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={options.formFilter?.includes(form) || false}
                    onChange={(e) => {
                      const current = options.formFilter || []
                      const updated = e.target.checked
                        ? [...current, form]
                        : current.filter(f => f !== form)
                      updateOptions({ formFilter: updated })
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">{form}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Organização */}
      <div>
        <h4 className="text-sm font-medium text-japhub-text mb-3">Organização</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-2">Agrupar por</label>
            <select
              value={options.groupBy || 'none'}
              onChange={(e) => updateOptions({ groupBy: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="none">Não agrupar</option>
              <option value="form">Formulário</option>
              <option value="status">Status</option>
              <option value="date">Data</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-2">Ordenar por</label>
            <select
              value={options.sortBy || 'date'}
              onChange={(e) => updateOptions({ sortBy: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date">Data</option>
              <option value="status">Status</option>
              <option value="form">Formulário</option>
              <option value="submitter">Submetido por</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-700 mb-2">Ordem</label>
            <select
              value={options.sortOrder || 'desc'}
              onChange={(e) => updateOptions({ sortOrder: e.target.value as any })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="desc">Decrescente (mais recente primeiro)</option>
              <option value="asc">Crescente (mais antigo primeiro)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente de progresso de exportação
const ExportProgress: React.FC<{
  progress: number
  format: string
  onCancel?: () => void
}> = ({ progress, format, onCancel }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-3">
        <Download className="w-6 h-6 text-blue-500 animate-pulse" />
        <div>
          <h4 className="text-sm font-medium text-japhub-text">
            Exportando para {format.toUpperCase()}
          </h4>
          <p className="text-sm text-gray-600">
            Preparando arquivo...
          </p>
        </div>
      </div>
      
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div 
          className="bg-blue-500 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
      
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-600">{Math.round(progress)}% concluído</span>
        {onCancel && (
          <Button onClick={onCancel} variant="ghost" size="sm">
            Cancelar
          </Button>
        )}
      </div>
    </div>
  )
}

// Componente principal
export const ExportOptions: React.FC<ExportOptionsProps> = ({
  submissions,
  onExport,
  isExporting = false,
  exportProgress = 0,
  className = '',
  variant = 'dropdown'
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedFormat, setSelectedFormat] = useState<string>('pdf')
  const [showSettings, setShowSettings] = useState(false)
  const [options, setOptions] = useState<ExportOptions>({
    format: 'pdf',
    includeResponses: true,
    includeMetadata: true,
    includeComments: false,
    groupBy: 'none',
    sortBy: 'date',
    sortOrder: 'desc'
  })

  const handleExport = () => {
    const exportOptions = { ...options, format: selectedFormat }
    onExport(selectedFormat, exportOptions)
    setIsOpen(false)
  }

  const selectedFormatInfo = EXPORT_FORMATS.find(f => f.id === selectedFormat)

  if (isExporting) {
    return (
      <Card className={`p-6 ${className}`}>
        <ExportProgress 
          progress={exportProgress} 
          format={selectedFormat}
        />
      </Card>
    )
  }

  if (submissions.length === 0) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 text-sm">
          Nenhuma submissão para exportar
        </p>
      </div>
    )
  }

  return (
    <div className={className}>
      {variant === 'dropdown' ? (
        <div className="relative">
          <Button
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Exportar ({submissions.length})</span>
          </Button>

          {isOpen && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setIsOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                <div className="p-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold text-japhub-text mb-4">
                        Exportar Submissões
                      </h3>
                      
                      {/* Seleção de formato */}
                      <div className="space-y-2">
                        {EXPORT_FORMATS.map(format => (
                          <label
                            key={format.id}
                            className={`
                              flex items-center p-3 rounded-lg border cursor-pointer transition-colors
                              ${selectedFormat === format.id 
                                ? 'border-blue-500 bg-blue-50' 
                                : 'border-gray-200 hover:bg-gray-50'
                              }
                            `}
                          >
                            <input
                              type="radio"
                              name="format"
                              value={format.id}
                              checked={selectedFormat === format.id}
                              onChange={(e) => setSelectedFormat(e.target.value)}
                              className="sr-only"
                            />
                            <div className="flex items-center space-x-3">
                              {format.icon}
                              <div>
                                <div className="text-sm font-medium text-japhub-text">
                                  {format.label}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {format.description}
                                </div>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>

                      {/* Botão de configurações */}
                      <Button
                        onClick={() => setShowSettings(!showSettings)}
                        variant="outline"
                        size="sm"
                        className="w-full mt-4"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Configurações Avançadas
                      </Button>

                      {/* Configurações */}
                      {showSettings && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                          <ExportSettings
                            options={options}
                            onOptionsChange={setOptions}
                            submissions={submissions}
                          />
                        </div>
                      )}

                      {/* Botões de ação */}
                      <div className="flex space-x-3 mt-6">
                        <Button
                          onClick={() => setIsOpen(false)}
                          variant="outline"
                          className="flex-1"
                        >
                          Cancelar
                        </Button>
                        <Button
                          onClick={handleExport}
                          className="flex-1"
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Exportar
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : variant === 'modal' ? (
        <div className="space-y-4">
          <Button
            onClick={() => setIsOpen(true)}
            className="flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Exportar ({submissions.length})</span>
          </Button>

          {isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setIsOpen(false)} />
              <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-japhub-text">
                      Exportar Submissões
                    </h3>
                    <Button
                      onClick={() => setIsOpen(false)}
                      variant="ghost"
                      size="sm"
                    >
                      ×
                    </Button>
                  </div>

                  <div className="space-y-6">
                    {/* Seleção de formato */}
                    <div>
                      <h4 className="text-sm font-medium text-japhub-text mb-3">Formato</h4>
                      <div className="grid grid-cols-1 gap-3">
                        {EXPORT_FORMATS.map(format => (
                          <label
                            key={format.id}
                            className={`
                              flex items-center p-4 rounded-lg border cursor-pointer transition-colors
                              ${selectedFormat === format.id 
                                ? 'border-blue-500 bg-blue-50' 
                                : 'border-gray-200 hover:bg-gray-50'
                              }
                            `}
                          >
                            <input
                              type="radio"
                              name="format"
                              value={format.id}
                              checked={selectedFormat === format.id}
                              onChange={(e) => setSelectedFormat(e.target.value)}
                              className="sr-only"
                            />
                            <div className="flex items-center space-x-3">
                              {format.icon}
                              <div>
                                <div className="text-sm font-medium text-japhub-text">
                                  {format.label}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {format.description}
                                </div>
                              </div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Configurações */}
                    <div>
                      <h4 className="text-sm font-medium text-japhub-text mb-3">Configurações</h4>
                      <ExportSettings
                        options={options}
                        onOptionsChange={setOptions}
                        submissions={submissions}
                      />
                    </div>

                    {/* Botões de ação */}
                    <div className="flex space-x-3 pt-4 border-t">
                      <Button
                        onClick={() => setIsOpen(false)}
                        variant="outline"
                        className="flex-1"
                      >
                        Cancelar
                      </Button>
                      <Button
                        onClick={handleExport}
                        className="flex-1"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Exportar
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Variant inline
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-japhub-text">
              Exportar Submissões ({submissions.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {EXPORT_FORMATS.map(format => (
              <div
                key={format.id}
                className={`p-4 cursor-pointer transition-colors rounded-lg border ${
                  selectedFormat === format.id 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => setSelectedFormat(format.id)}
              >
                <div className="flex items-center space-x-3">
                  {format.icon}
                  <div>
                    <div className="text-sm font-medium text-japhub-text">
                      {format.label}
                    </div>
                    <div className="text-xs text-gray-500">
                      {format.description}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <ExportSettings
              options={options}
              onOptionsChange={setOptions}
              submissions={submissions}
            />
          </div>

          <Button
            onClick={handleExport}
            className="w-full"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar para {selectedFormatInfo?.label}
          </Button>
        </div>
      )}
    </div>
  )
}

export default ExportOptions
