import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
import { Download, FileText, FileSpreadsheet, File } from 'lucide-react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'

interface ExportButtonProps {
  onExport: (format: 'excel' | 'pdf' | 'csv') => void
}

export const ExportButton: React.FC<ExportButtonProps> = ({ onExport }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [pos, setPos] = useState({ top: 0, right: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    if (!isOpen) return
    const handler = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        btnRef.current && !btnRef.current.contains(target) &&
        menuRef.current && !menuRef.current.contains(target)
      ) setIsOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen])

  useEffect(() => {
    if (isOpen && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right })
    }
  }, [isOpen])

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
    <div>
      <button
        ref={btnRef}
        onClick={() => setIsOpen(!isOpen)}
        disabled={isExporting}
        className={clsx(DesignTokens.button.primary)}
      >
        <Download className="w-4 h-4" />
        <span>{isExporting ? 'Exportando...' : 'Exportar'}</span>
      </button>

      {isOpen && ReactDOM.createPortal(
        <div
          ref={menuRef}
          className="fixed w-64 bg-white rounded-xl shadow-2xl"
          style={{ top: pos.top, right: pos.right, zIndex: 9999 }}
        >
          <div className="p-4">
            <h3 className="text-sm font-medium text-japhub-text mb-3">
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
                      <div className="text-sm font-medium text-japhub-text">
                        {option.label}
                      </div>
                      <div className="text-sm text-japhub-gray-medium">
                        {option.description}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
