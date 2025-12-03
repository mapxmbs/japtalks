import React, { useState } from 'react'
import { FileSpreadsheet, FileText, FileJson, Download, Loader2 } from 'lucide-react'
import { Modal } from '../ui/Modal'

interface ExportModalProps {
  isOpen: boolean
  onClose: () => void
  onExport: (format: 'excel' | 'csv' | 'pdf' | 'json') => void
  recordCount: number
  isExporting?: boolean
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  onExport,
  recordCount,
  isExporting = false
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'excel' | 'csv' | 'pdf' | 'json'>('excel')

  const formats = [
    {
      id: 'excel' as const,
      name: 'Excel',
      description: 'Planilha com formatação e estilos',
      icon: FileSpreadsheet,
      extension: '.xlsx',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      recommended: true
    },
    {
      id: 'csv' as const,
      name: 'CSV',
      description: 'Valores separados por vírgula',
      icon: FileText,
      extension: '.csv',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      recommended: false
    },
    {
      id: 'pdf' as const,
      name: 'PDF',
      description: 'Documento portátil formatado',
      icon: FileText,
      extension: '.pdf',
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      recommended: false
    },
    {
      id: 'json' as const,
      name: 'JSON',
      description: 'Dados estruturados para APIs',
      icon: FileJson,
      extension: '.json',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200',
      recommended: false
    }
  ]

  const handleExport = () => {
    onExport(selectedFormat)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Exportar Dados"
      size="lg"
      showCloseButton={!isExporting}
    >
      <div className="space-y-6">
        <p className="text-sm text-gray-500 -mt-2">
          Selecione o formato desejado para exportar {recordCount} registro(s)
        </p>

        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {formats.map((format) => {
              const Icon = format.icon
              const isSelected = selectedFormat === format.id
              
              return (
                <button
                  key={format.id}
                  onClick={() => setSelectedFormat(format.id)}
                  disabled={isExporting}
                  className={`relative p-4 rounded-lg border-2 text-left transition-all ${
                    isSelected
                      ? `${format.borderColor} ${format.bgColor} shadow-md`
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {format.recommended && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                      Recomendado
                    </span>
                  )}
                  
                  <div className="flex items-start space-x-3">
                    <div className={`flex-shrink-0 ${format.color}`}>
                      <Icon className="w-8 h-8" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <h4 className="text-base font-semibold text-gray-900">
                          {format.name}
                        </h4>
                        <span className="text-xs font-mono text-gray-500">
                          {format.extension}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-gray-600">
                        {format.description}
                      </p>
                    </div>
                    
                    {isSelected && (
                      <div className="flex-shrink-0">
                        <div className={`w-6 h-6 rounded-full ${format.bgColor} ${format.color} flex items-center justify-center`}>
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-blue-800">
                Informações sobre a exportação
              </h3>
              <div className="mt-2 text-sm text-blue-700">
                <ul className="list-disc list-inside space-y-1">
                  <li>Apenas colunas visíveis serão exportadas</li>
                  <li>O arquivo incluirá todos os dados filtrados</li>
                  <li>Dados sensíveis devem ser tratados com cuidado</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-600">
            Formato selecionado: <span className="font-semibold">
              {formats.find(f => f.id === selectedFormat)?.name}
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              disabled={isExporting}
              className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Exportando...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Exportar
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

