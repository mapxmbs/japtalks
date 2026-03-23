/**
 * DataGridV2 - Componente core da tabela V2 (estilo planilha / Jotform)
 * Virtualização, seleção de células, teclado, clipboard, fill handle.
 * Design refinado com hover states, transições e responsividade.
 */

import React, { useRef, useState, useCallback, useMemo, useEffect, useLayoutEffect, useImperativeHandle, forwardRef } from 'react'
import { createPortal } from 'react-dom'
import { useVirtualizer } from '@tanstack/react-virtual'
import type {
  TableColumn,
  TableRow,
  CellPosition,
  SortState,
  ColumnFilter,
  DataGridV2Config,
  TableRole,
} from '@japhub/shared'
import { cellKey, DEFAULT_GRID_CONFIG, hasMinRole } from '@japhub/shared'
import { useGridSelection } from './hooks/useGridSelection'
import { useGridKeyboard } from './hooks/useGridKeyboard'
import { useGridClipboard } from './hooks/useGridClipboard'
import { useGridFillHandle } from './hooks/useGridFillHandle'
import {
  ArrowUp,
  ArrowDown,
  Plus,
  ChevronDown,
  Table2,
  Expand,
  Lock,
  FileText,
  Image as ImageIcon,
  File as FileIcon,
  Download,
  Trash2,
  Type,
  Hash,
  Calendar,
  ChevronDownCircle,
  Mail,
  AlignLeft,
  Phone,
  CreditCard,
  MapPin,
  Link,
  CheckSquare,
  CircleDot,
  Pen,
  Star,
  Activity,
  MoreVertical,
} from 'lucide-react'
import { filesApi } from '../../services/filesApi'
import { extractFileIds } from '../../utils/fieldMapping'

function formatFileSize(bytes?: number) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const COLUMN_TYPE_ICON: Record<string, React.FC<{ className?: string }>> = {
  text: Type,
  number: Hash,
  date: Calendar,
  datetime: Calendar,
  time: Activity,
  select: ChevronDownCircle,
  email: Mail,
  textarea: AlignLeft,
  phone: Phone,
  cpf: CreditCard,
  cnpj: CreditCard,
  cep: MapPin,
  url: Link,
  checkbox: CheckSquare,
  radio: CircleDot,
  file: FileIcon,
  signature: Pen,
  table: Table2,
  rating: Star,
  geolocation: MapPin,
  address: MapPin,
  status: Activity,
  image: ImageIcon,
}

// ============================================================================
// Constants
// ============================================================================

const ROW_NUM_WIDTH = 72
const MIN_COL_WIDTH = 60
const DEFAULT_COL_WIDTH = 180

/** Paleta automática para opções sem colorConfig definido */
// Paleta estilo JotForm/Airtable: cores mais vibrantes (nível 200 do Tailwind)
// Mesma paleta e ordem do COLOR_PRESETS do GridPropertiesPanel
const OPTION_COLORS: { background: string; text: string }[] = [
  { background: '#e2e8f0', text: '#475569' }, // cinza
  { background: '#fecaca', text: '#dc2626' }, // vermelho
  { background: '#fed7aa', text: '#ea580c' }, // laranja
  { background: '#fef08a', text: '#a16207' }, // amarelo
  { background: '#bbf7d0', text: '#15803d' }, // verde
  { background: '#99f6e4', text: '#0f766e' }, // teal
  { background: '#bfdbfe', text: '#1d4ed8' }, // azul
  { background: '#c7d2fe', text: '#4338ca' }, // índigo
  { background: '#e9d5ff', text: '#7e22ce' }, // roxo
  { background: '#fbcfe8', text: '#be185d' }, // rosa
]

// ============================================================================
// Props
// ============================================================================

export interface DataGridV2Props {
  columns: TableColumn[]
  rows: TableRow[]
  userRole: TableRole
  config?: Partial<DataGridV2Config>
  onCellChange?: (rowId: string, columnKey: string, value: any) => void
  onInsertRow?: () => void
  onContextMenu?: (e: React.MouseEvent, target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }) => void
  onColumnSelect?: (columnId: string, anchorRect?: { x: number; y: number; bottom: number }) => void
  onColumnResize?: (columnId: string, width: number) => void
  /** Callback para reordenar colunas via drag & drop (recebe id da coluna arrastada e id da coluna destino) */
  onColumnReorder?: (sourceColumnId: string, targetColumnId: string) => void
  /** Callback quando seleção muda (retorna Set de rowIds selecionados) */
  onSelectionChange?: (selectedRowIds: Set<string>) => void
  /** Callback quando clica na linha (para abrir detalhes) */
  onRowClick?: (rowId: string) => void
  searchText?: string
  filters?: ColumnFilter[]
  /** Ordenação múltipla — índice 0 = maior prioridade */
  sorts?: SortState[]
  onSortsChange?: (sorts: SortState[]) => void
  /** Suprime o ExpandedTextPortal quando algum overlay/modal está aberto */
  overlayActive?: boolean
  /** Progressive loading: indica que dados ainda estão sendo carregados em background */
  isLoadingMore?: boolean
  /** Progressive loading: total de linhas no servidor */
  totalServerCount?: number
  /** Progressive loading: todos os dados já foram carregados */
  isFullyLoaded?: boolean
}

// ============================================================================
// Imperative handle
// ============================================================================

export interface DataGridV2Handle {
  copySelection: () => void
  pasteSelection: () => void
  clearSelection: () => void
  /** Retorna as linhas após aplicação de filtros, busca e ordenação (para Export CSV correto) */
  getProcessedRows: () => TableRow[]
}

// ============================================================================
// FileCellDisplay — thumbnails assíncronos + popover para download/delete
// ============================================================================

interface FileThumbnailItem {
  id: string
  url?: string
  mimeType?: string
  originalName?: string
  size?: number
  loading: boolean
  error?: boolean
}

interface FileCellDisplayProps {
  value: any
  rowId?: string
  columnKey?: string
  onCellChange?: (rowId: string, key: string, value: any) => void
  canEdit?: boolean
}

const FilePopover = React.memo<{
  files: FileThumbnailItem[]
  anchorRect: { top: number; left: number; bottom: number; width: number }
  onClose: () => void
  onDownload: (fileId: string) => void
  onDelete?: (fileId: string) => void
}>(({ files, anchorRect, onClose, onDownload, onDelete }) => {
  useEffect(() => {
    let active = false
    const raf = requestAnimationFrame(() => { active = true })
    const handleDown = (e: MouseEvent) => {
      if (!active) return
      if (!(e.target as Element).closest?.('[data-file-popover]')) onClose()
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  const spaceBelow = window.innerHeight - anchorRect.bottom
  const openAbove = spaceBelow < 240 && anchorRect.top > 240
  const top = openAbove ? undefined : anchorRect.bottom + 4
  const bottom = openAbove ? window.innerHeight - anchorRect.top + 4 : undefined

  return createPortal(
    <div
      data-file-popover
      className="fixed bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-300/30 z-[10001] w-80"
      style={{ top, bottom, left: anchorRect.left }}
    >
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
        <span className="text-sm font-semibold text-japhub-text">
          Anexos ({files.length})
        </span>
      </div>

      <div className="max-h-60 overflow-y-auto p-1.5">
        {files.map((f) => (
          <div
            key={f.id}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-japhub-gray-light transition-colors group"
          >
            <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 bg-japhub-gray-light border border-gray-200">
              {f.loading ? (
                <div className="w-4 h-4 rounded-full border-2 border-gray-200 border-t-transparent animate-spin" />
              ) : f.url ? (
                <img src={f.url} alt="" className="w-full h-full object-cover" />
              ) : f.mimeType === 'application/pdf' ? (
                <FileText className="w-5 h-5 text-red-400" />
              ) : f.mimeType?.startsWith('image/') ? (
                <ImageIcon className="w-5 h-5 text-blue-400" />
              ) : (
                <FileIcon className="w-5 h-5 text-gray-400" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm text-japhub-text font-medium truncate">
                {f.originalName || f.id.slice(0, 16) + '...'}
              </p>
              {f.size != null && f.size > 0 && (
                <p className="text-[11px] text-gray-400">{formatFileSize(f.size)}</p>
              )}
            </div>

            <button
              onClick={(e) => { e.stopPropagation(); onDownload(f.id) }}
              className="p-1.5 rounded-md bg-green-50 text-green-600 hover:bg-green-100 transition-colors flex-shrink-0"
              title="Baixar"
            >
              <Download className="w-4 h-4" />
            </button>
            {onDelete && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(f.id) }}
                className="p-1.5 rounded-md bg-japhub-gray-light text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors flex-shrink-0"
                title="Excluir"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
})
FilePopover.displayName = 'FilePopover'

const FileCellDisplay = React.memo<FileCellDisplayProps>(({ value, rowId, columnKey, onCellChange, canEdit }) => {
  const [thumbnails, setThumbnails] = useState<FileThumbnailItem[]>([])
  const [showPopover, setShowPopover] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const fileIds = useMemo(() => extractFileIds(value), [value])

  useEffect(() => {
    if (fileIds.length === 0) {
      setThumbnails([])
      return
    }

    let cancelled = false
    setThumbnails(fileIds.map(id => ({ id, loading: true })))

    const load = async () => {
      const results = await Promise.allSettled(
        fileIds.map(async (id) => {
          const meta = await filesApi.getFileMetadata(id)
          let url: string | undefined
          if (meta.mimeType?.startsWith('image/')) {
            try { url = await filesApi.getFileThumbnailUrl(id) } catch { /* ignore */ }
          }
          return { id, url, mimeType: meta.mimeType, originalName: meta.originalName, size: meta.size }
        })
      )

      if (cancelled) return

      setThumbnails(results.map((r, i) =>
        r.status === 'fulfilled'
          ? { ...r.value, loading: false }
          : { id: fileIds[i], loading: false, error: true }
      ))
    }

    load()
    return () => { cancelled = true }
  }, [fileIds])

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    if (fileIds.length > 0) setShowPopover(prev => !prev)
  }, [fileIds.length])

  const handleClose = useCallback(() => setShowPopover(false), [])

  const handleDownload = useCallback(async (fileId: string) => {
    try {
      const meta = await filesApi.getFileMetadata(fileId)
      const blob = await filesApi.downloadFileBlob(fileId)
      filesApi.triggerDownload(blob, meta.originalName || meta.filename)
    } catch { /* ignore */ }
  }, [])

  const handleDelete = useCallback((fileId: string) => {
    if (!rowId || !columnKey || !onCellChange) return
    if (!window.confirm('Remover este anexo?')) return

    const ids = extractFileIds(value)
    const remaining = ids.filter(id => id !== fileId)

    if (Array.isArray(value)) {
      const filtered = value.filter((v: any) => {
        if (typeof v === 'string') return v !== fileId
        if (v && typeof v === 'object' && v.id) return v.id !== fileId
        return true
      })
      onCellChange(rowId, columnKey, filtered.length === 0 ? '' : filtered.length === 1 ? filtered[0] : filtered)
    } else {
      onCellChange(rowId, columnKey, '')
    }

    setThumbnails(prev => prev.filter(t => t.id !== fileId))
    if (remaining.length === 0) setShowPopover(false)
  }, [value, rowId, columnKey, onCellChange])

  const anchorRect = useMemo(() => {
    if (!showPopover || !anchorRef.current) return null
    const r = anchorRef.current.getBoundingClientRect()
    return { top: r.top, left: r.left, bottom: r.bottom, width: r.width }
  }, [showPopover])

  if (fileIds.length === 0) {
    return <span className="text-japhub-gray-medium text-[13px] select-none">—</span>
  }

  return (
    <>
      <div
        ref={anchorRef}
        className="flex items-center gap-1 cursor-pointer"
        onClick={handleClick}
      >
        {thumbnails.slice(0, 4).map((t) => (
          <div
            key={t.id}
            className="w-7 h-7 rounded-md overflow-hidden flex items-center justify-center flex-shrink-0 bg-japhub-gray-light border border-gray-200 hover:border-blue-300 transition-colors"
            title={t.originalName}
          >
            {t.loading ? (
              <div className="w-3 h-3 rounded-full border-2 border-gray-200 border-t-transparent animate-spin" />
            ) : t.error ? (
              <FileIcon className="w-3.5 h-3.5 text-gray-300" />
            ) : t.url ? (
              <img src={t.url} alt="" className="w-full h-full object-cover" />
            ) : t.mimeType === 'application/pdf' ? (
              <FileText className="w-3.5 h-3.5 text-red-400" />
            ) : t.mimeType?.startsWith('image/') ? (
              <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
            ) : (
              <FileIcon className="w-3.5 h-3.5 text-gray-400" />
            )}
          </div>
        ))}
        {thumbnails.length > 4 && (
          <span className="text-[10px] text-gray-400 font-medium">+{thumbnails.length - 4}</span>
        )}
      </div>

      {showPopover && anchorRect && (
        <FilePopover
          files={thumbnails}
          anchorRect={anchorRect}
          onClose={handleClose}
          onDownload={handleDownload}
          onDelete={canEdit && rowId && columnKey && onCellChange ? handleDelete : undefined}
        />
      )}
    </>
  )
})
FileCellDisplay.displayName = 'FileCellDisplay'

// ============================================================================
// CellDisplay — memoizado: não re-renderiza quando editValue muda em outra célula
// ============================================================================

interface CellDisplayProps {
  value: any
  col: TableColumn
  isExpanded?: boolean
}

const CellDisplay = React.memo<CellDisplayProps>(({ value, col, isExpanded }) => {
  const isSelectLike = (col.type === 'select' || col.type === 'radio') && col.options && col.options.length > 0

  if (value == null || value === '') {
    if (isSelectLike) {
      return (
        <span className="inline-flex items-center gap-0.5 text-[12px] text-japhub-gray-medium select-none">
          Selecionar
          <ChevronDown className="w-3 h-3" />
        </span>
      )
    }
    return <span className="text-japhub-gray-medium text-[13px] select-none">—</span>
  }

  if (col.type === 'status') {
    const statusMap: Record<string, { label: string; bg: string; text: string; border: string }> = {
      pending:  { label: 'Pendente',  bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
      approved: { label: 'Aprovado',  bg: '#d1fae5', text: '#065f46', border: '#a7f3d0' },
      rejected: { label: 'Rejeitado', bg: '#fee2e2', text: '#991b1b', border: '#fecaca' },
    }
    const s = statusMap[String(value)] || { label: String(value), bg: '#f3f4f6', text: '#374151', border: '#e5e7eb' }
    if (col.colorConfig?.[String(value)]) {
      const cc = col.colorConfig[String(value)]
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
          style={{ backgroundColor: cc.background, color: cc.text }}>
          {s.label}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
        style={{ backgroundColor: s.bg, color: s.text }}>
        {s.label}
      </span>
    )
  }

  if (col.type === 'date') {
    const d = new Date(String(value))
    if (isNaN(d.getTime())) return <span className="text-[13px] text-japhub-gray-medium">{String(value)}</span>
    const formatted = d.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric', year: 'numeric' })
    return <span className="text-[13px] text-japhub-gray-medium tabular-nums">{formatted}</span>
  }

  if (col.type === 'datetime') {
    const d = new Date(String(value))
    if (isNaN(d.getTime())) return <span className="text-[13px] text-japhub-gray-medium">{String(value)}</span>
    const formatted = d.toLocaleDateString('pt-BR', { month: 'short', day: 'numeric', year: 'numeric' })
    return <span className="text-[13px] text-japhub-gray-medium tabular-nums">{formatted}</span>
  }

  if (col.type === 'time') {
    return <span className="text-[13px] text-japhub-text tabular-nums">{String(value)}</span>
  }

  if (col.type === 'geolocation') {
    if (typeof value === 'object' && value !== null && (value.lat != null || value.lng != null)) {
      return (
        <span className="text-[13px] text-japhub-text tabular-nums flex items-center gap-1">
          <MapPin className="w-3 h-3 text-gray-400 flex-shrink-0" />
          {Number(value.lat).toFixed(5)}, {Number(value.lng).toFixed(5)}
        </span>
      )
    }
    return <span className="text-[13px] text-japhub-text">{String(value)}</span>
  }

  if (col.type === 'checkbox') {
    const arr = Array.isArray(value) ? value : (typeof value === 'string' && value.startsWith('[') ? (() => { try { return JSON.parse(value) } catch { return null } })() : null)
    if (arr && Array.isArray(arr) && arr.length > 0) {
      const maxVisible = isExpanded ? arr.length : 2
      const visible = arr.slice(0, maxVisible)
      const remaining = arr.length - maxVisible
      return (
        <div className={`flex ${isExpanded ? 'flex-wrap' : 'flex-nowrap overflow-hidden'} gap-1 items-center`}>
          {visible.map((v: string, i: number) => {
            const optIdx = col.options?.indexOf(v) ?? i
            const auto = OPTION_COLORS[optIdx % OPTION_COLORS.length]
            const style = col.colorConfig?.[v]
              ? { backgroundColor: col.colorConfig[v].background, color: col.colorConfig[v].text }
              : { backgroundColor: auto.background, color: auto.text }
            return (
              <span key={i} className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${isExpanded ? '' : 'truncate max-w-[140px]'} whitespace-nowrap`} style={style}>
                {String(v)}
              </span>
            )
          })}
          {remaining > 0 && (
            <span className="text-[10px] text-japhub-gray-medium font-medium whitespace-nowrap flex-shrink-0">+{remaining}</span>
          )}
        </div>
      )
    }
    if (arr && Array.isArray(arr) && arr.length === 0) {
      return <span className="text-japhub-gray-medium text-[13px] select-none">—</span>
    }
    if (col.options && col.options.length > 0 && (value == null || value === '' || value === false || value === 'false')) {
      return (
        <span className="inline-flex items-center gap-0.5 text-[12px] text-japhub-gray-medium select-none">
          Selecionar
          <ChevronDown className="w-3 h-3" />
        </span>
      )
    }
    return (
      <div className="flex items-center justify-center w-full">
        <input type="checkbox" readOnly
          checked={value === true || value === 'true'}
          className="w-4 h-4 rounded border-gray-200 text-japhub-text pointer-events-none"
        />
      </div>
    )
  }

  if (col.options && col.options.length > 0) {
    if (col.colorConfig?.[String(value)]) {
      const cc = col.colorConfig[String(value)]
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
          style={{ backgroundColor: cc.background, color: cc.text }}>
          {String(value)}
        </span>
      )
    }
    const optIdx = col.options.indexOf(String(value))
    if (optIdx !== -1) {
      const auto = OPTION_COLORS[optIdx % OPTION_COLORS.length]
      return (
        <span
          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap"
          style={{ backgroundColor: auto.background, color: auto.text }}
        >
          {String(value)}
        </span>
      )
    }
  }

  {
    let repeaterRows: Record<string, any>[] | null = null
    if ((col.type as string) === 'repeater' && Array.isArray(value)) {
      repeaterRows = value
    } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === 'object' && value[0] !== null && !Array.isArray(value[0])) {
      repeaterRows = value
    } else if (typeof value === 'string' && value.startsWith('[{')) {
      try { const parsed = JSON.parse(value); if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') repeaterRows = parsed } catch { /* not JSON */ }
    }
    if (repeaterRows) {
      const nonEmpty = repeaterRows.filter(r => Object.values(r).some(v => v != null && v !== ''))
      const count = nonEmpty.length
      if (count === 0) return <span className="text-japhub-gray-medium text-[13px] select-none">—</span>
      const firstRow = nonEmpty[0]
      const firstValues = Object.values(firstRow).filter(v => v != null && v !== '')
      const preview = firstValues.slice(0, 3).join(' · ')
      return (
        <span className={`text-[13px] text-japhub-text block ${isExpanded ? 'break-words' : 'truncate'}`} title={`${count} ${count === 1 ? 'item' : 'itens'}`}>
          {count === 1 ? preview : `${preview} (+${count - 1})`}
        </span>
      )
    }
  }

  return (
    <span className={`text-[13px] text-japhub-text block ${isExpanded ? 'break-words' : 'truncate'}`}>
      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
    </span>
  )
})
CellDisplay.displayName = 'CellDisplay'

// ============================================================================
// SelectEditor — dropdown customizado para colunas com opções (select / radio)
// Usa portal para escapar do overflow-hidden da célula.
// ============================================================================

interface SelectEditorProps {
  col: TableColumn
  rowId: string
  editValue: string
  onDirectChange: (rowId: string, key: string, value: any) => void
  onCancel: () => void
}

function getOptionStyle(col: TableColumn, opt: string): { background: string; color: string } {
  if (col.colorConfig?.[opt]) {
    const cc = col.colorConfig[opt]
    return { background: cc.background, color: cc.text }
  }
  const idx = col.options?.indexOf(opt) ?? -1
  if (idx !== -1) {
    const auto = OPTION_COLORS[idx % OPTION_COLORS.length]
    return { background: auto.background, color: auto.text }
  }
  return { background: '#f3f4f6', color: '#374151' }
}

const SelectEditor = React.memo<SelectEditorProps>(({ col, rowId, editValue, onDirectChange, onCancel }) => {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      setDropdownPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
  }, [])

  useEffect(() => {
    // Atrasa a ativação para não capturar o mesmo mousedown que causou a montagem.
    // O React 18 pode executar useEffect sincronamente durante flush de eventos discretos,
    // fazendo o handler de "clique fora" disparar no mesmo evento que abriu o editor.
    let active = false
    const raf = requestAnimationFrame(() => { active = true })

    const handleDown = (e: MouseEvent) => {
      if (!active) return
      if (!(e.target as Element).closest?.('[data-select-editor]')) onCancel()
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onCancel])

  const triggerStyle = editValue
    ? getOptionStyle(col, editValue)
    : { background: '#f3f4f6', color: '#9ca3af' }

  return (
    <>
      {/* Badge visível na célula */}
      <span
        ref={triggerRef}
        data-select-editor
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer"
        style={{ backgroundColor: triggerStyle.background, color: triggerStyle.color }}
      >
        {editValue || 'Selecionar'}
        <ChevronDown className="w-2.5 h-2.5 opacity-60 flex-shrink-0" />
      </span>

      {/* Dropdown via portal */}
      {dropdownPos && createPortal(
        <div
          data-select-editor
          className="fixed bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-300/30 py-1.5 px-1.5 z-[10001] overflow-hidden"
          style={{ top: dropdownPos.top, left: dropdownPos.left, minWidth: Math.max(dropdownPos.width, 160) }}
        >
          {/* Limpar valor */}
          <button
            className="w-full flex items-center px-3 py-1.5 text-[12px] text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg transition-colors"
            onClick={() => { onDirectChange(rowId, col.key, ''); onCancel() }}
          >
            — Limpar
          </button>
          <div className="border-t border-gray-100 my-1" />

          {col.options!.map((opt) => {
            const s = getOptionStyle(col, opt)
            const isActive = opt === editValue
            return (
              <button
                key={opt}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-japhub-gray-light transition-colors"
                onClick={() => { onDirectChange(rowId, col.key, opt); onCancel() }}
              >
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                  style={{ backgroundColor: s.background, color: s.color }}
                >
                  {opt}
                </span>
                {isActive && (
                  <svg className="ml-auto w-3.5 h-3.5 text-japhub-text flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>,
        document.body
      )}
    </>
  )
})
SelectEditor.displayName = 'SelectEditor'

// ============================================================================
// MultiCheckboxEditor — dropdown multi-select para campos checkbox com opções
// ============================================================================

interface MultiCheckboxEditorProps {
  col: TableColumn
  rowId: string
  currentValue: any
  onDirectChange: (rowId: string, key: string, value: any) => void
  onCancel: () => void
}

const MultiCheckboxEditor = React.memo<MultiCheckboxEditorProps>(({ col, rowId, currentValue, onDirectChange, onCancel }) => {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const [dropdownPos, setDropdownPos] = useState<{ top: number; left: number; width: number } | null>(null)

  const selected = useMemo<string[]>(() => {
    if (Array.isArray(currentValue)) return currentValue
    if (typeof currentValue === 'string' && currentValue.startsWith('[')) {
      try { return JSON.parse(currentValue) } catch { return [] }
    }
    return []
  }, [currentValue])

  useLayoutEffect(() => {
    if (triggerRef.current) {
      const r = triggerRef.current.getBoundingClientRect()
      setDropdownPos({ top: r.bottom + 4, left: r.left, width: r.width })
    }
  }, [])

  useEffect(() => {
    let active = false
    const raf = requestAnimationFrame(() => { active = true })
    const handleDown = (e: MouseEvent) => {
      if (!active) return
      if (!(e.target as Element).closest?.('[data-multi-checkbox-editor]')) onCancel()
    }
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('mousedown', handleDown)
    document.addEventListener('keydown', handleKey)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', handleDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onCancel])

  const toggleOption = useCallback((opt: string) => {
    const next = selected.includes(opt) ? selected.filter(v => v !== opt) : [...selected, opt]
    onDirectChange(rowId, col.key, next)
  }, [selected, rowId, col.key, onDirectChange])

  const clearAll = useCallback(() => {
    onDirectChange(rowId, col.key, [])
    onCancel()
  }, [rowId, col.key, onDirectChange, onCancel])

  return (
    <>
      <span
        ref={triggerRef}
        data-multi-checkbox-editor
        className="inline-flex items-center gap-1 text-[12px] text-japhub-text cursor-pointer select-none"
      >
        {selected.length > 0 ? (
          <>
            <CheckSquare className="w-3 h-3 text-gray-400 flex-shrink-0" />
            <span className="font-medium">{selected.length}</span>
            <span className="text-japhub-gray-medium">selecionado{selected.length > 1 ? 's' : ''}</span>
          </>
        ) : (
          <span className="text-japhub-gray-medium">Selecionar</span>
        )}
        <ChevronDown className="w-2.5 h-2.5 opacity-60 flex-shrink-0" />
      </span>

      {dropdownPos && createPortal(
        <div
          data-multi-checkbox-editor
          className="fixed bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-300/30 py-1.5 px-1.5 z-[10001] max-h-[320px] overflow-y-auto"
          style={{ top: dropdownPos.top, left: dropdownPos.left, minWidth: Math.max(dropdownPos.width, 240) }}
        >
          <button
            className="w-full flex items-center px-3 py-1.5 text-[12px] text-japhub-gray-dark hover:bg-japhub-gray-light rounded-lg transition-colors"
            onClick={clearAll}
          >
            — Limpar tudo
          </button>
          <div className="border-t border-gray-100 my-1" />

          {col.options!.map((opt) => {
            const isChecked = selected.includes(opt)
            const optIdx = col.options!.indexOf(opt)
            const auto = OPTION_COLORS[optIdx % OPTION_COLORS.length]
            const style = col.colorConfig?.[opt]
              ? { backgroundColor: col.colorConfig[opt].background, color: col.colorConfig[opt].text }
              : { backgroundColor: auto.background, color: auto.text }
            return (
              <button
                key={opt}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-japhub-gray-light transition-colors"
                onClick={() => toggleOption(opt)}
              >
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${isChecked ? 'bg-japhub-text border-japhub-text' : 'border-gray-300 bg-white'}`}>
                  {isChecked && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold truncate"
                  style={style}
                >
                  {opt}
                </span>
              </button>
            )
          })}
        </div>,
        document.body
      )}
    </>
  )
})
MultiCheckboxEditor.displayName = 'MultiCheckboxEditor'

// ============================================================================
// ExpandedTextPortal — exibe o texto completo da célula via portal (position:fixed)
// escapando todos os stacking contexts da tabela.
// ============================================================================

const ExpandedTextPortal = React.memo<{ children: React.ReactNode; onClick?: () => void }>(({ children, onClick }) => {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [rect, setRect] = useState<{
    top: number; left: number; height: number; width: number; maxWidth: number
  } | null>(null)
  const [visible, setVisible] = useState(true)

  const measure = useCallback(() => {
    if (!anchorRef.current) return
    let el: HTMLElement | null = anchorRef.current
    while (el && !el.hasAttribute('data-cell-container')) el = el.parentElement
    if (!el) return

    const r = el.getBoundingClientRect()

    // Find the scroll container to check if the cell is clipped by the header
    let scrollContainer: HTMLElement | null = el.parentElement
    while (scrollContainer && !scrollContainer.hasAttribute('data-grid-scroll')) {
      scrollContainer = scrollContainer.parentElement
    }

    if (scrollContainer) {
      const scrollRect = scrollContainer.getBoundingClientRect()
      // Cell is scrolled behind the header or below the viewport
      if (r.top < scrollRect.top || r.bottom > scrollRect.bottom + 2) {
        setVisible(false)
        return
      }
    }

    setVisible(true)
    const maxWidth = Math.min(600, window.innerWidth - r.left - 16)
    setRect(prev =>
      prev?.top === r.top && prev?.left === r.left && prev?.height === r.height
        && prev?.width === r.width && prev?.maxWidth === maxWidth
        ? prev
        : { top: r.top, left: r.left, height: r.height, width: r.width, maxWidth }
    )
  }, [])

  useLayoutEffect(() => {
    measure()
    const scrollables: EventTarget[] = [window]
    const resizeTargets: Element[] = []
    let el: HTMLElement | null = anchorRef.current?.parentElement ?? null
    while (el) {
      const s = getComputedStyle(el)
      if (/auto|scroll/.test(s.overflow + s.overflowX + s.overflowY)) scrollables.push(el)
      resizeTargets.push(el)
      el = el.parentElement
    }
    scrollables.forEach(t => t.addEventListener('scroll', measure, { passive: true } as EventListenerOptions))
    window.addEventListener('resize', measure)

    const ro = new ResizeObserver(measure)
    resizeTargets.forEach(t => ro.observe(t))

    measure()

    return () => {
      scrollables.forEach(t => t.removeEventListener('scroll', measure))
      window.removeEventListener('resize', measure)
      ro.disconnect()
    }
  }, [measure])

  return (
    <>
      <span ref={anchorRef} style={{ display: 'none' }} />
      {rect && visible && createPortal(
        <div
          style={{
            position: 'fixed',
            top: rect.top,
            left: rect.left,
            minHeight: rect.height,
            minWidth: rect.width,
            maxWidth: rect.maxWidth,
            zIndex: 50,
            display: 'flex',
            alignItems: 'flex-start',
            background: 'white',
            whiteSpace: 'normal',
            wordBreak: 'break-word',
            pointerEvents: 'auto',
            cursor: onClick ? 'pointer' : 'default',
            paddingInline: 8,
            paddingBlock: 6,
            boxSizing: 'border-box',
            boxShadow: 'inset 0 0 0 2px #3b82f6',
          }}
          onClick={onClick}
        >
          {children}
        </div>,
        document.body
      )}
    </>
  )
})
ExpandedTextPortal.displayName = 'ExpandedTextPortal'

// ============================================================================
// CellEditor — memoizado: só re-renderiza a célula sendo editada
// ============================================================================

interface CellEditorProps {
  col: TableColumn
  rowId: string
  editValue: string
  rawValue?: any
  setEditValue: (v: string) => void
  onCommit: () => void
  onCancel: () => void
  onDirectChange: (rowId: string, key: string, value: any) => void
}

const CellEditor = React.memo<CellEditorProps>(({
  col, rowId, editValue, rawValue, setEditValue, onCommit, onCancel, onDirectChange,
}) => {
  // Colunas com opções: dropdown customizado estilizado (mantém aparência de badge)
  if (col.options && col.options.length > 0 && col.type !== 'checkbox') {
    return (
      <SelectEditor
        col={col}
        rowId={rowId}
        editValue={editValue}
        onDirectChange={onDirectChange}
        onCancel={onCancel}
      />
    )
  }

  if (col.type === 'checkbox') {
    if (col.options && col.options.length > 0) {
      return (
        <MultiCheckboxEditor
          col={col}
          rowId={rowId}
          currentValue={rawValue}
          onDirectChange={onDirectChange}
          onCancel={onCancel}
        />
      )
    }
    return (
      <div className="flex items-center justify-center w-full">
        <input type="checkbox" autoFocus
          checked={editValue === 'true'}
          onChange={(e) => { onDirectChange(rowId, col.key, e.target.checked); onCancel() }}
          className="w-4 h-4 rounded border-gray-200 text-japhub-text cursor-pointer focus:ring-japhub-gray-dark focus:ring-offset-0"
        />
      </div>
    )
  }

  const inputType = col.type === 'number' ? 'number'
    : col.type === 'date' || col.type === 'datetime' ? 'date'
    : col.type === 'time' ? 'time'
    : 'text'

  const displayValue = (col.type === 'date' || col.type === 'datetime') && editValue && editValue.includes('T') ? editValue.slice(0, 10) : editValue
  return (
    <input
      autoFocus
      type={inputType}
      className="w-full h-full px-2 border-0 outline-none bg-white text-[13px] text-japhub-text rounded"
      value={displayValue}
      onChange={(e) => setEditValue(e.target.value)}
      onBlur={onCommit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); onCommit() }
        if (e.key === 'Escape') { e.preventDefault(); onCancel() }
      }}
    />
  )
})
CellEditor.displayName = 'CellEditor'

// ============================================================================
// VirtualRow — memoizado: só re-renderiza a linha cujo estado mudou.
// Quando hoveredRowId troca, apenas as 2 linhas afetadas re-renderizam.
// ============================================================================

interface VirtualRowProps {
  row: TableRow
  rowIndex: number
  rowStart: number
  visibleColumns: TableColumn[]
  isRowSelected: boolean
  isHovered: boolean
  hasSelectedCells: boolean
  editingCell: CellPosition | null
  editValue: string
  setEditValue: (v: string) => void
  selectionCells: Set<string>
  selectionFocus: CellPosition | null
  fillRange: Set<string> | null
  selectionBounds: { minR: number; maxR: number; minC: number; maxC: number } | null
  canEdit: boolean
  cfg: DataGridV2Config
  getColWidth: (col: TableColumn) => number
  totalWidth: number
  pinnedPaneWidth: number
  lastPinnedColId: string | null
  selectCell: (pos: CellPosition, e?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean }) => void
  selectRow: (rowId: string, e?: { ctrlKey?: boolean; metaKey?: boolean }) => void
  onDragStart: (pos: CellPosition) => void
  onDragMove: (pos: CellPosition) => void
  onFillStart: (pos: CellPosition) => void
  onFillMove: (pos: CellPosition) => void
  startEdit: (pos: CellPosition) => void
  commitEdit: () => void
  cancelEdit: () => void
  onCellChange: (rowId: string, key: string, value: any) => void
  onContextMenu?: (e: React.MouseEvent, target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }) => void
  onRowClick?: (rowId: string) => void
  setHoveredRowId: (id: string | null) => void
  overlayActive: boolean
}

const VirtualRow = React.memo<VirtualRowProps>(({
  row, rowIndex, rowStart, visibleColumns,
  isRowSelected, isHovered, hasSelectedCells,
  editingCell, editValue, setEditValue,
  selectionCells, selectionFocus, fillRange, selectionBounds,
  canEdit, cfg, getColWidth, totalWidth,
  pinnedPaneWidth, lastPinnedColId,
  selectCell, selectRow, onDragStart, onDragMove,
  onFillStart, onFillMove, startEdit, commitEdit, cancelEdit,
  onCellChange, onContextMenu, onRowClick, setHoveredRowId, overlayActive,
}) => {
  const isEvenRow = rowIndex % 2 === 0
  const rowBg = isEvenRow ? 'bg-white' : 'bg-neutral-50'
  const rowBgHover = isHovered && !hasSelectedCells ? 'bg-japhub-gray-light' : rowBg

  let pinnedCount = 0
  for (const col of visibleColumns) {
    if (!col.pinned) break
    pinnedCount++
  }

  const renderCell = (col: TableColumn, ci: number) => {
    const key = cellKey(row.id, col.id)
    const isSelected = selectionCells.has(key)
    const isFocused = selectionFocus?.rowId === row.id && selectionFocus?.columnId === col.id
    const isFillTarget = fillRange?.has(key) ?? false
    const w = getColWidth(col)
    const isOnlyOneFocused = isFocused && selectionCells.size === 1
    const isPinned = ci < pinnedCount
    const isLastPinned = col.id === lastPinnedColId

    const borders = selectionBounds
      ? {
          top:    rowIndex === selectionBounds.minR && ci >= selectionBounds.minC && ci <= selectionBounds.maxC,
          bottom: rowIndex === selectionBounds.maxR && ci >= selectionBounds.minC && ci <= selectionBounds.maxC,
          left:   ci === selectionBounds.minC && rowIndex >= selectionBounds.minR && rowIndex <= selectionBounds.maxR,
          right:  ci === selectionBounds.maxC && rowIndex >= selectionBounds.minR && rowIndex <= selectionBounds.maxR,
        }
      : { top: false, bottom: false, left: false, right: false }

    let rangeBorderStyles: React.CSSProperties | undefined
    if (isSelected && !isOnlyOneFocused) {
      const s: React.CSSProperties = {}
      if (borders.top)    { s.borderTopWidth = '2px';    s.borderTopColor = '#3b82f6';    s.borderTopStyle = 'solid' }
      if (borders.bottom) { s.borderBottomWidth = '2px'; s.borderBottomColor = '#3b82f6'; s.borderBottomStyle = 'solid' }
      if (borders.left)   { s.borderLeftWidth = '2px';   s.borderLeftColor = '#3b82f6';   s.borderLeftStyle = 'solid' }
      if (borders.right)  { s.borderRightWidth = '2px';  s.borderRightColor = '#3b82f6';  s.borderRightStyle = 'solid' }
      if (Object.keys(s).length > 0) rangeBorderStyles = s
    }

    const isCellEditable = canEdit && col.editable !== false
    const isSelectLikeCol = (col.type === 'select' || col.type === 'radio') && col.options && col.options.length > 0
    const cellCursor = !canEdit ? 'cursor-default' : !isCellEditable ? 'cursor-not-allowed' : isSelectLikeCol ? 'cursor-pointer' : 'cursor-cell'

    const isTextExpandable = isOnlyOneFocused && !overlayActive
      && !(editingCell?.rowId === row.id && editingCell?.columnId === col.id)
      && col.type !== 'checkbox' && col.type !== 'status'
      && col.type !== 'file' && col.type !== 'image'
      && row[col.key] != null && row[col.key] !== ''

    return (
      <div
        key={col.id}
        {...(isTextExpandable ? { 'data-cell-container': '' } : {})}
        className={`flex-shrink-0 flex items-center px-2 relative ${cellCursor} transition-colors duration-75
          ${isFillTarget || (isSelected && !isOnlyOneFocused) ? 'bg-blue-50' : ''}
          ${isOnlyOneFocused ? 'ring-2 ring-blue-500 ring-inset z-10 bg-white' : ''}
          ${!isSelected && !isFillTarget ? 'border-b border-gray-200' : ''}
          ${!isSelected && !isFillTarget && ci < visibleColumns.length - 1 ? 'border-r border-gray-200' : ''}
          ${isSelected && !borders.bottom ? 'border-b border-gray-200' : ''}
          ${isSelected && !borders.right && ci < visibleColumns.length - 1 ? 'border-r border-gray-200' : ''}
        `}
        style={{
          width: w,
          height: cfg.rowHeight,
          ...rangeBorderStyles,
          boxSizing: 'border-box',
          ...(isPinned ? {
            backgroundColor: isSelected || isFillTarget
              ? '#eff6ff'
              : isOnlyOneFocused
              ? '#ffffff'
              : isHovered && !hasSelectedCells
              ? '#e5e7eb'
              : isEvenRow
              ? '#ffffff'
              : '#f5f5f5',
            boxShadow: isLastPinned ? '4px 0 12px -2px rgba(0,0,0,0.15)' : undefined,
            borderRight: isLastPinned ? '2px solid #d1d5db' : undefined,
          } : {}),
        }}
        onMouseDown={(e) => {
          if (e.button !== 0) return
          const pos: CellPosition = { rowId: row.id, columnId: col.id }
          const isEditing = editingCell?.rowId === row.id && editingCell?.columnId === col.id
          if (isOnlyOneFocused && !e.shiftKey && !e.ctrlKey && !e.metaKey && isCellEditable && !isEditing) {
            e.preventDefault()
            e.stopPropagation()
            startEdit(pos)
            return
          }
          selectCell(pos, e)
          onDragStart(pos)
        }}
        onMouseEnter={() => {
          onDragMove({ rowId: row.id, columnId: col.id })
          onFillMove({ rowId: row.id, columnId: col.id })
        }}
        onDoubleClick={() => {
          if (editingCell?.rowId === row.id && editingCell?.columnId === col.id) return
          if (isCellEditable) startEdit({ rowId: row.id, columnId: col.id })
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          selectCell({ rowId: row.id, columnId: col.id })
          onContextMenu?.(e, { type: 'cell', rowId: row.id, columnId: col.id })
        }}
      >
        <div className="w-full overflow-hidden whitespace-nowrap">
          {editingCell?.rowId === row.id && editingCell?.columnId === col.id ? (
            <CellEditor
              col={col}
              rowId={row.id}
              editValue={editValue}
              rawValue={row[col.key]}
              setEditValue={setEditValue}
              onCommit={commitEdit}
              onCancel={cancelEdit}
              onDirectChange={onCellChange}
            />
          ) : (col.type === 'file' || col.type === 'image') ? (
            <FileCellDisplay
              value={row[col.key]}
              rowId={row.id}
              columnKey={col.key}
              onCellChange={onCellChange}
              canEdit={canEdit}
            />
          ) : (
            <>
              <CellDisplay value={row[col.key]} col={col} />
              {isTextExpandable && (
                <ExpandedTextPortal
                  onClick={isCellEditable
                    ? () => startEdit({ rowId: row.id, columnId: col.id })
                    : undefined
                  }
                >
                  <CellDisplay value={row[col.key]} col={col} isExpanded={true} />
                </ExpandedTextPortal>
              )}
            </>
          )}
        </div>

        {isFocused && canEdit && cfg.fillHandle && (
          <div
            className="absolute -bottom-[3px] -right-[3px] w-[7px] h-[7px] bg-japhub-gray-dark border-2 border-white rounded-sm cursor-crosshair z-20 shadow-sm"
            onMouseDown={(e) => { e.stopPropagation(); onFillStart({ rowId: row.id, columnId: col.id }) }}
          />
        )}
      </div>
    )
  }

  const pinnedBg = isRowSelected ? '#eff6ff' : isHovered && !hasSelectedCells ? '#e5e7eb' : isEvenRow ? '#ffffff' : '#f5f5f5'

  return (
    <div
      className={`absolute left-0 flex transition-colors duration-75 ${rowBgHover}`}
      style={{ top: rowStart, height: cfg.rowHeight, minWidth: totalWidth, width: '100%' }}
      onMouseEnter={() => setHoveredRowId(row.id)}
      onMouseLeave={() => setHoveredRowId(null)}
    >
      {/* Container sticky para ROW_NUM + colunas fixadas */}
      <div
        className="flex flex-shrink-0 transition-colors duration-75"
        style={{
          position: 'sticky',
          left: 0,
          zIndex: 10,
          width: pinnedPaneWidth,
          overflow: 'hidden',
          backgroundColor: pinnedBg,
        }}
      >
        {/* Row number */}
        <div
          className="flex-shrink-0 border-r border-b border-gray-200 flex items-center transition-colors duration-75 group/rownum"
          style={{
            width: ROW_NUM_WIDTH,
            backgroundColor: isRowSelected ? '#eff6ff' : isHovered ? '#e5e7eb' : isEvenRow ? '#ffffff' : '#f5f5f5',
          }}
        >
          <div
            className="flex items-center justify-center cursor-pointer h-full flex-shrink-0"
            style={{ width: 28 }}
            onClick={(e) => { e.stopPropagation(); selectRow(row.id, e) }}
            title={isRowSelected ? 'Desselecionar linha' : 'Selecionar linha'}
          >
            {isRowSelected || isHovered ? (
              <input
                type="checkbox"
                checked={isRowSelected}
                readOnly
                className="w-4 h-4 rounded border-gray-200 text-japhub-text cursor-pointer accent-blue-600"
              />
            ) : (
              <span className="tabular-nums text-[11px] text-japhub-gray-medium select-none">
                {rowIndex + 1}
              </span>
            )}
          </div>
          <button
            className="flex items-center justify-center flex-shrink-0 h-full"
            style={{ width: 24 }}
            onClick={(e) => { e.stopPropagation(); onRowClick?.(row.id) }}
            title="Ver detalhes"
          >
            {isRowSelected ? (
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            ) : (
              <Star className={`w-4 h-4 transition-colors ${isHovered ? 'text-amber-500' : 'text-gray-400'}`} />
            )}
          </button>
          <div className="flex items-center justify-center flex-shrink-0" style={{ width: 20 }}>
            {isHovered && (
              <button
                className="w-5 h-5 rounded flex items-center justify-center hover:bg-gray-200 transition-colors"
                onClick={(e) => {
                  e.stopPropagation()
                  onContextMenu?.(e as any, { type: 'row', rowId: row.id })
                }}
                title="Opções"
              >
                <MoreVertical className="w-3.5 h-3.5 text-japhub-gray-medium" />
              </button>
            )}
          </div>
        </div>
        {/* Pinned cells */}
        {visibleColumns.slice(0, pinnedCount).map((col, i) => renderCell(col, i))}
      </div>

      {/* Non-pinned cells */}
      {visibleColumns.slice(pinnedCount).map((col, i) => renderCell(col, pinnedCount + i))}

      {/* Filler */}
      <div className="flex-1 min-w-0 border-b border-gray-200" />
    </div>
  )
})
VirtualRow.displayName = 'VirtualRow'

// ============================================================================
// Componente
// ============================================================================

export const DataGridV2 = forwardRef<DataGridV2Handle, DataGridV2Props>(({
  columns,
  rows,
  userRole,
  config: configOverride,
  onCellChange,
  onInsertRow,
  onContextMenu,
  onColumnSelect,
  onColumnResize,
  onColumnReorder,
  onSelectionChange,
  onRowClick,
  searchText = '',
  filters = [],
  sorts = [],
  onSortsChange,
  overlayActive = false,
  isLoadingMore = false,
  totalServerCount,
  isFullyLoaded = true,
}, ref) => {
  const cfg = useMemo<DataGridV2Config>(
    () => ({ ...DEFAULT_GRID_CONFIG, ...configOverride }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(configOverride)]
  )
  const gridRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const canEdit = hasMinRole(userRole, 'editor')
  const visibleColumns = useMemo(() => columns.filter((c) => c.visible), [columns])

  // Pinned-first ordering para render e border-index
  const sortedVisibleColumns = useMemo(
    () => [
      ...visibleColumns.filter((c) => c.pinned),
      ...visibleColumns.filter((c) => !c.pinned),
    ],
    [visibleColumns]
  )

  // Column widths state (for resize)
  const [colWidths, setColWidths] = useState<Record<string, number>>({})
  const getColWidth = useCallback(
    (col: TableColumn) => colWidths[col.id] || col.width || DEFAULT_COL_WIDTH,
    [colWidths]
  )

  // Rastreia largura do scroll container para limitar area sticky
  const [scrollContainerWidth, setScrollContainerWidth] = useState(0)
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setScrollContainerWidth(entry.contentRect.width)
      }
    })
    ro.observe(el)
    setScrollContainerWidth(el.clientWidth)
    return () => ro.disconnect()
  }, [])

  // Colunas pinned/non-pinned e dimensoes dos paineis
  const pinnedColumns = useMemo(() => sortedVisibleColumns.filter((c) => c.pinned), [sortedVisibleColumns])
  const nonPinnedColumns = useMemo(() => sortedVisibleColumns.filter((c) => !c.pinned), [sortedVisibleColumns])

  const pinnedContentWidth = useMemo(
    () => ROW_NUM_WIDTH + pinnedColumns.reduce((sum, c) => sum + getColWidth(c), 0),
    [pinnedColumns, getColWidth]
  )
  const nonPinnedContentWidth = useMemo(
    () => nonPinnedColumns.reduce((sum, c) => sum + getColWidth(c), 0),
    [nonPinnedColumns, getColWidth]
  )

  const pinnedPaneWidth = useMemo(() => {
    if (pinnedColumns.length === 0) return ROW_NUM_WIDTH
    const vw = scrollContainerWidth || window.innerWidth
    // Se nao ha colunas non-pinned, pinned ocupa tudo
    if (nonPinnedColumns.length === 0) return pinnedContentWidth
    // Se tudo cabe no viewport, sem necessidade de limitar
    if (pinnedContentWidth + nonPinnedContentWidth <= vw) return pinnedContentWidth
    // Reserva espaço minimo para non-pinned (30% do viewport ou a largura total non-pinned, o que for menor)
    const minNpSpace = Math.min(nonPinnedContentWidth, Math.floor(vw * 0.3))
    return Math.max(ROW_NUM_WIDTH, Math.min(pinnedContentWidth, vw - minNpSpace))
  }, [pinnedColumns.length, nonPinnedColumns.length, pinnedContentWidth, nonPinnedContentWidth, scrollContainerWidth])

  const lastPinnedColId = useMemo(() => {
    return pinnedColumns.length > 0 ? pinnedColumns[pinnedColumns.length - 1].id : null
  }, [pinnedColumns])

  // Resize state
  const resizingCol = useRef<{ id: string; startX: number; startW: number } | null>(null)
  // Ref para rastrear largura atual durante resize — evita capturar colWidths stale no mouseup
  const currentResizeWidth = useRef<number>(0)
  const [isResizing, setIsResizing] = useState(false)

  const onResizeStart = useCallback(
    (e: React.MouseEvent, col: TableColumn) => {
      e.stopPropagation()
      e.preventDefault()
      const startW = getColWidth(col)
      currentResizeWidth.current = startW
      resizingCol.current = { id: col.id, startX: e.clientX, startW }
      setIsResizing(true)
    },
    [getColWidth]
  )

  useEffect(() => {
    if (!isResizing) return
    const onMove = (e: MouseEvent) => {
      if (!resizingCol.current) return
      const delta = e.clientX - resizingCol.current.startX
      const newW = Math.max(MIN_COL_WIDTH, resizingCol.current.startW + delta)
      currentResizeWidth.current = newW
      setColWidths((prev) => ({ ...prev, [resizingCol.current!.id]: newW }))
    }
    const onUp = () => {
      if (resizingCol.current) {
        onColumnResize?.(
          resizingCol.current.id,
          currentResizeWidth.current || resizingCol.current.startW
        )
      }
      resizingCol.current = null
      setIsResizing(false)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
    return () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
  }, [isResizing, onColumnResize])

  // ============================================================================
  // Filtering, Sorting, Search
  // ============================================================================

  const processedRows = useMemo(() => {
    const needsSearch = searchText.trim().length > 0
    const needsFilter = filters.length > 0
    const activeSorts = sorts.filter((s) => s.direction)
    const needsSort = activeSorts.length > 0

    if (!needsSearch && !needsFilter && !needsSort) return rows

    let result: TableRow[]

    if (needsSearch) {
      const q = searchText.toLowerCase()
      result = rows.filter((row) =>
        visibleColumns.some((col) => {
          const val = row[col.key]
          return val != null && String(val).toLowerCase().includes(q)
        })
      )
    } else if (needsFilter) {
      result = rows.slice()
    } else {
      result = rows.slice()
    }

    if (needsFilter) {
      const grouped = new Map<string, ColumnFilter[]>()
      for (const f of filters) {
        const list = grouped.get(f.columnId) ?? []
        list.push(f)
        grouped.set(f.columnId, list)
      }

      const matchesFilter = (val: string, f: ColumnFilter): boolean => {
        switch (f.operator) {
          case 'contains': return val.toLowerCase().includes(f.value.toLowerCase())
          case 'equals': return val.toLowerCase() === f.value.toLowerCase()
          case 'startsWith': return val.toLowerCase().startsWith(f.value.toLowerCase())
          case 'endsWith': return val.toLowerCase().endsWith(f.value.toLowerCase())
          case 'isEmpty': return !val
          case 'isNotEmpty': return !!val
          case 'greaterThan': return Number(val) > Number(f.value)
          case 'lessThan': return Number(val) < Number(f.value)
          case 'between': return Number(val) >= Number(f.value) && Number(val) <= Number(f.valueTo ?? f.value)
          default: return true
        }
      }

      result = result.filter((row) => {
        for (const [columnId, groupFilters] of grouped) {
          const col = columns.find((c) => c.id === columnId)
          if (!col) continue
          const val = String(row[col.key] ?? '')
          const passesGroup = groupFilters.some((f) => matchesFilter(val, f))
          if (!passesGroup) return false
        }
        return true
      })
    }

    if (needsSort) {
      const colMap = new Map(columns.map((c) => [c.id, c]))
      if (result === rows) result = rows.slice()
      result.sort((a, b) => {
        for (const s of activeSorts) {
          const col = colMap.get(s.columnId)
          if (!col) continue
          const va = a[col.key] ?? ''
          const vb = b[col.key] ?? ''
          let cmp = 0
          if (col.type === 'number') cmp = Number(va) - Number(vb)
          else if (col.type === 'date' || col.type === 'datetime') cmp = new Date(va as string).getTime() - new Date(vb as string).getTime()
          else cmp = String(va).localeCompare(String(vb), 'pt-BR')
          if (cmp !== 0) return s.direction === 'desc' ? -cmp : cmp
        }
        return 0
      })
    }

    return result
  }, [rows, columns, visibleColumns, searchText, filters, sorts])

  // ============================================================================
  // Selection
  // ============================================================================

  const {
    selection,
    selectCell,
    selectRow,
    selectAll,
    clearSelection,
    moveFocus,
    onDragStart,
    onDragMove,
    onDragEnd,
  } = useGridSelection({ rows: processedRows, columns })


  // Propagar seleção de rows para o parent
  useEffect(() => {
    onSelectionChange?.(selection.rows)
  }, [selection.rows, onSelectionChange])

  // ============================================================================
  // Editing
  // ============================================================================

  const [editingCell, setEditingCell] = useState<CellPosition | null>(null)
  const [editValue, setEditValue] = useState<string>('')
  // Ref sincronizado a cada render — permite commitEdit ler o valor atual sem depender de editValue
  const editValueRef = useRef('')
  editValueRef.current = editValue

  const cancelEdit = useCallback(() => setEditingCell(null), [])

  // ============================================================================
  // Índices de linha e coluna (Maps para lookup O(1))
  // ============================================================================

  const rowIndexMap = useMemo(
    () => new Map(processedRows.map((r, i) => [r.id, i])),
    [processedRows]
  )

  const colIndexMap = useMemo(
    () => new Map(sortedVisibleColumns.map((c, i) => [c.id, i])),
    [sortedVisibleColumns]
  )

  // Callbacks de edição declarados após os Maps para usar lookup O(1)
  const startEdit = useCallback(
    (pos: CellPosition) => {
      if (!canEdit) return
      const col = sortedVisibleColumns[colIndexMap.get(pos.columnId) ?? -1]
      if (!col || col.editable === false) return
      if (col.type === 'file' || col.type === 'image') return
      const row = processedRows[rowIndexMap.get(pos.rowId) ?? -1]
      let val = row ? String(row[col.key] ?? '') : ''
      if ((col.type === 'date' || col.type === 'datetime') && val && val.includes('T')) val = val.slice(0, 10)
      setEditingCell(pos)
      setEditValue(val)
    },
    [canEdit, sortedVisibleColumns, colIndexMap, processedRows, rowIndexMap]
  )

  const commitEdit = useCallback(() => {
    if (!editingCell || !onCellChange) return
    const col = sortedVisibleColumns[colIndexMap.get(editingCell.columnId) ?? -1]
    if (col) onCellChange(editingCell.rowId, col.key, editValueRef.current)
    setEditingCell(null)
  }, [editingCell, sortedVisibleColumns, colIndexMap, onCellChange])

  const deleteSelection = useCallback(() => {
    if (!canEdit || !onCellChange) return
    selection.cells.forEach((key) => {
      const [rowId, colId] = key.split(':')
      const col = sortedVisibleColumns[colIndexMap.get(colId) ?? -1]
      if (col && col.editable !== false) onCellChange(rowId, col.key, '')
    })
  }, [canEdit, selection, sortedVisibleColumns, colIndexMap, onCellChange])

  // Undo/Redo
  const undoStack = useRef<Array<{ rowId: string; key: string; oldValue: any; newValue: any }>>([])
  const redoStack = useRef<Array<{ rowId: string; key: string; oldValue: any; newValue: any }>>([])

  const handleCellChange = useCallback(
    (rowId: string, columnKey: string, value: any) => {
      const idx = rowIndexMap.get(rowId)
      const oldValue = idx !== undefined ? processedRows[idx][columnKey] : undefined
      undoStack.current.push({ rowId, key: columnKey, oldValue, newValue: value })
      redoStack.current = []
      onCellChange?.(rowId, columnKey, value)
    },
    [processedRows, rowIndexMap, onCellChange]
  )

  const handleUndo = useCallback(() => {
    const action = undoStack.current.pop()
    if (!action) return
    redoStack.current.push(action)
    onCellChange?.(action.rowId, action.key, action.oldValue)
  }, [onCellChange])

  const handleRedo = useCallback(() => {
    const action = redoStack.current.pop()
    if (!action) return
    undoStack.current.push(action)
    onCellChange?.(action.rowId, action.key, action.newValue)
  }, [onCellChange])

  // Clipboard
  const { handleCopy, handlePaste } = useGridClipboard({
    rows: processedRows,
    columns,
    selection,
    onCellChange: handleCellChange,
  })

  // Expor métodos via ref para o parent (context menu)
  useImperativeHandle(ref, () => ({
    copySelection: handleCopy,
    pasteSelection: handlePaste,
    clearSelection: deleteSelection,
    getProcessedRows: () => processedRows,
  }), [handleCopy, handlePaste, deleteSelection, processedRows])

  // Fill Handle
  const { fillRange, onFillStart, onFillMove, onFillEnd } = useGridFillHandle({
    rows: processedRows,
    columns,
    onCellChange: handleCellChange,
  })

  // Keyboard
  useGridKeyboard({
    gridRef,
    focusedCell: selection.focus,
    editingCell,
    moveFocus,
    selectAll,
    onStartEdit: startEdit,
    onCancelEdit: cancelEdit,
    onCommitEdit: commitEdit,
    onDeleteSelection: deleteSelection,
    onCopy: handleCopy,
    onPaste: handlePaste,
    onUndo: handleUndo,
    onRedo: handleRedo,
  })

  // ============================================================================
  // Virtualizer
  // ============================================================================

  const rowVirtualizer = useVirtualizer({
    count: processedRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => cfg.rowHeight,
    overscan: 5,
  })

  // Auto-scroll to keep focused cell visible during keyboard navigation
  useEffect(() => {
    if (!selection.focus) return
    const rowIdx = rowIndexMap.get(selection.focus.rowId)
    const colIdx = colIndexMap.get(selection.focus.columnId)
    if (rowIdx == null || colIdx == null) return

    rowVirtualizer.scrollToIndex(rowIdx, { align: 'auto' })

    const scrollEl = scrollRef.current
    if (!scrollEl) return

    const col = sortedVisibleColumns[colIdx]
    if (!col || col.pinned) return

    let colLeft = pinnedPaneWidth
    const pinnedCount = sortedVisibleColumns.filter((c) => c.pinned).length
    for (let i = pinnedCount; i < colIdx; i++) {
      colLeft += getColWidth(sortedVisibleColumns[i])
    }
    const colRight = colLeft + getColWidth(col)

    const visibleLeft = scrollEl.scrollLeft + pinnedPaneWidth
    const visibleRight = scrollEl.scrollLeft + scrollEl.clientWidth

    if (colLeft < visibleLeft) {
      scrollEl.scrollLeft = colLeft - pinnedPaneWidth
    } else if (colRight > visibleRight) {
      scrollEl.scrollLeft = colRight - scrollEl.clientWidth
    }
  }, [selection.focus, rowIndexMap, colIndexMap, rowVirtualizer, sortedVisibleColumns, getColWidth, pinnedPaneWidth])

  const totalWidth = useMemo(
    () => pinnedPaneWidth + nonPinnedContentWidth,
    [pinnedPaneWidth, nonPinnedContentWidth]
  )

  // ============================================================================
  // Sorting toggle
  // ============================================================================

  const toggleSort = useCallback(
    (colId: string) => {
      if (!onSortsChange) return
      const existing = sorts.find((s) => s.columnId === colId)
      if (!existing) {
        // Adicionar como nova prioridade (ao final)
        onSortsChange([...sorts, { columnId: colId, direction: 'asc' }])
      } else if (existing.direction === 'asc') {
        // Trocar para desc
        onSortsChange(sorts.map((s) => s.columnId === colId ? { ...s, direction: 'desc' } : s))
      } else {
        // Remover
        onSortsChange(sorts.filter((s) => s.columnId !== colId))
      }
    },
    [sorts, onSortsChange]
  )

  // renderCell foi substituído por CellDisplay + CellEditor (componentes memoizados acima do DataGridV2)
  // Isso garante que apenas a célula em edição re-renderiza ao digitar.

  // ============================================================================
  // Mouse handlers
  // ============================================================================

  const handleMouseUp = useCallback(() => {
    onDragEnd()
    onFillEnd()
  }, [onDragEnd, onFillEnd])

  useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp)
    return () => document.removeEventListener('mouseup', handleMouseUp)
  }, [handleMouseUp])

  // ============================================================================
  // Hovered row
  // ============================================================================

  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null)

  // rowIds com pelo menos uma célula selecionada — evita visibleColumns.some() inline por linha
  const rowsWithSelectedCells = useMemo(() => {
    const set = new Set<string>()
    selection.cells.forEach((key) => {
      const sep = key.indexOf(':')
      set.add(key.slice(0, sep))
    })
    return set
  }, [selection.cells])

  // ============================================================================
  // Selection range boundaries (para desenhar borda contínua estilo Google Sheets)
  // ============================================================================

  const selectionBounds = useMemo(() => {
    if (selection.cells.size === 0) return null
    let minR = Infinity, maxR = -1, minC = Infinity, maxC = -1
    selection.cells.forEach((key) => {
      const sep = key.indexOf(':')
      const rId = key.slice(0, sep)
      const cId = key.slice(sep + 1)
      const ri = rowIndexMap.get(rId) ?? -1
      const ci = colIndexMap.get(cId) ?? -1
      if (ri !== -1 && ci !== -1) {
        if (ri < minR) minR = ri
        if (ri > maxR) maxR = ri
        if (ci < minC) minC = ci
        if (ci > maxC) maxC = ci
      }
    })
    if (minR === Infinity) return null
    return { minR, maxR, minC, maxC }
  }, [selection.cells, rowIndexMap, colIndexMap])

  // Tooltip descrevendo o estado completo de ordenação (N2)
  const sortTooltip = useMemo(() => {
    const active = sorts.filter((s) => s.direction)
    if (active.length === 0) return ''
    const colLabelMap = new Map(sortedVisibleColumns.map((c) => [c.id, c.label]))
    return 'Ordenações ativas:\n' + active
      .map((s, i) => `${i + 1}. ${colLabelMap.get(s.columnId) ?? s.columnId} (${s.direction === 'asc' ? 'crescente' : 'decrescente'})`)
      .join('\n')
  }, [sorts, sortedVisibleColumns])

  // ============================================================================
  // Column drag & drop reorder
  // ============================================================================

  const [dragColId, setDragColId] = useState<string | null>(null)
  const [dropTargetColId, setDropTargetColId] = useState<string | null>(null)

  const handleColDragStart = useCallback((e: React.DragEvent, colId: string) => {
    if (!onColumnReorder) return
    setDragColId(colId)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', colId)
  }, [onColumnReorder])

  const handleColDragOver = useCallback((e: React.DragEvent, colId: string) => {
    if (!dragColId || dragColId === colId) { setDropTargetColId(null); return }
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDropTargetColId(colId)
  }, [dragColId])

  const handleColDrop = useCallback((e: React.DragEvent, targetColId: string) => {
    e.preventDefault()
    if (dragColId && dragColId !== targetColId) {
      onColumnReorder?.(dragColId, targetColId)
    }
    setDragColId(null)
    setDropTargetColId(null)
  }, [dragColId, onColumnReorder])

  const handleColDragEnd = useCallback(() => {
    setDragColId(null)
    setDropTargetColId(null)
  }, [])

  // ============================================================================
  // Render
  // ============================================================================

  const virtualItems = rowVirtualizer.getVirtualItems()
  const totalVirtualHeight = rowVirtualizer.getTotalSize()
  
  // Empty state
  if (processedRows.length === 0 && rows.length === 0) {
    return (
      <div className="flex flex-col h-full bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center py-16 px-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center mb-5 shadow-sm">
            <Table2 className="w-8 h-8 text-blue-500" />
          </div>
          <h3 className="text-lg font-semibold text-japhub-text mb-1.5">Nenhum dado ainda</h3>
          <p className="text-sm text-gray-400 mb-6 text-center max-w-xs">
            Esta tabela ainda não possui submissões. Quando houver dados, eles aparecerão aqui.
          </p>
          {canEdit && onInsertRow && (
            <button
              onClick={onInsertRow}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-japhub-gray-dark text-white text-sm font-medium rounded-lg hover:bg-black active:bg-blue-800 transition-all shadow-sm hover:shadow"
            >
              <Plus className="w-4 h-4" />
              Adicionar primeira linha
            </button>
          )}
        </div>
      </div>
    )
  }

  // Search no-results
  if (processedRows.length === 0 && rows.length > 0) {
    return (
      <div className="flex flex-col h-full bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center py-16 px-4">
          <div className="w-14 h-14 rounded-2xl bg-japhub-gray-light flex items-center justify-center mb-4">
            <Table2 className="w-7 h-7 text-gray-400" />
          </div>
          <h3 className="text-base font-semibold text-japhub-text mb-1">Nenhum resultado encontrado</h3>
          <p className="text-sm text-gray-400 text-center max-w-xs">
            {searchText ? `Nenhuma linha corresponde a "${searchText}".` : 'Nenhuma linha corresponde aos filtros aplicados.'} Tente alterar os critérios de busca.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={gridRef}
      className="flex flex-col h-full bg-white rounded-xl border-2 border-gray-300 overflow-hidden focus:outline-none shadow-card select-none"
      tabIndex={0}
      onMouseDown={() => gridRef.current?.focus()}
    >
      {/* Scroll container */}
      <div ref={scrollRef} data-grid-scroll className="flex-1 overflow-auto relative">
        <div style={{ minWidth: Math.max(totalWidth, 0), width: '100%' }}>
          {/* ─── Header ─── */}
          <div
            className="sticky top-0 z-20 flex"
            style={{ height: cfg.headerHeight }}
          >
            {/* Pinned header group (sticky container) */}
            <div
              className="flex flex-shrink-0"
              style={{
                position: 'sticky',
                left: 0,
                zIndex: 25,
                width: pinnedPaneWidth,
                overflow: 'hidden',
                backgroundColor: '#ffffff',
              }}
            >
              {/* Row number header */}
              <div
                className="flex-shrink-0 border-r border-b border-gray-300 flex items-center justify-center gap-2 bg-japhub-gray-light"
                style={{ width: ROW_NUM_WIDTH }}
              >
                <input
                  type="checkbox"
                  className="w-4 h-4 rounded border-gray-200 text-japhub-text cursor-pointer accent-blue-600"
                  title="Selecionar tudo"
                  readOnly
                  onClick={() => selectAll()}
                />
                <ChevronDown className="w-3.5 h-3.5 text-japhub-gray-medium" />
              </div>
              {/* Pinned column headers */}
              {pinnedColumns.map((col) => {
                const w = getColWidth(col)
                const sortEntry = sorts.find((s) => s.columnId === col.id)
                const sortIndex = sortEntry ? sorts.indexOf(sortEntry) : -1
                const isSorted = !!sortEntry
                const showPriority = sorts.filter((s) => s.direction).length > 1
                const isLastPinned = col.id === lastPinnedColId
                const isDragTarget = dropTargetColId === col.id && dragColId !== col.id

                return (
                  <div
                    key={col.id}
                    draggable={!!onColumnReorder && !col.isSystem}
                    onDragStart={(e) => handleColDragStart(e, col.id)}
                    onDragOver={(e) => handleColDragOver(e, col.id)}
                    onDrop={(e) => handleColDrop(e, col.id)}
                    onDragEnd={handleColDragEnd}
                    className={`flex-shrink-0 border-b border-gray-300 flex items-center select-none group relative transition-colors duration-100
                      ${dragColId === col.id ? 'opacity-40' : ''}
                      ${isSorted ? 'bg-blue-100/60' : 'bg-japhub-gray-light hover:bg-neutral-200'}
                      border-r border-gray-300
                    `}
                    style={{
                      width: w,
                      backgroundColor: isSorted ? '#eff6ff' : '#ffffff',
                      ...(isDragTarget ? { boxShadow: 'inset 3px 0 0 0 #3b82f6' } : {}),
                      boxShadow: isLastPinned
                        ? (isDragTarget ? 'inset 3px 0 0 0 #3b82f6, 4px 0 12px -2px rgba(0,0,0,0.15)' : '4px 0 12px -2px rgba(0,0,0,0.15)')
                        : (isDragTarget ? 'inset 3px 0 0 0 #3b82f6' : undefined),
                      borderRight: isLastPinned ? '2px solid #d1d5db' : undefined,
                    }}
                  >
                  {/* Clickable header area */}
                  <div
                    className="flex-1 flex items-center gap-1.5 px-3 h-full cursor-pointer min-w-0"
                    onClick={() => { if (col.sortable) toggleSort(col.id) }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      const rect = e.currentTarget.getBoundingClientRect()
                      onColumnSelect?.(col.id, { x: e.clientX, y: rect.top, bottom: rect.bottom })
                    }}
                  >
                    {(() => {
                      const Icon = COLUMN_TYPE_ICON[col.type]
                      return Icon ? <Icon className="flex-shrink-0 w-3.5 h-3.5 text-japhub-gray-medium" /> : null
                    })()}
                    <span className="text-sm font-semibold text-japhub-gray-dark truncate">
                      {col.label}
                    </span>
                    {col.editable === false && (
                      <span title="Coluna não-editável"><Lock className="flex-shrink-0 w-2.5 h-2.5 text-japhub-gray-medium" /></span>
                    )}
                    {isSorted && (
                      <span
                        className="flex-shrink-0 flex items-center gap-0.5 transition-transform duration-150"
                        title={sortTooltip}
                      >
                        {sortEntry!.direction === 'asc'
                          ? <ArrowUp className="w-3 h-3 text-japhub-text" />
                          : <ArrowDown className="w-3 h-3 text-japhub-text" />
                        }
                        {showPriority && (
                          <span className="text-[9px] font-bold text-japhub-text leading-none -mt-0.5">
                            {sortIndex + 1}
                          </span>
                        )}
                      </span>
                    )}
                  </div>

                  {/* Column menu icons (filter + sort) */}
                  <div className="flex items-center gap-0.5 mr-1 flex-shrink-0">
                    {isSorted && (
                      <span className="w-4 h-4 rounded flex items-center justify-center text-blue-500">
                        {sortEntry!.direction === 'asc'
                          ? <ArrowUp className="w-3 h-3" />
                          : <ArrowDown className="w-3 h-3" />
                        }
                      </span>
                    )}
                    <button
                      className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded flex items-center justify-center hover:bg-japhub-gray-light transition-all duration-100 flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        const rect = e.currentTarget.getBoundingClientRect()
                        onColumnSelect?.(col.id, { x: rect.left, y: rect.top, bottom: rect.bottom })
                      }}
                      title="Configurar coluna"
                    >
                      <MoreVertical className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  </div>

                  {/* Resize handle */}
                  <div
                    className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 active:bg-japhub-gray-dark transition-colors z-10"
                    onMouseDown={(e) => onResizeStart(e, col)}
                  >
                    <div className="absolute inset-y-0 -left-1 -right-1" />
                  </div>
                </div>
              )
            })}
            </div>

            {/* Non-pinned column headers */}
            {nonPinnedColumns.map((col) => {
              const w = getColWidth(col)
              const sortEntry = sorts.find((s) => s.columnId === col.id)
              const sortIndex = sortEntry ? sorts.indexOf(sortEntry) : -1
              const isSorted = !!sortEntry
              const showPriority = sorts.filter((s) => s.direction).length > 1
              const isDragTarget = dropTargetColId === col.id && dragColId !== col.id

              return (
                <div
                  key={col.id}
                  draggable={!!onColumnReorder && !col.isSystem}
                  onDragStart={(e) => handleColDragStart(e, col.id)}
                  onDragOver={(e) => handleColDragOver(e, col.id)}
                  onDrop={(e) => handleColDrop(e, col.id)}
                  onDragEnd={handleColDragEnd}
                  className={`flex-shrink-0 border-b border-gray-300 flex items-center select-none group relative transition-colors duration-100
                    ${dragColId === col.id ? 'opacity-40' : ''}
                    ${isSorted ? 'bg-blue-100/60' : 'bg-japhub-gray-light hover:bg-neutral-200'}
                    border-r border-gray-300
                  `}
                  style={{
                    width: w,
                    ...(isDragTarget ? { boxShadow: 'inset 3px 0 0 0 #3b82f6' } : {}),
                  }}
                >
                  <div
                    className="flex-1 flex items-center gap-1.5 px-3 h-full cursor-pointer min-w-0"
                    onClick={() => { if (col.sortable) toggleSort(col.id) }}
                    onContextMenu={(e) => {
                      e.preventDefault()
                      const rect = e.currentTarget.getBoundingClientRect()
                      onColumnSelect?.(col.id, { x: e.clientX, y: rect.top, bottom: rect.bottom })
                    }}
                  >
                    {(() => {
                      const Icon = COLUMN_TYPE_ICON[col.type]
                      return Icon ? <Icon className="flex-shrink-0 w-3.5 h-3.5 text-japhub-gray-medium" /> : null
                    })()}
                    <span className="text-sm font-semibold text-japhub-gray-dark truncate">
                      {col.label}
                    </span>
                    {col.editable === false && (
                      <span title="Coluna não-editável"><Lock className="flex-shrink-0 w-2.5 h-2.5 text-japhub-gray-medium" /></span>
                    )}
                    {isSorted && (
                      <span
                        className="flex-shrink-0 flex items-center gap-0.5 transition-transform duration-150"
                        title={sortTooltip}
                      >
                        {sortEntry!.direction === 'asc'
                          ? <ArrowUp className="w-3 h-3 text-japhub-text" />
                          : <ArrowDown className="w-3 h-3 text-japhub-text" />
                        }
                        {showPriority && (
                          <span className="text-[9px] font-bold text-japhub-text leading-none -mt-0.5">
                            {sortIndex + 1}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5 mr-1 flex-shrink-0">
                    {isSorted && (
                      <span className="w-4 h-4 rounded flex items-center justify-center text-blue-500">
                        {sortEntry!.direction === 'asc'
                          ? <ArrowUp className="w-3 h-3" />
                          : <ArrowDown className="w-3 h-3" />
                        }
                      </span>
                    )}
                    <button
                      className="opacity-0 group-hover:opacity-100 w-5 h-5 rounded flex items-center justify-center hover:bg-japhub-gray-light transition-all duration-100 flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation()
                        const rect = e.currentTarget.getBoundingClientRect()
                        onColumnSelect?.(col.id, { x: rect.left, y: rect.top, bottom: rect.bottom })
                      }}
                      title="Configurar coluna"
                    >
                      <MoreVertical className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  </div>
                  <div
                    className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 active:bg-japhub-gray-dark transition-colors z-10"
                    onMouseDown={(e) => onResizeStart(e, col)}
                  >
                    <div className="absolute inset-y-0 -left-1 -right-1" />
                  </div>
                </div>
              )
            })}

            {/* Filler — preenche o espaço restante após a última coluna */}
            <div className="flex-1 min-w-0 border-b border-gray-300 bg-japhub-gray-light" />
          </div>

          {/* ─── Body (virtualized) ─── */}
          <div style={{ height: totalVirtualHeight, position: 'relative' }}>
            {virtualItems.map((vItem) => {
              const row = processedRows[vItem.index]
              if (!row) return null
              const isEditingThisRow = editingCell?.rowId === row.id
              return (
                <VirtualRow
                  key={row.id}
                  row={row}
                  rowIndex={vItem.index}
                  rowStart={vItem.start}
                  visibleColumns={sortedVisibleColumns}
                  isRowSelected={selection.rows.has(row.id)}
                  isHovered={hoveredRowId === row.id}
                  hasSelectedCells={rowsWithSelectedCells.has(row.id)}
                  editingCell={isEditingThisRow ? editingCell : null}
                  editValue={isEditingThisRow ? editValue : ''}
                  setEditValue={setEditValue}
                  selectionCells={selection.cells}
                  selectionFocus={selection.focus}
                  fillRange={fillRange}
                  selectionBounds={selectionBounds}
                  canEdit={canEdit}
                  cfg={cfg}
                  getColWidth={getColWidth}
                  totalWidth={totalWidth}
                  pinnedPaneWidth={pinnedPaneWidth}
                  lastPinnedColId={lastPinnedColId}
                  selectCell={selectCell}
                  selectRow={selectRow}
                  onDragStart={onDragStart}
                  onDragMove={onDragMove}
                  onFillStart={onFillStart}
                  onFillMove={onFillMove}
                  startEdit={startEdit}
                  commitEdit={commitEdit}
                  cancelEdit={cancelEdit}
                  onCellChange={handleCellChange}
                  onContextMenu={onContextMenu}
                  onRowClick={onRowClick}
                  setHoveredRowId={setHoveredRowId}
                  overlayActive={overlayActive}
                />
              )
            })}
          </div>

          {/* ─── Add row button (cor alternada em relação à última linha de dados) ─── */}
          {canEdit && onInsertRow && (
            <div
              className={`flex items-center h-10 border-b-2 border-gray-200 hover:bg-japhub-gray-light cursor-pointer group transition-colors duration-150 ${processedRows.length % 2 === 1 ? 'bg-neutral-50' : 'bg-white'}`}
              onClick={onInsertRow}
            >
              <div className={`flex-shrink-0 border-r border-gray-200 flex items-center justify-center ${processedRows.length % 2 === 1 ? 'bg-neutral-50' : 'bg-white'}`} style={{ width: ROW_NUM_WIDTH }}>
                <Plus className="w-4 h-4 text-japhub-gray-medium group-hover:text-japhub-gray-dark transition-colors" strokeWidth={2} />
              </div>
              <span className="text-sm text-japhub-gray-medium group-hover:text-japhub-gray-dark px-2 font-semibold transition-colors flex-shrink-0">
                Nova linha
              </span>
              <div className="flex-1" />
            </div>
          )}
        </div>
      </div>

      {/* ─── Footer / status bar ─── */}
      <div className="flex-shrink-0 h-9 bg-japhub-gray-light border-t-2 border-gray-300 flex items-center text-sm text-japhub-gray-dark gap-4">
        {/* Total count aligned under row numbers */}
        <div className="flex-shrink-0 flex items-center border-r border-gray-300 h-full px-3" style={{ width: ROW_NUM_WIDTH }}>
          <span className="text-japhub-text font-semibold tabular-nums">Total {processedRows.length}</span>
        </div>
        <div className="flex items-center gap-4 px-2">
          {rows.length !== processedRows.length && (
            <span className="tabular-nums text-gray-400">de {rows.length}</span>
          )}
          {isLoadingMore && totalServerCount != null && totalServerCount > 0 && (
            <span className="flex items-center gap-2 text-blue-600">
              <div className="w-3 h-3 rounded-full border-2 border-blue-300 border-t-blue-600 animate-spin" />
              <span className="tabular-nums text-xs">
                Carregando... {rows.length}/{totalServerCount}
              </span>
              <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((rows.length / totalServerCount) * 100))}%` }}
                />
              </div>
            </span>
          )}
          {!isFullyLoaded && !isLoadingMore && rows.length > 0 && totalServerCount != null && rows.length < totalServerCount && (
            <span className="text-xs text-amber-600 tabular-nums">
              Dados parciais ({rows.length}/{totalServerCount})
            </span>
          )}
          {selection.cells.size > 0 && (
            <span className="flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-japhub-gray-dark" />
              <span className="tabular-nums">{selection.cells.size}</span> célula{selection.cells.size !== 1 ? 's' : ''}
            </span>
          )}
          {searchText && (
            <span className="text-japhub-text">
              Busca: &ldquo;{searchText}&rdquo;
            </span>
          )}
        </div>
        <span className="ml-auto pr-4 text-gray-400">
          {userRole === 'viewer' ? 'Somente leitura' : userRole === 'editor' ? 'Edição' : 'Admin'}
        </span>
      </div>
    </div>
  )
})

DataGridV2.displayName = 'DataGridV2'
