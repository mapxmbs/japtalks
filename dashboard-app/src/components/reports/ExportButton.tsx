import React, { useState } from 'react'
import { Download, FileText, FileSpreadsheet, File } from 'lucide-react'

interface ExportButtonProps {
  onExport: (format: 'excel' | 'pdf' | 'csv') => void
}

export const ExportButton: React.FC<ExportButtonProps> = ({ onExport }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const exportOptions = [
    {
      format: 'excel' as const,
      label: 'Excel (.xlsx)',
      icon: FileSpreadsheet,
      description: 'Planilha Excel com formatação'
    },
    {
      format: 'pdf' as const,
      label: 'PDF (.pdf)',
      icon: FileText,
      description: 'Documento PDF para impressão'
    },
    {
      format: 'csv' as const,
      label: 'CSV (.csv)',
      icon: File,
      description: 'Arquivo CSV para importação'
    }
  ]

  const handleExport = async (format: 'excel' | 'pdf' | 'csv') => {
    try {
      setIsExporting(true)
      await onExport(format)
      setIsOpen(false)
    } catch (error) {
      console.error('Erro ao exportar:', error)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isExporting}
        className="btn btn-primary flex items-center space-x-2"
      >
        <Download className="w-4 h-4" />
        <span>{isExporting ? 'Exportando...' : 'Exportar'}</span>
      </button>

      {isOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            <div className="p-4">
              <h3 className="text-sm font-medium text-japhub-black mb-3">
                Escolha o formato de exportação
              </h3>
              <div className="space-y-2">
                {exportOptions.map((option) => {
                  const Icon = option.icon
                  return (
                    <button
                      key={option.format}
                      onClick={() => handleExport(option.format)}
                      disabled={isExporting}
                      className="w-full flex items-start space-x-3 p-3 text-left hover:bg-japhub-gray-light rounded-lg transition-colors disabled:opacity-50"
                    >
                      <Icon className="w-5 h-5 text-gray-400 mt-0.5" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-japhub-black">
                          {option.label}
                        </div>
                        <div className="text-xs text-japhub-gray-medium">
                          {option.description}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
