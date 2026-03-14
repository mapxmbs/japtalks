/**
 * Modal de detalhes de uma submissão / linha da tabela V2.
 * Mostra dados completos, status, submitter, e permite aprovar/rejeitar.
 */

import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  User,
  Calendar,
  Hash,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  FileText,
  Shield,
} from 'lucide-react'
import type { TableColumn, TableRow, TableRole } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'

interface SubmissionDetailModalProps {
  isOpen: boolean
  onClose: () => void
  row: TableRow | null
  columns: TableColumn[]
  userRole: TableRole
  requiresApproval: boolean
  onApprove?: (rowId: string) => Promise<void>
  onReject?: (rowId: string) => Promise<void>
}

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; cls: string; bg: string }> = {
  pending: { label: 'Pendente', icon: <Clock className="w-4 h-4" />, cls: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  approved: { label: 'Aprovado', icon: <CheckCircle className="w-4 h-4" />, cls: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  rejected: { label: 'Rejeitado', icon: <XCircle className="w-4 h-4" />, cls: 'text-red-700', bg: 'bg-red-50 border-red-200' },
}

export const SubmissionDetailModal: React.FC<SubmissionDetailModalProps> = ({
  isOpen,
  onClose,
  row,
  columns,
  userRole,
  requiresApproval,
  onApprove,
  onReject,
}) => {
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null)
  const canApprove = hasMinRole(userRole, 'editor')

  if (!isOpen || !row) return null

  const status = row['_status'] || row['status'] || 'pending'
  const statusConfig = STATUS_CONFIG[status] || STATUS_CONFIG.pending
  const submitter = row['submitter.name'] || row['_submitterName'] || row['submitterName'] || 'Desconhecido'
  const submitterEmail = row['submitter.email'] || row['_submitterEmail'] || row['submitterEmail'] || ''
  const submittedAt = row['submittedAt'] || row['_submittedAt'] || row['createdAt']

  // Colunas de dados (excluir sistema) — inclui colunas ocultas da grade pois o
  // modal de detalhe deve exibir todos os campos da submissão, não apenas os visíveis.
  const dataColumns = columns.filter((c) => !c.isSystem)

  const handleAction = async (action: 'approve' | 'reject') => {
    setActionLoading(action)
    try {
      if (action === 'approve') await onApprove?.(row.id)
      else await onReject?.(row.id)
    } finally {
      setActionLoading(null)
    }
  }

  const formatDate = (val: any) => {
    if (!val) return '—'
    try {
      const d = new Date(val)
      return !isNaN(d.getTime()) ? d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' }) : String(val)
    } catch {
      return String(val)
    }
  }

  const formatValue = (value: any, col: TableColumn) => {
    if (value == null || value === '') return <span className="text-gray-300">—</span>
    if (col.type === 'date') return formatDate(value)
    if (col.type === 'datetime') return formatDate(value)
    if (col.type === 'time') return String(value)
    if (col.type === 'geolocation') {
      if (typeof value === 'object' && value !== null && (value.lat != null || value.lng != null)) {
        return `${Number(value.lat).toFixed(5)}, ${Number(value.lng).toFixed(5)}`
      }
    }
    if (col.type === 'checkbox') return value === true || value === 'true' ? 'Sim' : 'Não'
    if (typeof value === 'object') return JSON.stringify(value)
    return String(value)
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        style={{ animation: 'fadeIn 150ms ease-out' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] flex flex-col overflow-hidden"
        style={{ animation: 'modalIn 200ms ease-out' }}
      >
        <style>{`
          @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
          @keyframes modalIn { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
              <FileText className="w-5 h-5 text-japhub-gray-medium" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-japhub-text">Detalhes da Submissão</h2>
              <p className="text-[12px] text-gray-400 font-mono truncate">{row.id}</p>
            </div>
          </div>
          <button
            className="p-2 rounded-lg hover:bg-japhub-gray-light text-gray-400 hover:text-japhub-gray-medium transition-colors"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Meta info */}
        <div className="px-6 py-4 border-b border-gray-100 bg-japhub-gray-light/50">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {/* Submitter */}
            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Enviado por</p>
                <p className="text-sm font-medium text-japhub-text truncate">{submitter}</p>
                {submitterEmail && (
                  <p className="text-[12px] text-gray-400 truncate">{submitterEmail}</p>
                )}
              </div>
            </div>

            {/* Date */}
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Data</p>
                <p className="text-sm text-japhub-text">{formatDate(submittedAt)}</p>
              </div>
            </div>

            {/* Status */}
            {requiresApproval && (
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Status</p>
                  <span className={`inline-flex items-center gap-1.5 text-sm font-medium px-2.5 py-0.5 rounded-full border ${statusConfig.bg} ${statusConfig.cls}`}>
                    {statusConfig.icon}
                    {statusConfig.label}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Data fields */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <p className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider mb-3">Dados Enviados</p>
          <div className="space-y-2">
            {dataColumns.map((col) => {
              const value = row[col.key]
              return (
                <div key={col.id} className="flex items-start gap-3 px-4 py-3 rounded-xl bg-japhub-gray-light border border-gray-100">
                  <div className="min-w-[120px] max-w-[160px] flex-shrink-0">
                    <p className="text-[12px] font-semibold text-japhub-gray-medium">{col.label}</p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-japhub-text break-words">{formatValue(value, col)}</p>
                  </div>
                </div>
              )
            })}
            {dataColumns.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">Nenhum dado para exibir</p>
            )}
          </div>
        </div>

        {/* Footer: actions */}
        {requiresApproval && canApprove && status === 'pending' && (
          <div className="px-6 py-4 border-t border-gray-100 bg-japhub-gray-light/50 flex items-center justify-end gap-3">
            <button
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
              onClick={() => handleAction('reject')}
              disabled={!!actionLoading}
            >
              {actionLoading === 'reject' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              Rejeitar
            </button>
            <button
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-200 disabled:opacity-50"
              onClick={() => handleAction('approve')}
              disabled={!!actionLoading}
            >
              {actionLoading === 'approve' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle className="w-4 h-4" />
              )}
              Aprovar
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
