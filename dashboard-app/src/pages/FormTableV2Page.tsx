/**
 * FormTableV2Page – Página principal da tabela V2 dentro do dashboard-app.
 * Rota: /forms/:formId/table
 * Integra: grid, toolbar, filtros, detalhes, approve/reject, export CSV, share.
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import ReactDOM from 'react-dom'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  ArrowLeft,
  AlertTriangle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Filter,
  Layers,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  Download,
  Eye,
  EyeOff,
  ArrowUpDown,
  AlignJustify,
  Inbox,
  ChevronDown,
  Share2,
} from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'
import type {
  TableColumn,
  TableRow,
  SortState,
  ColumnFilter,
  TableView,
  TableRole,
} from '@japhub/shared'
import { hasMinRole, LoadingSpinner, redirectTo, DesignTokens, PageToolbar } from '@japhub/shared'
import { tableV2Api, type TableMeta } from '../services/tableV2Api'
import { DataGridV2, type DataGridV2Handle } from '../components/table-v2/DataGridV2'
import { GridPropertiesPanel } from '../components/table-v2/GridPropertiesPanel'
import { ColumnHeaderMenu } from '../components/table-v2/ColumnHeaderMenu'
import { GridContextMenu } from '../components/table-v2/GridContextMenu'
import { FilterPanel } from '../components/table-v2/FilterPanel'
import { ShareModal } from '../components/table-v2/ShareModal'
import { SubmissionDetailModal } from '../components/table-v2/SubmissionDetailModal'
import { AddColumnModal } from '../components/table-v2/AddColumnModal'
import { useTableViews } from '../components/table-v2/hooks/useTableViews'
import { useSubmissionStream, type SubmissionEvent } from '../hooks/useSubmissionStream'
import { useProgressiveRows } from '../hooks/useProgressiveRows'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { PageTransition } from '../components/ui'

const ROW_HEIGHT_PRESETS = [
  { label: 'Compacto', value: 28 },
  { label: 'Padrão', value: 36 },
  { label: 'Espaçoso', value: 52 },
]

export const FormTableV2Page: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()

  // Data state
  const [meta, setMeta] = useState<TableMeta | null>(null)
  const [columns, setColumns] = useState<TableColumn[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Progressive row loading
  const {
    rows, setRows,
    isFullyLoaded, totalCount, loadedCount,
    isLoadingInitial: isLoadingRows,
    isLoadingMore: isLoadingMoreRows,
    error: rowsError,
    reload: reloadRows,
  } = useProgressiveRows({ formId, enabled: !isLoading && !!formId })

  // Grid ref (para acessar copy/paste/clear do context menu)
  const gridRef = useRef<DataGridV2Handle>(null)

  // Grid state
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [sorts, setSorts] = useState<SortState[]>([])
  const [rowHeight, setRowHeight] = useState(36)
  const [filters, setFilters] = useState<ColumnFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)

  // Debounce da busca — mais lento quando dados parciais para evitar thrashing
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    const delay = isFullyLoaded ? 250 : 500
    searchTimerRef.current = setTimeout(() => setSearchText(text), delay)
  }, [isFullyLoaded])

  // Selection
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set())

  // Panels
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null)
  const [showShare, setShowShare] = useState(false)
  const [showAddColumn, setShowAddColumn] = useState(false)

  // Detail modal
  const [detailRowId, setDetailRowId] = useState<string | null>(null)

  // Dropdown states (migrated from GridToolbar)
  const [showViews, setShowViews] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [showRowHeight, setShowRowHeight] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [viewsPos, setViewsPos] = useState({ top: 0, left: 0 })
  const [columnsPos, setColumnsPos] = useState({ top: 0, right: 0 })
  const [rowHeightPos, setRowHeightPos] = useState({ top: 0, left: 0 })
  const viewsBtnRef = useRef<HTMLButtonElement>(null)
  const viewsMenuRef = useRef<HTMLDivElement>(null)
  const columnsBtnRef = useRef<HTMLButtonElement>(null)
  const columnsMenuRef = useRef<HTMLDivElement>(null)
  const rowHeightBtnRef = useRef<HTMLButtonElement>(null)
  const rowHeightMenuRef = useRef<HTMLDivElement>(null)

  // Context menu
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }
  } | null>(null)

  // Column header dropdown
  const [columnMenu, setColumnMenu] = useState<{
    columnId: string
    anchorRect: { x: number; y: number; bottom: number }
  } | null>(null)

  // Views
  const { views, activeViewId, activeView, saveView, applyView, setActiveViewId, updateActiveViewColumns } = useTableViews({
    formId: formId || '',
    userId: user?.id,
  })

  const userRole: TableRole = (meta?.userRole as TableRole) || 'viewer'
  const canEdit = hasMinRole(userRole, 'editor')

  // Stats
  const stats = useMemo(() => {
    let pending = 0, approved = 0, rejected = 0
    for (const r of rows) {
      const s = r['approvalStatus'] as string | undefined
      if (s === 'pending') pending++
      else if (s === 'approved') approved++
      else if (s === 'rejected') rejected++
    }
    return { total: rows.length, pending, approved, rejected }
  }, [rows])

  // Detail row
  const detailRow = useMemo(
    () => (detailRowId ? rows.find((r) => r.id === detailRowId) || null : null),
    [detailRowId, rows]
  )

  // ============================================================================
  // Load data
  // ============================================================================

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) {
      redirectTo.login()
      return
    }
    if (!formId) return
    loadData()
  }, [isAuthenticated, authLoading, formId])

  const loadData = useCallback(async () => {
    if (!formId) return
    setIsLoading(true)
    setError(null)
    try {
      const [metaData, colsData] = await Promise.all([
        tableV2Api.getMeta(formId),
        tableV2Api.getColumns(formId),
      ])
      setMeta(metaData)
      setColumns(colsData as TableColumn[])
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados')
      if (err.message?.includes('não encontrado') || err.message?.includes('404')) {
        navigate('/forms/manage')
      }
    } finally {
      setIsLoading(false)
    }
  }, [formId, navigate])

  useEffect(() => {
    if (rowsError && !error) setError(rowsError)
  }, [rowsError, error])

  useEffect(() => {
    if (meta?.title) {
      document.title = `${meta.title} - JAPForm`
    }
    return () => { document.title = 'JAPForm Interno - JAPHub' }
  }, [meta?.title])

  // Reaplicar view ativa após carregar colunas (persistência entre refreshes)
  const initialViewAppliedRef = useRef(false)
  useEffect(() => {
    if (initialViewAppliedRef.current || isLoading || columns.length === 0 || !activeView) return
    initialViewAppliedRef.current = true
    setColumns((prev) => {
      const newCols = [...prev]
      for (const vc of activeView.columns) {
        const idx = newCols.findIndex((c) => c.id === vc.id)
        if (idx !== -1) {
          newCols[idx] = { ...newCols[idx], visible: vc.visible, pinned: vc.pinned, width: vc.width }
        }
      }
      return newCols
    })
    setFilters(activeView.filters)
    setSorts(activeView.sort ? [activeView.sort] : [])
  }, [isLoading, columns.length, activeView])

  // ============================================================================
  // Real-time stream (SSE via Supabase Realtime)
  // ============================================================================

  useSubmissionStream({
    formId,
    enabled: !isLoading && !!formId,
    onNew: useCallback((evt: SubmissionEvent) => {
      setRows((prev) => {
        if (prev.some((r) => r.id === evt.id)) return prev
        const newRow: TableRow = {
          id: evt.id,
          approvalStatus: evt.status || 'pending',
          submittedAt: evt.createdAt,
          ...evt.submissionData,
        }
        return [newRow, ...prev]
      })
      toast.success('Nova submissão recebida', { duration: 3000 })
    }, []),
    onUpdated: useCallback((evt: SubmissionEvent) => {
      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== evt.id) return r
          return {
            ...r,
            ...(evt.submissionData || {}),
            approvalStatus: evt.status ?? r['approvalStatus'],
            isApproved: evt.isApproved ?? r['isApproved'],
          }
        })
      )
    }, []),
    onDeleted: useCallback((evt: SubmissionEvent) => {
      setRows((prev) => prev.filter((r) => r.id !== evt.id))
    }, []),
    onReconnected: reloadRows,
  })

  // ============================================================================
  // Cell change
  // ============================================================================

  const handleCellChange = useCallback(
    async (rowId: string, columnKey: string, value: any) => {
      if (!formId) return
      let previousValue: any
      setRows((prev) => {
        const row = prev.find((r) => r.id === rowId)
        previousValue = row?.[columnKey]
        return prev.map((r) => (r.id === rowId ? { ...r, [columnKey]: value } : r))
      })
      try {
        await tableV2Api.updateRow(formId, rowId, { [columnKey]: value })
      } catch (err: any) {
        toast.error('Erro ao salvar: ' + err.message)
        setRows((prev) =>
          prev.map((r) => (r.id === rowId ? { ...r, [columnKey]: previousValue } : r))
        )
      }
    },
    [formId]
  )

  // ============================================================================
  // Insert row
  // ============================================================================

  const handleInsertRow = useCallback(async () => {
    if (!formId) return
    try {
      const newRow = await tableV2Api.insertRow(formId)
      setRows((prev) => [...prev, newRow])
      toast.success('Nova linha adicionada')
    } catch (err: any) {
      toast.error('Erro ao inserir linha: ' + err.message)
    }
  }, [formId])

  // ============================================================================
  // Column management
  // ============================================================================

  const configDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingConfigRef = useRef<Record<string, any>>({})
  const formIdRef = useRef(formId)
  useEffect(() => { formIdRef.current = formId }, [formId])

  const flushColumnConfig = useCallback(() => {
    if (!formIdRef.current) return
    const pending = { ...pendingConfigRef.current }
    if (Object.keys(pending).length === 0) return
    pendingConfigRef.current = {}
    if (configDebounceRef.current) { clearTimeout(configDebounceRef.current); configDebounceRef.current = null }
    tableV2Api.updateColumnConfig(formIdRef.current, pending).catch((err: any) => {
      console.warn('Erro ao salvar config de colunas:', err.message)
    })
  }, [])

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!formIdRef.current) return
      const pending = { ...pendingConfigRef.current }
      if (Object.keys(pending).length === 0) return
      pendingConfigRef.current = {}
      if (configDebounceRef.current) { clearTimeout(configDebounceRef.current); configDebounceRef.current = null }
      const url = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001'}/api/v2/forms/${formIdRef.current}/table/columns/config`
      const token = localStorage.getItem('japhub_token')
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      fetch(url, { method: 'PATCH', headers, body: JSON.stringify(pending), keepalive: true }).catch(() => {})
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [])

  const persistColumnConfig = useCallback(
    (columnId: string, cfg: Record<string, any>) => {
      pendingConfigRef.current[columnId] = {
        ...(pendingConfigRef.current[columnId] || {}),
        ...cfg,
      }
      if (configDebounceRef.current) clearTimeout(configDebounceRef.current)
      configDebounceRef.current = setTimeout(flushColumnConfig, 400)
    },
    [flushColumnConfig]
  )

  const handleColumnUpdate = useCallback(
    async (columnId: string, updates: Partial<TableColumn>) => {
      setColumns((prev) =>
        prev.map((c) => (c.id === columnId ? { ...c, ...updates } : c))
      )

      if (!formId) return

      const col = columns.find((c) => c.id === columnId)

      const globalCfg: Record<string, any> = {}
      if ('pinned' in updates) globalCfg.pinned = updates.pinned
      if ('visible' in updates) globalCfg.visible = updates.visible
      if ('width' in updates) globalCfg.width = updates.width
      if ('label' in updates) globalCfg.labelOverride = updates.label
      if ('colorConfig' in updates) globalCfg.colorConfig = updates.colorConfig
      if ('defaultValue' in updates) globalCfg.defaultValue = updates.defaultValue

      if (Object.keys(globalCfg).length > 0) {
        persistColumnConfig(columnId, globalCfg)
      }

      const viewUpdates: Record<string, any> = {}
      if ('pinned' in updates) viewUpdates.pinned = updates.pinned
      if ('visible' in updates) viewUpdates.visible = updates.visible
      if ('width' in updates) viewUpdates.width = updates.width
      if (Object.keys(viewUpdates).length > 0) {
        updateActiveViewColumns(columnId, viewUpdates)
      }

      if (col?.isCustom) {
        const CUSTOM_KEYS: (keyof TableColumn)[] = ['editable', 'options', 'colorConfig']
        const hasCustomChange = CUSTOM_KEYS.some((k) => k in updates)
        if (hasCustomChange) {
          try {
            await tableV2Api.updateColumn(formId, columnId, updates as any)
          } catch (err: any) {
            toast.error('Erro ao salvar alteração na coluna: ' + err.message)
            loadData()
          }
        }
      }
    },
    [formId, loadData, columns, persistColumnConfig, updateActiveViewColumns]
  )

  // Ref para debounce de persistência de largura (evita N chamadas por segundo durante drag)
  const resizeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const handleColumnResize = useCallback(
    (columnId: string, width: number) => {
      setColumns((prev) =>
        prev.map((c) => (c.id === columnId ? { ...c, width } : c))
      )
      if (!formId) return
      if (resizeDebounceRef.current) clearTimeout(resizeDebounceRef.current)
      resizeDebounceRef.current = setTimeout(() => {
        persistColumnConfig(columnId, { width })
        updateActiveViewColumns(columnId, { width })
      }, 300)
    },
    [formId, persistColumnConfig, updateActiveViewColumns]
  )

  const handleDeleteColumn = useCallback(
    async (columnId: string) => {
      if (!formId) return
      try {
        await tableV2Api.deleteColumn(formId, columnId)
        setColumns((prev) => prev.filter((c) => c.id !== columnId))
        setSelectedColumnId(null)
        toast.success('Coluna excluída')
      } catch (err: any) {
        toast.error('Erro ao excluir coluna: ' + err.message)
      }
    },
    [formId]
  )

  const handleAddColumn = useCallback(
    async (newCol: {
      label: string
      key: string
      type: TableColumn['type']
      options?: string[]
      colorConfig?: Record<string, { background: string; text: string; border: string }>
      width: number
    }) => {
      if (!formId) return
      const created = await tableV2Api.createColumn(formId, {
        ...newCol,
        visible: true,
        pinned: false,
        sortable: true,
        editable: true,
        isSystem: false,
        isCustom: true,
      })
      setColumns((prev) => [...prev, created as TableColumn])
      toast.success('Coluna adicionada com sucesso!')
    },
    [formId]
  )

  // ============================================================================
  // Approve / Reject (usando endpoints dedicados para consistência)
  // ============================================================================

  const handleApprove = useCallback(
    async (rowId: string) => {
      if (!formId) return
      // Atualização otimista
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, approvalStatus: 'approved' } : r))
      )
      try {
        // Usar endpoint dedicado de aprovação (registra aprovador, executa integrações)
        await tableV2Api.approveSubmission(rowId)
        toast.success('Submissão aprovada com sucesso')
        setDetailRowId(null) // Fechar modal após ação
      } catch (err: any) {
        toast.error('Erro ao aprovar: ' + err.message)
        // Reverter atualização otimista em caso de erro
        loadData()
      }
    },
    [formId, loadData]
  )

  const handleReject = useCallback(
    async (rowId: string) => {
      if (!formId) return
      // Atualização otimista
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, approvalStatus: 'rejected' } : r))
      )
      try {
        // Usar endpoint dedicado de rejeição (registra aprovador, executa integrações)
        await tableV2Api.rejectSubmission(rowId)
        toast.success('Submissão rejeitada')
        setDetailRowId(null) // Fechar modal após ação
      } catch (err: any) {
        toast.error('Erro ao rejeitar: ' + err.message)
        // Reverter atualização otimista em caso de erro
        loadData()
      }
    },
    [formId, loadData]
  )

  // ============================================================================
  // Bulk actions (usando endpoints dedicados com tratamento de erros individual)
  // ============================================================================

  const handleBulkApprove = useCallback(async () => {
    if (!formId || selectedRowIds.size === 0) return
    const count = selectedRowIds.size
    if (!window.confirm(`Aprovar ${count} submissão(ões) selecionada(s)?`)) return
    const ids = Array.from(selectedRowIds)
    toast.loading(`Aprovando ${count} submissão(ões)...`, { id: 'bulk-approve' })
    try {
      // Usar bulk approve que trata erros individuais
      const result = await tableV2Api.bulkApprove(ids)
      
      // Atualizar apenas as que foram aprovadas com sucesso
      if (result.succeeded.length > 0) {
        const succeededSet = new Set(result.succeeded)
        setRows((prev) =>
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, approvalStatus: 'approved' } : r))
        )
      }
      
      // Feedback ao usuário
      if (result.failed.length === 0) {
        toast.success(`${result.succeeded.length} submissão(ões) aprovada(s)`, { id: 'bulk-approve' })
      } else if (result.succeeded.length === 0) {
        toast.error(`Falha ao aprovar: ${result.failed[0].error}`, { id: 'bulk-approve' })
      } else {
        toast.success(
          `${result.succeeded.length} aprovada(s), ${result.failed.length} falha(s)`,
          { id: 'bulk-approve' }
        )
      }
      
      // Limpar seleção das que foram processadas com sucesso
      setSelectedRowIds((prev) => {
        const newSet = new Set(prev)
        result.succeeded.forEach((id) => newSet.delete(id))
        return newSet
      })
    } catch (err: any) {
      toast.error('Erro ao aprovar em massa: ' + err.message, { id: 'bulk-approve' })
      loadData()
    }
  }, [formId, selectedRowIds, loadData])

  const handleBulkReject = useCallback(async () => {
    if (!formId || selectedRowIds.size === 0) return
    const count = selectedRowIds.size
    if (!window.confirm(`Rejeitar ${count} submissão(ões) selecionada(s)?`)) return
    const ids = Array.from(selectedRowIds)
    toast.loading(`Rejeitando ${count} submissão(ões)...`, { id: 'bulk-reject' })
    try {
      // Usar bulk reject que trata erros individuais
      const result = await tableV2Api.bulkReject(ids)
      
      // Atualizar apenas as que foram rejeitadas com sucesso
      if (result.succeeded.length > 0) {
        const succeededSet = new Set(result.succeeded)
        setRows((prev) =>
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, approvalStatus: 'rejected' } : r))
        )
      }
      
      // Feedback ao usuário
      if (result.failed.length === 0) {
        toast.success(`${result.succeeded.length} submissão(ões) rejeitada(s)`, { id: 'bulk-reject' })
      } else if (result.succeeded.length === 0) {
        toast.error(`Falha ao rejeitar: ${result.failed[0].error}`, { id: 'bulk-reject' })
      } else {
        toast.success(
          `${result.succeeded.length} rejeitada(s), ${result.failed.length} falha(s)`,
          { id: 'bulk-reject' }
        )
      }
      
      // Limpar seleção das que foram processadas com sucesso
      setSelectedRowIds((prev) => {
        const newSet = new Set(prev)
        result.succeeded.forEach((id) => newSet.delete(id))
        return newSet
      })
    } catch (err: any) {
      toast.error('Erro ao rejeitar em massa: ' + err.message, { id: 'bulk-reject' })
      loadData()
    }
  }, [formId, selectedRowIds, loadData])

  const handleBulkDelete = useCallback(async () => {
    if (!formId || selectedRowIds.size === 0) return
    const count = selectedRowIds.size
    if (!window.confirm(`Excluir permanentemente ${count} linha(s) selecionada(s)? Esta ação não pode ser desfeita.`)) return
    const ids = Array.from(selectedRowIds)
    toast.loading(`Excluindo ${count} linha(s)...`, { id: 'bulk-delete' })
    try {
      const result = await tableV2Api.bulkDelete(ids)

      if (result.succeeded.length > 0) {
        const succeededSet = new Set(result.succeeded)
        setRows((prev) => prev.filter((r) => !succeededSet.has(r.id)))
        setSelectedRowIds((prev) => {
          const newSet = new Set(prev)
          result.succeeded.forEach((id) => newSet.delete(id))
          return newSet
        })
      }

      if (result.failed.length === 0) {
        toast.success(`${result.succeeded.length} linha(s) excluída(s)`, { id: 'bulk-delete' })
      } else if (result.succeeded.length === 0) {
        toast.error(`Falha ao excluir: ${result.failed[0].error}`, { id: 'bulk-delete' })
      } else {
        toast.success(
          `${result.succeeded.length} excluída(s), ${result.failed.length} falha(s)`,
          { id: 'bulk-delete' }
        )
      }
    } catch (err: any) {
      toast.error('Erro ao excluir: ' + err.message, { id: 'bulk-delete' })
      loadData()
    }
  }, [formId, selectedRowIds, loadData])

  // ============================================================================
  // Export CSV
  // ============================================================================

  const handleExportCSV = useCallback(() => {
    const visibleCols = columns.filter((c) => c.visible)
    // Usa processedRows (com filtros/busca/sort aplicados) em vez de rows brutos
    const exportRows = gridRef.current?.getProcessedRows() ?? rows
    const header = visibleCols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',')
    const csvRows = exportRows.map((row) =>
      visibleCols
        .map((col) => {
          const val = row[col.key]
          if (val == null) return '""'
          const str = String(val).replace(/"/g, '""')
          return `"${str}"`
        })
        .join(',')
    )
    const csv = [header, ...csvRows].join('\n')
    const BOM = '\uFEFF' // UTF-8 BOM for Excel
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${meta?.title || 'tabela'}_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    const filtered = exportRows.length !== rows.length
    toast.success(filtered
      ? `CSV exportado: ${exportRows.length} linha(s) filtrada(s) de ${rows.length} total`
      : `CSV exportado com sucesso (${exportRows.length} linha(s))`
    )
  }, [columns, rows, meta, gridRef])

  // ============================================================================
  // Views
  // ============================================================================

  const handleSaveView = useCallback(() => {
    const name = prompt('Nome da view:')
    if (!name?.trim()) return
    saveView(name.trim(), columns, filters, sorts[0] ?? null)
    toast.success('View salva!')
  }, [columns, filters, sorts, saveView])

  const handleApplyView = useCallback(
    (view: TableView) => {
      const applied = applyView(view.id)
      if (!applied) return
      setColumns((prev) => {
        const newCols = [...prev]
        for (const vc of applied.columns) {
          const idx = newCols.findIndex((c) => c.id === vc.id)
          if (idx !== -1) {
            newCols[idx] = { ...newCols[idx], visible: vc.visible, pinned: vc.pinned, width: vc.width }
          }
        }
        return newCols
      })
      setFilters(applied.filters)
      setSorts(applied.sort ? [applied.sort] : [])
      toast.success(`View "${applied.name}" aplicada`)
    },
    [applyView]
  )

  const handleResetView = useCallback(() => {
    setActiveViewId(null)
    setFilters([])
    setSorts([])
    loadData()
    toast.success('View desselecionada')
  }, [setActiveViewId, loadData])

  // ============================================================================
  // Context menu
  // ============================================================================

  const handleContextMenu = useCallback(
    (e: React.MouseEvent, target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }) => {
      setContextMenu({ x: e.clientX, y: e.clientY, target })
    },
    []
  )

  const selectedColumn = useMemo(
    () => (selectedColumnId ? columns.find((c) => c.id === selectedColumnId) || null : null),
    [selectedColumnId, columns]
  )

  const columnMenuTarget = useMemo(
    () => (columnMenu ? columns.find((c) => c.id === columnMenu.columnId) || null : null),
    [columnMenu, columns]
  )

  // ============================================================================
  // UI callbacks estáveis (evitam re-renders de sub-componentes memoizados)
  // ============================================================================

  const handleOpenShare = useCallback(() => setShowShare(true), [])
  const handleCloseShare = useCallback(() => setShowShare(false), [])
  const handleToggleFilters = useCallback(() => setShowFilters((v) => !v), [])
  const handleCloseFilters = useCallback(() => setShowFilters(false), [])
  const handleCloseSelectedColumn = useCallback(() => setSelectedColumnId(null), [])
  const handleCloseDetailRow = useCallback(() => setDetailRowId(null), [])
  const handleOpenAddColumn = useCallback(() => setShowAddColumn(true), [])
  const handleCloseAddColumn = useCallback(() => setShowAddColumn(false), [])
  const handleCloseContextMenu = useCallback(() => setContextMenu(null), [])

  const handleToggleColumnVisibility = useCallback((colId: string) => {
    setColumns((prev) =>
      prev.map((c) => (c.id === colId ? { ...c, visible: !c.visible } : c))
    )
  }, [])

  const handleGridCopy = useCallback(() => gridRef.current?.copySelection(), [])
  const handleGridPaste = useCallback(() => gridRef.current?.pasteSelection(), [])
  const handleGridClear = useCallback(() => gridRef.current?.clearSelection(), [])

  const handleDeleteRow = useCallback(
    async (rowId: string) => {
      if (!window.confirm('Excluir esta linha permanentemente? Esta ação não pode ser desfeita.')) return
      try {
        await tableV2Api.deleteRow(rowId)
        setRows((prev) => prev.filter((r) => r.id !== rowId))
        setSelectedRowIds((prev) => {
          const newSet = new Set(prev)
          newSet.delete(rowId)
          return newSet
        })
        toast.success('Linha excluída')
      } catch (err: any) {
        toast.error('Erro ao excluir linha: ' + err.message)
      }
    },
    []
  )

  const handleDownloadRowPdf = useCallback(
    async (rowId: string) => {
      const row = rows.find((r) => r.id === rowId)
      if (!row) return
      try {
        const { generateSubmissionPdfFromRow } = await import('../utils/submissionPdf')
        const dataCols = columns.filter((c) => !c.isSystem)
        await generateSubmissionPdfFromRow({
          row,
          columns: dataCols,
          formTitle: meta?.title || 'Formulário',
          submitter: row['submitter.name'] || row['_submitterName'] || 'Desconhecido',
          submitterEmail: row['submitter.email'] || row['_submitterEmail'] || '',
          submittedAt: row['submittedAt'] || row['_submittedAt'] || row['createdAt'],
          status: meta?.requiresApproval ? row['approvalStatus'] : undefined,
        })
      } catch (err: any) {
        if (err?.message?.includes('dynamically imported module') || err?.message?.includes('Failed to fetch')) {
          toast.error('Versão desatualizada. Recarregando a página...')
          setTimeout(() => window.location.reload(), 1500)
          return
        }
        toast.error('Erro ao gerar PDF: ' + err.message)
      }
    },
    [rows, columns, meta]
  )

  const columnOrderDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const persistColumnOrder = useCallback(
    (newCols: TableColumn[]) => {
      if (!formId) return
      if (columnOrderDebounceRef.current) clearTimeout(columnOrderDebounceRef.current)
      columnOrderDebounceRef.current = setTimeout(() => {
        const order = newCols.map((c) => c.id)
        tableV2Api.updateColumnOrder(formId, order).catch((err: any) => {
          console.warn('Erro ao salvar ordem das colunas:', err.message)
        })
      }, 300)
    },
    [formId]
  )

  const handleColumnReorder = useCallback(
    (sourceColId: string, targetColId: string) => {
      setColumns((prev) => {
        const newCols = [...prev]
        const srcIdx = newCols.findIndex((c) => c.id === sourceColId)
        const tgtIdx = newCols.findIndex((c) => c.id === targetColId)
        if (srcIdx === -1 || tgtIdx === -1 || srcIdx === tgtIdx) return prev
        const [moved] = newCols.splice(srcIdx, 1)
        newCols.splice(tgtIdx, 0, moved)
        persistColumnOrder(newCols)
        return newCols
      })
    },
    [persistColumnOrder]
  )

  const handleMoveColumnLeft = useCallback(
    (colId: string) => {
      setColumns((prev) => {
        const visibleIds = prev.filter((c) => c.visible).map((c) => c.id)
        const visIdx = visibleIds.indexOf(colId)
        if (visIdx <= 0) return prev
        const prevVisibleId = visibleIds[visIdx - 1]
        const newCols = [...prev]
        const srcIdx = newCols.findIndex((c) => c.id === colId)
        const tgtIdx = newCols.findIndex((c) => c.id === prevVisibleId)
        if (srcIdx === -1 || tgtIdx === -1) return prev
        const [moved] = newCols.splice(srcIdx, 1)
        newCols.splice(tgtIdx, 0, moved)
        persistColumnOrder(newCols)
        return newCols
      })
    },
    [persistColumnOrder]
  )

  const handleMoveColumnRight = useCallback(
    (colId: string) => {
      setColumns((prev) => {
        const visibleIds = prev.filter((c) => c.visible).map((c) => c.id)
        const visIdx = visibleIds.indexOf(colId)
        if (visIdx === -1 || visIdx >= visibleIds.length - 1) return prev
        const nextVisibleId = visibleIds[visIdx + 1]
        const newCols = [...prev]
        const srcIdx = newCols.findIndex((c) => c.id === colId)
        const tgtIdx = newCols.findIndex((c) => c.id === nextVisibleId)
        if (srcIdx === -1 || tgtIdx === -1) return prev
        const [moved] = newCols.splice(srcIdx, 1)
        newCols.splice(tgtIdx + (tgtIdx > srcIdx ? 0 : 1), 0, moved)
        persistColumnOrder(newCols)
        return newCols
      })
    },
    [persistColumnOrder]
  )

  const handleHideColumn = useCallback(
    (id: string) => handleColumnUpdate(id, { visible: false }),
    [handleColumnUpdate]
  )
  const handlePinColumn = useCallback(
    (id: string) => handleColumnUpdate(id, { pinned: true }),
    [handleColumnUpdate]
  )
  const handleUnpinColumn = useCallback(
    (id: string) => handleColumnUpdate(id, { pinned: false }),
    [handleColumnUpdate]
  )
  const handleEditColumnFromMenu = useCallback((id: string) => setSelectedColumnId(id), [])

  const handleClearSorts = useCallback(() => setSorts([]), [])

  const handleSortColumn = useCallback((id: string) => {
    setSorts((prev) => {
      const existing = prev.find((s) => s.columnId === id)
      if (!existing) return [...prev, { columnId: id, direction: 'asc' }]
      if (existing.direction === 'asc') return prev.map((s) => s.columnId === id ? { ...s, direction: 'desc' } : s)
      return prev.filter((s) => s.columnId !== id)
    })
  }, [])

  const handleSortColumnAsc = useCallback((id: string) => {
    setSorts((prev) => {
      const without = prev.filter((s) => s.columnId !== id)
      return [...without, { columnId: id, direction: 'asc' as const }]
    })
  }, [])

  const handleSortColumnDesc = useCallback((id: string) => {
    setSorts((prev) => {
      const without = prev.filter((s) => s.columnId !== id)
      return [...without, { columnId: id, direction: 'desc' as const }]
    })
  }, [])

  const handleRenameColumn = useCallback((id: string) => {
    const col = columns.find((c) => c.id === id)
    if (!col) return
    const newLabel = window.prompt('Novo nome da coluna:', col.label)
    if (newLabel && newLabel.trim() && newLabel.trim() !== col.label) {
      handleColumnUpdate(id, { label: newLabel.trim() })
    }
  }, [columns, handleColumnUpdate])

  const handleOpenColumnMenu = useCallback((columnId: string, anchorRect?: { x: number; y: number; bottom: number }) => {
    if (anchorRect) {
      setColumnMenu({ columnId, anchorRect })
    } else {
      setSelectedColumnId(columnId)
    }
  }, [])

  const handleCloseColumnMenu = useCallback(() => setColumnMenu(null), [])

  const handleNavForms = useCallback(() => navigate('/forms/manage'), [navigate])
  const handleNavInbox = useCallback(
    () => navigate(`/forms/${formId}/inbox`),
    [navigate, formId]
  )

  const handleAddColumnForRole = useMemo(
    () => (hasMinRole(userRole, 'admin') ? handleOpenAddColumn : undefined),
    [userRole, handleOpenAddColumn]
  )

  const isAdmin = hasMinRole(userRole, 'admin')
  const isEditor = hasMinRole(userRole, 'editor')
  const hiddenCount = columns?.filter((c) => !c.visible && (!c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status')).length || 0
  const hasBulk = selectedRowIds.size > 0 && isEditor

  useEffect(() => {
    if (!isFullscreen) return
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isFullscreen])

  // Dropdown click-outside handler
  useEffect(() => {
    if (!showViews && !showColumns && !showRowHeight) return
    const handleClick = (e: MouseEvent) => {
      const t = e.target as Node
      if (showViews && viewsBtnRef.current && !viewsBtnRef.current.contains(t) && viewsMenuRef.current && !viewsMenuRef.current.contains(t)) setShowViews(false)
      if (showColumns && columnsBtnRef.current && !columnsBtnRef.current.contains(t) && columnsMenuRef.current && !columnsMenuRef.current.contains(t)) setShowColumns(false)
      if (showRowHeight && rowHeightBtnRef.current && !rowHeightBtnRef.current.contains(t) && rowHeightMenuRef.current && !rowHeightMenuRef.current.contains(t)) setShowRowHeight(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showViews, showColumns, showRowHeight])

  useEffect(() => {
    if (showViews && viewsBtnRef.current) {
      const rect = viewsBtnRef.current.getBoundingClientRect()
      setViewsPos({
        top: Math.min(rect.bottom + 8, window.innerHeight - 260),
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 240)),
      })
    }
  }, [showViews])

  useEffect(() => {
    if (showColumns && columnsBtnRef.current) {
      const rect = columnsBtnRef.current.getBoundingClientRect()
      setColumnsPos({
        top: Math.min(rect.bottom + 8, window.innerHeight - 300),
        right: Math.max(8, window.innerWidth - rect.right),
      })
    }
  }, [showColumns])

  useEffect(() => {
    if (showRowHeight && rowHeightBtnRef.current) {
      const rect = rowHeightBtnRef.current.getBoundingClientRect()
      setRowHeightPos({
        top: Math.min(rect.bottom + 8, window.innerHeight - 160),
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 190)),
      })
    }
  }, [showRowHeight])

  // Stats description for the header
  const statsDescription = useMemo(() => {
    const parts: string[] = [`${stats.total} registro${stats.total !== 1 ? 's' : ''}`]
    if (meta?.requiresApproval) {
      if (stats.pending > 0) parts.push(`${stats.pending} pendente${stats.pending !== 1 ? 's' : ''}`)
      if (stats.approved > 0) parts.push(`${stats.approved} aprovado${stats.approved !== 1 ? 's' : ''}`)
      if (stats.rejected > 0) parts.push(`${stats.rejected} rejeitado${stats.rejected !== 1 ? 's' : ''}`)
    }
    return parts.join(' · ')
  }, [stats, meta?.requiresApproval])

  // PageHeader for DashboardLayout header slot
  const tableHeader = useMemo(() => (
    <PageHeader
      variant="screen"
      title={meta?.title || 'Tabela'}
      description={statsDescription}
    />
  ), [meta?.title, statsDescription])

  // ============================================================================
  // Toolbar JSX: customActions (left tools) + rightActions (right tools)
  // ============================================================================

  const toolbarCustomActions = useMemo(() => (
    <div className="flex items-center gap-2 flex-shrink-0 flex-wrap gap-y-1">
      {/* Filter toggle */}
      <button
        type="button"
        onClick={handleToggleFilters}
        className={clsx(
          DesignTokens.projectTab.pill,
          filters.length > 0 ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
        )}
      >
        <Filter className="w-4 h-4" />
        <span>Filtrar</span>
        {filters.length > 0 && (
          <span className="bg-white text-zinc-900 text-xs font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
            {filters.length}
          </span>
        )}
      </button>

      {/* Sort indicator */}
      {sorts.length > 0 && (
        <button
          type="button"
          onClick={handleClearSorts}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillActive)}
        >
          <ArrowUpDown className="w-4 h-4" />
          <span>Ordenado</span>
          {sorts.length > 1 && (
            <span className="bg-white text-zinc-900 text-xs font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
              {sorts.length}
            </span>
          )}
          <X className="w-3 h-3 opacity-70" />
        </button>
      )}

      {/* Views dropdown */}
      <div className="hidden sm:block">
        <button
          ref={viewsBtnRef}
          type="button"
          onClick={() => setShowViews(!showViews)}
          className={clsx(
            DesignTokens.projectTab.pill,
            activeViewId ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
          )}
        >
          <Layers className="w-4 h-4" />
          <span className="hidden md:inline">Views</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {showViews && ReactDOM.createPortal(
          <div ref={viewsMenuRef} className="fixed w-56 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: viewsPos.top, left: viewsPos.left, zIndex: 9999 }}>
            <div className="p-1.5 max-h-48 overflow-y-auto">
              {views.length === 0 ? (
                <p className="text-sm text-zinc-400 px-3 py-3 text-center">Nenhuma view salva</p>
              ) : (
                views.map((v) => (
                  <button
                    key={v.id}
                    className={clsx(
                      'w-full text-left px-3 py-2 text-sm rounded-lg transition-colors',
                      activeViewId === v.id ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50'
                    )}
                    onClick={() => { handleApplyView(v); setShowViews(false) }}
                  >
                    {v.name}
                  </button>
                ))
              )}
            </div>
            <div className="border-t border-gray-100 p-1.5 flex flex-col gap-0.5">
              {activeViewId && (
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-600 rounded-lg hover:bg-amber-50 font-medium transition-colors"
                  onClick={() => { handleResetView(); setShowViews(false) }}
                >
                  <X className="w-3.5 h-3.5" />
                  Desselecionar view
                </button>
              )}
              <button
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-900 rounded-lg hover:bg-zinc-50 font-medium transition-colors"
                onClick={() => { handleSaveView(); setShowViews(false) }}
              >
                <Plus className="w-3.5 h-3.5" />
                Salvar view atual
              </button>
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Row height dropdown */}
      <div className="hidden md:block">
        <button
          ref={rowHeightBtnRef}
          type="button"
          onClick={() => setShowRowHeight(!showRowHeight)}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
          title="Altura das linhas"
        >
          <AlignJustify className="w-4 h-4" />
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {showRowHeight && ReactDOM.createPortal(
          <div ref={rowHeightMenuRef} className="fixed w-44 bg-white rounded-xl shadow-2xl p-1.5" style={{ top: rowHeightPos.top, left: rowHeightPos.left, zIndex: 9999 }}>
            {ROW_HEIGHT_PRESETS.map((p) => (
              <button
                key={p.value}
                className={clsx(
                  'w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors',
                  rowHeight === p.value ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50'
                )}
                onClick={() => { setRowHeight(p.value); setShowRowHeight(false) }}
              >
                <span>{p.label}</span>
                <span className={clsx('text-sm tabular-nums', rowHeight === p.value ? 'text-zinc-300' : 'text-zinc-400')}>{p.value}px</span>
              </button>
            ))}
          </div>,
          document.body
        )}
      </div>

      {/* Columns visibility */}
      <div>
        <button
          ref={columnsBtnRef}
          type="button"
          onClick={() => setShowColumns(!showColumns)}
          className={clsx(
            DesignTokens.projectTab.pill,
            hiddenCount > 0 ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
          )}
        >
          <Eye className="w-4 h-4" />
          <span className="hidden sm:inline">Colunas</span>
          {hiddenCount > 0 && (
            <span className="bg-white text-zinc-900 text-xs font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
              {hiddenCount}
            </span>
          )}
        </button>
        {showColumns && ReactDOM.createPortal(
          <div ref={columnsMenuRef} className="fixed w-64 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: columnsPos.top, right: columnsPos.right, zIndex: 9999 }}>
            <div className="px-3 py-2.5 border-b border-gray-100">
              <p className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">Visibilidade de colunas</p>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5">
              {columns.filter((c) => !c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status').map((col) => (
                <button
                  key={col.id}
                  className={clsx(
                    'w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors',
                    col.visible ? 'text-zinc-900 hover:bg-zinc-50' : 'text-zinc-400 hover:bg-zinc-50'
                  )}
                  onClick={() => handleToggleColumnVisibility(col.id)}
                >
                  {col.visible ? (
                    <Eye className="w-4 h-4 text-blue-500 flex-shrink-0" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-zinc-300 flex-shrink-0" />
                  )}
                  <span className={clsx('flex-1 text-left truncate', !col.visible && 'line-through')}>{col.label}</span>
                  {col.isSystem && (
                    <span className="text-xs text-zinc-400 bg-zinc-100 px-1.5 py-0.5 rounded font-medium flex-shrink-0">sistema</span>
                  )}
                </button>
              ))}
            </div>
          </div>,
          document.body
        )}
      </div>

      {/* Add column */}
      {isAdmin && handleAddColumnForRole && (
        <button
          type="button"
          onClick={handleAddColumnForRole}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Coluna</span>
        </button>
      )}

      {/* Export CSV */}
      <button
        type="button"
        onClick={handleExportCSV}
        className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
        title="Baixar tudo como CSV"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">Baixar</span>
      </button>

      {/* Share */}
      {isAdmin && (
        <button
          type="button"
          onClick={handleOpenShare}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
        >
          <Share2 className="w-4 h-4" />
          <span className="hidden sm:inline">Compartilhar</span>
        </button>
      )}

      {/* Fullscreen toggle */}
      <button
        type="button"
        onClick={() => setIsFullscreen((f) => !f)}
        className={DesignTokens.projectTab.iconBtn}
        title={isFullscreen ? 'Sair da tela cheia (Esc)' : 'Tela cheia'}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>

      {/* Inbox link */}
      {formId && meta?.requiresApproval && stats.pending > 0 && (
        <button
          type="button"
          onClick={handleNavInbox}
          className={clsx(DesignTokens.projectTab.pill, 'bg-amber-50 text-amber-700 shadow-sm hover:bg-amber-100 hover:shadow-md')}
        >
          <Inbox className="w-4 h-4" />
          <span className="hidden sm:inline">Inbox</span>
          <span className="bg-amber-500 text-white text-xs font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
            {stats.pending}
          </span>
        </button>
      )}
    </div>
  ), [handleToggleFilters, filters.length, sorts.length, handleClearSorts, activeViewId, showViews, viewsPos, views, handleApplyView, handleResetView, handleSaveView, showRowHeight, rowHeightPos, rowHeight, showColumns, columnsPos, columns, hiddenCount, handleToggleColumnVisibility, isAdmin, handleAddColumnForRole, handleExportCSV, handleOpenShare, isFullscreen, formId, meta?.requiresApproval, stats.pending, handleNavInbox])

  // ============================================================================
  // Render - Loading
  // ============================================================================

  if (isLoading) {
    return (
      <PageTransition>
      <DashboardLayout
        user={user}
        fullWidthContent
        header={<PageHeader variant="screen" title="Tabela" description="Carregando..." />}
      >
        <div className="flex flex-1 items-center justify-center py-24">
          <LoadingSpinner />
        </div>
      </DashboardLayout>
      </PageTransition>
    )
  }

  if (error) {
    return (
      <PageTransition>
      <DashboardLayout
        user={user}
        fullWidthContent
        header={<PageHeader variant="screen" title="Tabela" description="Erro ao carregar dados" />}
      >
        <div className="flex flex-1 items-center justify-center py-24">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center border-0">
            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-900 mb-2">Erro ao carregar</h2>
            <p className="text-sm text-zinc-500 mb-6">{error}</p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={handleNavForms}
                className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
                title="Voltar"
                aria-label="Voltar"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={loadData}
                className={DesignTokens.button.primary}
              >
                <RotateCcw className="w-4 h-4" />
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      </DashboardLayout>
      </PageTransition>
    )
  }

  // ============================================================================
  // Render - Main
  // ============================================================================

  const tableContent = (
    <div
      className={clsx(
        'flex flex-col',
        isFullscreen
          ? 'fixed inset-0 z-50 bg-white p-4 sm:p-6'
          : 'flex-1 min-h-0'
      )}
    >
      <PageToolbar
        customActions={toolbarCustomActions}
        searchPlaceholder="Pesquisar na tabela..."
        searchValue={searchInput}
        onSearchChange={handleSearchChange}
      />

      {/* Bulk actions bar */}
      {hasBulk && (
        <div className="flex items-center gap-2 py-2 flex-wrap gap-y-1">
          <span className="text-sm font-semibold text-zinc-900 tabular-nums">
            {selectedRowIds.size} selecionado{selectedRowIds.size !== 1 ? 's' : ''}
          </span>
          <div className="w-px h-5 bg-zinc-200" />
          {meta?.requiresApproval && (
            <>
              <button
                type="button"
                onClick={handleBulkApprove}
                className={clsx(DesignTokens.projectTab.pill, 'bg-emerald-50 text-emerald-700 shadow-sm hover:bg-emerald-100 hover:shadow-md')}
              >
                <CheckCircle className="w-4 h-4" />
                Aprovar
              </button>
              <button
                type="button"
                onClick={handleBulkReject}
                className={clsx(DesignTokens.projectTab.pill, 'bg-red-50 text-red-600 shadow-sm hover:bg-red-100 hover:shadow-md')}
              >
                <XCircle className="w-4 h-4" />
                Rejeitar
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleBulkDelete}
            className={clsx(DesignTokens.projectTab.pill, 'bg-red-50 text-red-600 shadow-sm hover:bg-red-100 hover:shadow-md')}
          >
            <Trash2 className="w-4 h-4" />
            Excluir
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0 flex-col mt-2">
        <div className={clsx(
          'flex flex-col flex-1 min-h-0 overflow-hidden bg-white',
          isFullscreen
            ? 'rounded-xl border border-zinc-200 shadow-md'
            : 'rounded-2xl border border-gray-200 shadow-xl'
        )}>
          {/* Filter panel */}
          {showFilters && (
            <FilterPanel
              columns={columns}
              filters={filters}
              onFiltersChange={setFilters}
              onClose={handleCloseFilters}
            />
          )}

          {/* Main content: grid + properties panel */}
          <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
            <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
              <DataGridV2
                ref={gridRef}
                columns={columns}
                rows={rows}
                userRole={userRole}
                config={{ rowHeight }}
                onCellChange={handleCellChange}
                onInsertRow={handleInsertRow}
                onContextMenu={handleContextMenu}
                onColumnSelect={handleOpenColumnMenu}
                onColumnResize={handleColumnResize}
                onColumnReorder={handleColumnReorder}
                onSelectionChange={setSelectedRowIds}
                onRowClick={setDetailRowId}
                searchText={searchText}
                filters={filters}
                sorts={sorts}
                onSortsChange={setSorts}
                overlayActive={showFilters || showShare || showAddColumn || !!selectedColumnId || !!contextMenu || !!columnMenu || !!detailRowId}
                isLoadingMore={isLoadingMoreRows}
                totalServerCount={totalCount}
                isFullyLoaded={isFullyLoaded}
              />
            </div>

            {selectedColumn && (
              <GridPropertiesPanel
                column={selectedColumn}
                userRole={userRole}
                onClose={handleCloseSelectedColumn}
                onUpdateColumn={handleColumnUpdate}
                onDeleteColumn={handleDeleteColumn}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <PageTransition>
    <DashboardLayout user={user} fullWidthContent header={tableHeader}>
      {isFullscreen ? ReactDOM.createPortal(tableContent, document.body) : tableContent}

      {/* Column header dropdown menu */}
      {columnMenu && columnMenuTarget && (
        <ColumnHeaderMenu
          column={columnMenuTarget}
          anchorRect={columnMenu.anchorRect}
          userRole={userRole}
          isFirstColumn={columns.filter((c) => c.visible)[0]?.id === columnMenuTarget.id}
          isLastColumn={columns.filter((c) => c.visible).at(-1)?.id === columnMenuTarget.id}
          onClose={handleCloseColumnMenu}
          onSortAsc={handleSortColumnAsc}
          onSortDesc={handleSortColumnDesc}
          onMoveLeft={handleMoveColumnLeft}
          onMoveRight={handleMoveColumnRight}
          onPin={handlePinColumn}
          onUnpin={handleUnpinColumn}
          onHide={handleHideColumn}
          onRename={handleRenameColumn}
          onOpenProperties={handleEditColumnFromMenu}
          onDelete={handleDeleteColumn}
        />
      )}

      {/* Context menu */}
      {contextMenu && (
        <GridContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          target={contextMenu.target}
          userRole={userRole}
          onClose={handleCloseContextMenu}
          onCopy={handleGridCopy}
          onPaste={handleGridPaste}
          onClear={handleGridClear}
          onInsertRowBelow={handleInsertRow}
          onDeleteRow={canEdit ? handleDeleteRow : undefined}
          onHideColumn={handleHideColumn}
          onPinColumn={handlePinColumn}
          onUnpinColumn={handleUnpinColumn}
          onEditColumn={handleEditColumnFromMenu}
          onSortColumn={handleSortColumn}
          onMoveColumnLeft={handleMoveColumnLeft}
          onMoveColumnRight={handleMoveColumnRight}
          onViewRow={setDetailRowId}
          onDownloadRowPdf={handleDownloadRowPdf}
          isPinned={
            contextMenu.target.columnId
              ? columns.find((c) => c.id === contextMenu.target.columnId)?.pinned
              : false
          }
          isFirstColumn={
            contextMenu.target.columnId
              ? columns.filter((c) => c.visible)[0]?.id === contextMenu.target.columnId
              : false
          }
          isLastColumn={
            contextMenu.target.columnId
              ? columns.filter((c) => c.visible).at(-1)?.id === contextMenu.target.columnId
              : false
          }
        />
      )}

      {/* Submission detail modal */}
      <SubmissionDetailModal
        isOpen={!!detailRowId}
        onClose={handleCloseDetailRow}
        row={detailRow}
        columns={columns}
        userRole={userRole}
        requiresApproval={meta?.requiresApproval ?? false}
        formTitle={meta?.title}
        onApprove={handleApprove}
        onReject={handleReject}
      />

      {/* Share modal */}
      {formId && (
        <ShareModal
          formId={formId}
          isOpen={showShare}
          onClose={handleCloseShare}
        />
      )}

      {/* Add column modal */}
      <AddColumnModal
        isOpen={showAddColumn}
        onClose={handleCloseAddColumn}
        onAdd={handleAddColumn}
      />
    </DashboardLayout>
    </PageTransition>
  )
}
