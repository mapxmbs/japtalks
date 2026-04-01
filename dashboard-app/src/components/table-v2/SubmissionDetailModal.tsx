/**
 * Modal de detalhes de uma submissão / linha da tabela V2.
 * Mostra dados completos, anexos com thumbnails/download, e permite aprovar/rejeitar + baixar PDF.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  User,
  Calendar,
  Shield,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  FileText,
  Download,
  File as FileIcon,
  Image as ImageIcon,
  Paperclip,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import type { TableColumn, TableRow, TableRole } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'
import { filesApi, type FileMetadata } from '../../services/filesApi'
import { extractFileIds } from '../../utils/fieldMapping'
import { ZoomableImage } from '../ui/ZoomableImage'

interface SubmissionDetailModalProps {
  isOpen: boolean
  onClose: () => void
  row: TableRow | null
  columns: TableColumn[]
  userRole: TableRole
  requiresApproval: boolean
  formTitle?: string
  onApprove?: (rowId: string) => Promise<void>
  onReject?: (rowId: string) => Promise<void>
}

const STATUS_CONFIG: Record<string, { label: string; icon: React.ReactNode; cls: string; bg: string }> = {
  pending: { label: 'Pendente', icon: <Clock className="w-4 h-4" />, cls: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  approved: { label: 'Aprovado', icon: <CheckCircle className="w-4 h-4" />, cls: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  rejected: { label: 'Rejeitado', icon: <XCircle className="w-4 h-4" />, cls: 'text-red-700', bg: 'bg-red-50 border-red-200' },
}

// ─── FileAttachment ──────────────────────────────────────────────────────────

interface FileAttachmentProps {
  fileId: string
  onPreview?: (fileId: string, meta: FileMetadata) => void
}

const FileAttachment: React.FC<FileAttachmentProps> = ({ fileId, onPreview }) => {
  const [meta, setMeta] = useState<FileMetadata | null>(null)
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const m = await filesApi.getFileMetadata(fileId)
        if (cancelled) return
        setMeta(m)
        if (m.mimeType?.startsWith('image/')) {
          try {
            const url = await filesApi.getFileThumbnailUrl(fileId)
            if (!cancelled) setThumbUrl(url)
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [fileId])

  const handleDownload = useCallback(async () => {
    try {
      const blob = await filesApi.downloadFileBlob(fileId)
      filesApi.triggerDownload(blob, meta?.originalName || meta?.filename || 'arquivo')
    } catch { /* ignore */ }
  }, [fileId, meta])

  const formatSize = (bytes?: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-gray-100">
        <div className="w-4 h-4 rounded-full border-2 border-gray-200 border-t-transparent animate-spin" />
        <span className="text-sm text-gray-400">Carregando...</span>
      </div>
    )
  }

  const isImage = meta?.mimeType?.startsWith('image/')
  const isPdf = meta?.mimeType === 'application/pdf'
  const canPreview = isImage || isPdf

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-white border border-gray-200 hover:border-blue-200 transition-colors group">
      <div
        className={`w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 bg-japhub-gray-light border border-gray-100 ${canPreview ? 'cursor-pointer hover:ring-2 hover:ring-blue-200' : ''}`}
        onClick={canPreview && meta ? () => onPreview?.(fileId, meta) : undefined}
      >
        {thumbUrl ? (
          <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
        ) : isPdf ? (
          <FileText className="w-5 h-5 text-red-400" />
        ) : isImage ? (
          <ImageIcon className="w-5 h-5 text-blue-400" />
        ) : (
          <FileIcon className="w-5 h-5 text-gray-400" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-japhub-text truncate">
          {meta?.originalName || fileId.slice(0, 20) + '...'}
        </p>
        {meta?.size != null && meta.size > 0 && (
          <p className="text-sm text-gray-400">{formatSize(meta.size)}</p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {canPreview && meta && (
          <button
            onClick={() => onPreview?.(fileId, meta)}
            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
            title="Visualizar"
          >
            <Eye className="w-4 h-4" />
          </button>
        )}
        <button
          onClick={handleDownload}
          className="p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
          title="Baixar"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}

// ─── FilePreviewOverlay ─────────────────────────────────────────────────────

interface PreviewFile {
  fileId: string
  meta: FileMetadata
}

interface FilePreviewOverlayProps {
  file: PreviewFile
  allFiles: PreviewFile[]
  onClose: () => void
  onNavigate: (fileId: string, meta: FileMetadata) => void
}

const FilePreviewOverlay: React.FC<FilePreviewOverlayProps> = ({ file, allFiles, onClose, onNavigate }) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loadingPreview, setLoadingPreview] = useState(true)
  const [downloading, setDownloading] = useState(false)

  const isImage = file.meta.mimeType?.startsWith('image/')
  const isPdf = file.meta.mimeType === 'application/pdf'

  const currentIndex = allFiles.findIndex((f) => f.fileId === file.fileId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex < allFiles.length - 1

  useEffect(() => {
    let cancelled = false
    let ownedBlobUrl: string | null = null
    setLoadingPreview(true)
    setPreviewUrl(null)

    const load = async () => {
      try {
        let url: string
        // Sempre baixar o arquivo original para o overlay: PDFs precisam do blob
        // e imagens devem exibir em resolução completa (thumbnail é só 256 px)
        const blob = await filesApi.downloadFileBlob(file.fileId)
        if (cancelled) return
        url = URL.createObjectURL(blob)
        ownedBlobUrl = url
        if (!cancelled) setPreviewUrl(url)
      } catch { /* ignore */ }
      if (!cancelled) setLoadingPreview(false)
    }
    load()
    return () => {
      cancelled = true
      if (ownedBlobUrl) URL.revokeObjectURL(ownedBlobUrl)
    }
  }, [file.fileId])

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft' && hasPrev) onNavigate(allFiles[currentIndex - 1].fileId, allFiles[currentIndex - 1].meta)
      if (e.key === 'ArrowRight' && hasNext) onNavigate(allFiles[currentIndex + 1].fileId, allFiles[currentIndex + 1].meta)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose, onNavigate, hasPrev, hasNext, allFiles, currentIndex])

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const blob = await filesApi.downloadFileBlob(file.fileId)
      filesApi.triggerDownload(blob, file.meta.originalName || file.meta.filename || 'arquivo')
    } catch { /* ignore */ }
    setDownloading(false)
  }

  const formatSize = (bytes?: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="fixed inset-0 z-[60] flex flex-col" style={{ animation: 'fadeIn 150ms ease-out' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3 bg-black/50">
        <div className="flex items-center gap-3 min-w-0 text-white">
          {isPdf ? <FileText className="w-5 h-5 text-red-300 flex-shrink-0" /> : <ImageIcon className="w-5 h-5 text-blue-300 flex-shrink-0" />}
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{file.meta.originalName || file.meta.filename}</p>
            <p className="text-sm text-white/60">
              {formatSize(file.meta.size)}
              {allFiles.length > 1 && ` · ${currentIndex + 1} de ${allFiles.length}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-white/15 hover:bg-white/25 rounded-lg transition-colors"
          >
            {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Baixar
          </button>
          <button onClick={onClose} className="p-1.5 text-white/70 hover:text-white hover:bg-white/15 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden p-4">
        {loadingPreview ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="w-10 h-10 text-white/50 animate-spin" />
          </div>
        ) : previewUrl ? (
          isPdf ? (
            <iframe
              src={previewUrl}
              className="mx-auto h-full min-h-0 w-full max-w-4xl flex-1 rounded-lg bg-white"
              title="PDF Preview"
            />
          ) : (
            <ZoomableImage
              src={previewUrl}
              alt={file.meta.originalName || file.meta.filename || ''}
              resetKey={file.fileId}
              variant="dark"
              wrapperClassName="relative flex min-h-0 w-full flex-1 flex-col"
              scrollClassName="min-h-0 w-full flex-1 overflow-auto"
            />
          )
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-white/50">
            <FileIcon className="mx-auto mb-2 h-12 w-12 opacity-50" />
            Não foi possível carregar a pré-visualização
          </div>
        )}

        {/* Navigation arrows */}
        {hasPrev && (
          <button
            onClick={() => onNavigate(allFiles[currentIndex - 1].fileId, allFiles[currentIndex - 1].meta)}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors shadow-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {hasNext && (
          <button
            onClick={() => onNavigate(allFiles[currentIndex + 1].fileId, allFiles[currentIndex + 1].meta)}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 bg-black/40 hover:bg-black/60 text-white rounded-full transition-colors shadow-lg"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

export const SubmissionDetailModal: React.FC<SubmissionDetailModalProps> = ({
  isOpen,
  onClose,
  row,
  columns,
  userRole,
  requiresApproval,
  formTitle,
  onApprove,
  onReject,
}) => {
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [previewFile, setPreviewFile] = useState<PreviewFile | null>(null)
  const [previewableFiles, setPreviewableFiles] = useState<PreviewFile[]>([])
  const canApprove = hasMinRole(userRole, 'editor')

  useEffect(() => {
    if (!isOpen || !row) {
      setPreviewableFiles([])
      setPreviewFile(null)
      return
    }

    let cancelled = false
    const fileColumns = columns.filter((c) => !c.isSystem && (c.type === 'file' || c.type === 'image'))
    const allFileIds: string[] = []
    for (const col of fileColumns) {
      const ids = extractFileIds(row[col.key])
      allFileIds.push(...ids)
    }

    if (allFileIds.length === 0) return

    const loadMeta = async () => {
      const results = await Promise.allSettled(
        allFileIds.map(async (fid) => {
          const meta = await filesApi.getFileMetadata(fid)
          return { fileId: fid, meta }
        })
      )
      if (cancelled) return

      const previewable = results
        .filter((r): r is PromiseFulfilledResult<PreviewFile> => r.status === 'fulfilled')
        .map((r) => r.value)
        .filter((f) => f.meta.mimeType?.startsWith('image/') || f.meta.mimeType === 'application/pdf')

      setPreviewableFiles(previewable)
    }

    loadMeta()
    return () => { cancelled = true }
  }, [isOpen, row, columns])

  const handleOpenPreview = useCallback((fileId: string, meta: FileMetadata) => {
    setPreviewFile({ fileId, meta })
  }, [])

  const handleNavigatePreview = useCallback((fileId: string, meta: FileMetadata) => {
    setPreviewFile({ fileId, meta })
  }, [])

  if (!isOpen || !row) return null

  const status = row['approvalStatus'] || 'pending'
  const statusConfig = STATUS_CONFIG[status] || STATUS_CONFIG.pending
  const submitter = row['submitter.name'] || row['_submitterName'] || row['submitterName'] || 'Desconhecido'
  const submitterEmail = row['submitter.email'] || row['_submitterEmail'] || row['submitterEmail'] || ''
  const submittedAt = row['submittedAt'] || row['_submittedAt'] || row['createdAt']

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

  const handleDownloadPdf = async () => {
    setPdfLoading(true)
    try {
      const { generateSubmissionPdfFromRow } = await import('../../utils/submissionPdf')
      await generateSubmissionPdfFromRow({
        row,
        columns: dataColumns,
        formTitle: formTitle || 'Formulário',
        submitter,
        submitterEmail,
        submittedAt,
        status: requiresApproval ? status : undefined,
      })
    } catch (err: any) {
      if (err?.message?.includes('dynamically imported module') || err?.message?.includes('Failed to fetch')) {
        window.location.reload()
        return
      }
      console.error('Erro ao gerar PDF:', err)
    } finally {
      setPdfLoading(false)
    }
  }

  const formatDate = (val: any) => {
    if (!val) return '—'
    try {
      const d = new Date(val)
      return !isNaN(d.getTime())
        ? d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
        : String(val)
    } catch {
      return String(val)
    }
  }

  const renderValue = (value: any, col: TableColumn) => {
    if (value == null || value === '') return <span className="text-gray-300 italic">Não preenchido</span>

    if (col.type === 'file' || col.type === 'image' || col.type === 'signature') {
      if (col.type === 'signature' && typeof value === 'string') {
        return <span className="text-sm text-green-700 font-medium">Assinado digitalmente</span>
      }
      const fileIds = extractFileIds(value)
      if (fileIds.length === 0) return <span className="text-gray-300 italic">Sem anexo</span>
      return (
        <div className="flex flex-col gap-2">
          {fileIds.map((fid) => (
            <FileAttachment key={fid} fileId={fid} onPreview={handleOpenPreview} />
          ))}
        </div>
      )
    }

    if (col.type === 'checkbox' && Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v: string, i: number) => (
            <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
              {String(v)}
            </span>
          ))}
        </div>
      )
    }

    if (col.type === 'checkbox') {
      if (typeof value === 'string' && value.startsWith('[')) {
        try {
          const arr = JSON.parse(value)
          if (Array.isArray(arr)) {
            return (
              <div className="flex flex-wrap gap-1.5">
                {arr.map((v: string, i: number) => (
                  <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium bg-blue-50 text-blue-700 border border-blue-100">
                    {String(v)}
                  </span>
                ))}
              </div>
            )
          }
        } catch { /* fallthrough */ }
      }
      return <span className="text-sm text-japhub-text">{value === true || value === 'true' ? 'Sim' : 'Não'}</span>
    }

    if ((col.type === 'select' || col.type === 'radio') && col.options?.length) {
      const cc = col.colorConfig?.[String(value)]
      if (cc) {
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-semibold" style={{ backgroundColor: cc.background, color: cc.text }}>
            {String(value)}
          </span>
        )
      }
    }

    if (col.type === 'status') {
      const sc = STATUS_CONFIG[String(value)]
      if (sc) {
        return (
          <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-2.5 py-0.5 rounded-full border ${sc.bg} ${sc.cls}`}>
            {sc.icon} {sc.label}
          </span>
        )
      }
    }

    if (col.type === 'date' || col.type === 'datetime') return <span className="text-sm text-japhub-text">{formatDate(value)}</span>
    if (col.type === 'time') return <span className="text-sm text-japhub-text tabular-nums">{String(value)}</span>

    if (col.type === 'geolocation') {
      if (typeof value === 'object' && value !== null && (value.lat != null || value.lng != null)) {
        return <span className="text-sm text-japhub-text tabular-nums">{Number(value.lat).toFixed(5)}, {Number(value.lng).toFixed(5)}</span>
      }
    }

    if (col.type === 'email') {
      return <a href={`mailto:${value}`} className="text-sm text-blue-600 hover:underline">{String(value)}</a>
    }

    if (col.type === 'url') {
      return <a href={String(value)} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline break-all">{String(value)}</a>
    }

    {
      let repeaterRows: Record<string, any>[] | null = null
      if (col.type === 'repeater' && Array.isArray(value)) {
        repeaterRows = value
      } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null && !Array.isArray(value[0])) {
        repeaterRows = value
      } else if (typeof value === 'string' && value.startsWith('[{')) {
        try { const p = JSON.parse(value); if (Array.isArray(p) && p.length > 0 && typeof p[0] === 'object') repeaterRows = p } catch { /* not JSON */ }
      }
      if (repeaterRows) {
        const nonEmpty = repeaterRows.filter(r => Object.values(r).some(v => v != null && v !== ''))
        if (nonEmpty.length === 0) return <span className="text-gray-300 italic">Não preenchido</span>
        const keys = Object.keys(nonEmpty[0])
        const sfLabelMap: Record<string, string> = {}
        const subFields = col.subFields || []
        subFields.forEach(sf => { sfLabelMap[sf.id] = sf.label })
        return (
          <div className="overflow-x-auto rounded-lg border border-gray-200">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-japhub-gray-light">
                  {keys.map((key) => (
                    <th key={key} className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide border-b border-gray-200">
                      {sfLabelMap[key] || key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {nonEmpty.map((r, i) => (
                  <tr key={i} className="border-b border-gray-100 last:border-0">
                    {keys.map((k, ci) => (
                      <td key={ci} className="px-3 py-2 text-japhub-text">
                        {r[k] != null && r[k] !== '' ? String(r[k]) : <span className="text-gray-300">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
    }

    if (typeof value === 'object') {
      let str: string
      try { str = JSON.stringify(value) } catch { str = '[objeto complexo]' }
      return <span className="text-sm text-japhub-text font-mono break-all">{str}</span>
    }

    const strVal = String(value)
    if (strVal.length > 200) {
      return <p className="text-sm text-japhub-text whitespace-pre-wrap break-words">{strVal}</p>
    }

    return <span className="text-sm text-japhub-text">{strVal}</span>
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        style={{ animation: 'fadeIn 150ms ease-out' }}
        onClick={onClose}
      />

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
              <h2 className="text-base font-semibold text-japhub-text">{formTitle || 'Detalhes da Submissão'}</h2>
              <p className="text-sm text-gray-400 font-mono truncate">#{row.id.slice(0, 8)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={pdfLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-japhub-text bg-japhub-gray-light rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              title="Baixar PDF"
            >
              {pdfLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              PDF
            </button>
            <button
              className="p-2 rounded-lg hover:bg-japhub-gray-light text-gray-400 hover:text-japhub-gray-medium transition-colors"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Meta info */}
        <div className="px-6 py-4 border-b border-gray-100 bg-japhub-gray-light/50">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="flex items-start gap-2.5">
              <User className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Enviado por</p>
                <p className="text-sm font-medium text-japhub-text truncate">{submitter}</p>
                {submitterEmail && <p className="text-sm text-gray-400 truncate">{submitterEmail}</p>}
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Data</p>
                <p className="text-sm text-japhub-text">{formatDate(submittedAt)}</p>
              </div>
            </div>

            {requiresApproval && (
              <div className="flex items-start gap-2.5">
                <Shield className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-0.5">Status</p>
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
          <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-3">
            Respostas
          </p>

          <div className="space-y-3">
            {dataColumns.map((col, idx) => {
              const value = row[col.key]
              const isFile = col.type === 'file' || col.type === 'image'
              const fileIds = isFile ? extractFileIds(value) : []
              const hasAttachment = isFile && fileIds.length > 0

              return (
                <div key={col.id} className="rounded-xl border border-gray-100 overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-japhub-gray-light/70 border-b border-gray-100">
                    <span className="text-sm font-bold text-japhub-gray-medium tabular-nums w-5">{idx + 1}</span>
                    <span className="text-sm font-semibold text-japhub-text">{col.label}</span>
                    {hasAttachment && (
                      <span className="ml-auto flex items-center gap-1 text-sm text-blue-500">
                        <Paperclip className="w-3 h-3" />
                        {fileIds.length} anexo{fileIds.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                  <div className="px-4 py-3 bg-white">
                    {renderValue(value, col)}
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
              {actionLoading === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Rejeitar
            </button>
            <button
              className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors shadow-sm shadow-emerald-200 disabled:opacity-50"
              onClick={() => handleAction('approve')}
              disabled={!!actionLoading}
            >
              {actionLoading === 'approve' ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Aprovar
            </button>
          </div>
        )}
      </div>

      {/* File preview overlay */}
      {previewFile && (
        <FilePreviewOverlay
          file={previewFile}
          allFiles={previewableFiles}
          onClose={() => setPreviewFile(null)}
          onNavigate={handleNavigatePreview}
        />
      )}
    </div>,
    document.body
  )
}
