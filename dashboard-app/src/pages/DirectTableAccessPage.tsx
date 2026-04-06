/**
 * DirectTableAccessPage - Acesso direto a uma tabela via ACL.
 * Rota: /table/:formId
 * Replica TODAS as funcionalidades de FormTableV2Page (grid, toolbar,
 * filtros, views, share, export, context menu, properties panel, bulk actions),
 * mas sem DashboardLayout — usa layout mínimo para quem não tem acesso admin.
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Loader2,
  AlertTriangle,
  LogIn,
  Table2,
  ShieldAlert,
  RefreshCw,
  ArrowLeft,
  Shield,
  Inbox,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  TableColumn,
  TableRow,
  SortState,
  ColumnFilter,
  TableView,
  TableRole,
} from '@japhub/shared'
import { hasMinRole, redirectTo } from '@japhub/shared'
import { tableV2Api, type TableMeta } from '../services/tableV2Api'
import { DataGridV2, type DataGridV2Handle } from '../components/table-v2/DataGridV2'
import { GridToolbar } from '../components/table-v2/GridToolbar'
import { GridPropertiesPanel } from '../components/table-v2/GridPropertiesPanel'
import { ColumnHeaderMenu } from '../components/table-v2/ColumnHeaderMenu'
import { GridContextMenu } from '../components/table-v2/GridContextMenu'
import { FilterPanel } from '../components/table-v2/FilterPanel'
import { ShareModal } from '../components/table-v2/ShareModal'
import { SubmissionDetailModal } from '../components/table-v2/SubmissionDetailModal'
import { AddColumnModal } from '../components/table-v2/AddColumnModal'
import { useTableViews } from '../components/table-v2/hooks/useTableViews'
import { useSubmissionStream, type SubmissionEvent } from '../hooks/useSubmissionStream'
import { DirectSidebar } from '../components/layout/DirectSidebar'

const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  admin: { label: 'Admin', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  editor: { label: 'Editor', cls: 'bg-blue-50 text-japhub-text border-gray-200' },
  viewer: { label: 'Leitura', cls: 'bg-japhub-gray-light text-japhub-gray-medium border-gray-200' },
}

export const DirectTableAccessPage: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()

  const [meta, setMeta] = useState<TableMeta | null>(null)
  const [columns, setColumns] = useState<TableColumn[]>([])
  const [rows, setRows] = useState<TableRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const gridRef = useRef<DataGridV2Handle>(null)

  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [sorts, setSorts] = useState<SortState[]>([])
  const [rowHeight, setRowHeight] = useState(36)
  const [filters, setFilters] = useState<ColumnFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => setSearchText(text), 250)
  }, [])

  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set())
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null)
  const [showShare, setShowShare] = useState(false)
  const [showAddColumn, setShowAddColumn] = useState(false)
  const [detailRowId, setDetailRowId] = useState<string | null>(null)
  // Tela cheia por padrão ao entrar na tabela
  const [isFullscreen, setIsFullscreen] = useState(true)

  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }
  } | null>(null)

  const [columnMenu, setColumnMenu] = useState<{
    columnId: string
    anchorRect: { x: number; y: number; bottom: number }
  } | null>(null)

  const { views, activeViewId, activeView, saveView, applyView, setActiveViewId } = useTableViews({
    formId: formId || '',
    userId: user?.id,
  })

  const userRole: TableRole = (meta?.userRole as TableRole) || 'viewer'
  const roleBadge = ROLE_BADGE[userRole] || ROLE_BADGE.viewer
  const canEdit = hasMinRole(userRole, 'editor')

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

  const detailRow = useMemo(
    () => (detailRowId ? rows.find((r) => r.id === detailRowId) || null : null),
    [detailRowId, rows]
  )

  // ============================================================================
  // Load data
  // ============================================================================

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) { redirectTo.loginWithRedirect(window.location.href); return }
    if (!formId) return
    loadData()
  }, [isAuthenticated, authLoading, formId])

  const loadData = useCallback(async () => {
    if (!formId) return
    setIsLoading(true)
    setError(null)
    try {
      const [metaData, colsData, rowsData] = await Promise.all([
        tableV2Api.getMeta(formId),
        tableV2Api.getColumns(formId),
        tableV2Api.getRows(formId),
      ])
      setMeta(metaData)
      setColumns(colsData as TableColumn[])
      setRows(rowsData)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados')
    } finally {
      setIsLoading(false)
    }
  }, [formId])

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
    onReconnected: loadData,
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
    [formId, loadData, columns, persistColumnConfig]
  )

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
      }, 300)
    },
    [formId, persistColumnConfig]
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
  // Approve / Reject
  // ============================================================================

  const handleApprove = useCallback(
    async (rowId: string) => {
      if (!formId) return
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, approvalStatus: 'approved' } : r))
      )
      try {
        await tableV2Api.approveSubmission(rowId)
        toast.success('Submissão aprovada com sucesso')
        setDetailRowId(null)
      } catch (err: any) {
        toast.error('Erro ao aprovar: ' + err.message)
        loadData()
      }
    },
    [formId, loadData]
  )

  const handleReject = useCallback(
    async (rowId: string) => {
      if (!formId) return
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, approvalStatus: 'rejected' } : r))
      )
      try {
        await tableV2Api.rejectSubmission(rowId)
        toast.success('Submissão rejeitada')
        setDetailRowId(null)
      } catch (err: any) {
        toast.error('Erro ao rejeitar: ' + err.message)
        loadData()
      }
    },
    [formId, loadData]
  )

  // ============================================================================
  // Bulk actions
  // ============================================================================

  const handleBulkApprove = useCallback(async () => {
    if (!formId || selectedRowIds.size === 0) return
    const count = selectedRowIds.size
    if (!window.confirm(`Aprovar ${count} submissão(ões) selecionada(s)?`)) return
    const ids = Array.from(selectedRowIds)
    toast.loading(`Aprovando ${count} submissão(ões)...`, { id: 'bulk-approve' })
    try {
      const result = await tableV2Api.bulkApprove(ids)
      if (result.succeeded.length > 0) {
        const succeededSet = new Set(result.succeeded)
        setRows((prev) =>
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, approvalStatus: 'approved' } : r))
        )
      }
      if (result.failed.length === 0) {
        toast.success(`${result.succeeded.length} submissão(ões) aprovada(s)`, { id: 'bulk-approve' })
      } else if (result.succeeded.length === 0) {
        toast.error(`Falha ao aprovar: ${result.failed[0].error}`, { id: 'bulk-approve' })
      } else {
        toast.success(`${result.succeeded.length} aprovada(s), ${result.failed.length} falha(s)`, { id: 'bulk-approve' })
      }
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
      const result = await tableV2Api.bulkReject(ids)
      if (result.succeeded.length > 0) {
        const succeededSet = new Set(result.succeeded)
        setRows((prev) =>
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, approvalStatus: 'rejected' } : r))
        )
      }
      if (result.failed.length === 0) {
        toast.success(`${result.succeeded.length} submissão(ões) rejeitada(s)`, { id: 'bulk-reject' })
      } else if (result.succeeded.length === 0) {
        toast.error(`Falha ao rejeitar: ${result.failed[0].error}`, { id: 'bulk-reject' })
      } else {
        toast.success(`${result.succeeded.length} rejeitada(s), ${result.failed.length} falha(s)`, { id: 'bulk-reject' })
      }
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
    const BOM = '\uFEFF'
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
  // UI callbacks estáveis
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

  const handleNavInbox = useCallback(
    () => navigate(`/inbox/${formId}`),
    [navigate, formId]
  )

  const handleAddColumnForRole = useMemo(
    () => (hasMinRole(userRole, 'admin') ? handleOpenAddColumn : undefined),
    [userRole, handleOpenAddColumn]
  )

  // ── Auth loading ──────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="fixed inset-0 z-[100] bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center">
          <img src={`${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/icons/LOGO%20JAPHUB%20SVG.svg`} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
          <p className="text-japhub-text text-sm font-medium">Carregando</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100"
          style={{ animation: 'fadeInUp 300ms ease-out' }}
        >
          <style>{`@keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
            <Table2 className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-japhub-black mb-2">Acesso à tabela</h2>
          <p className="text-sm text-japhub-gray-medium mb-8 leading-relaxed">
            Para acessar esta tabela, faça login com sua conta Google{' '}
            <span className="font-medium text-japhub-gray-dark">@japura.com.br</span>
          </p>
          <button
            onClick={() => redirectTo.loginWithRedirect(window.location.href)}
            className="inline-flex items-center gap-2.5 px-7 py-3 bg-japhub-gray-dark text-white rounded-xl hover:bg-black transition-all font-semibold text-sm shadow-lg shadow-blue-200 w-full justify-center"
          >
            <LogIn className="w-4.5 h-4.5" />
            Fazer login com Google
          </button>
          <p className="text-sm text-gray-400 mt-5 flex items-center justify-center gap-1">
            <Shield className="w-3 h-3" />
            Acesso seguro via permissão direta
          </p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[100] bg-japhub-gray-light flex items-center justify-center font-sans">
        <div className="text-center">
          <img src={`${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/icons/LOGO%20JAPHUB%20SVG.svg`} alt="" className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin" />
          <p className="text-japhub-text text-sm font-medium">Carregando</p>
        </div>
      </div>
    )
  }

  if (error) {
    const isDenied = error.includes('não tem acesso') || error.includes('403') || error.includes('Permissão')
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100"
          style={{ animation: 'fadeInUp 300ms ease-out' }}
        >
          <style>{`@keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
            {isDenied ? (
              <ShieldAlert className="w-8 h-8 text-red-500" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-red-500" />
            )}
          </div>
          <h2 className="text-base font-bold text-japhub-black mb-2">
            {isDenied ? 'Acesso negado' : 'Erro ao carregar'}
          </h2>
          <p className="text-sm text-japhub-gray-medium mb-6 leading-relaxed">{error}</p>
          <button
            onClick={loadData}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-black transition-colors shadow-sm shadow-blue-200"
          >
            <RefreshCw className="w-4 h-4" />
            Tentar novamente
          </button>
        </div>
      </div>
    )
  }

  // ============================================================================
  // Render principal — idêntico ao FormTableV2Page, sem DashboardLayout
  // ============================================================================

  return (
    <div
      className="flex h-screen overflow-hidden bg-japhub-gray-light"
      style={{ ['--sidebar-brand-height' as string]: '160px' }}
    >
      <DirectSidebar defaultCollapsed />
      <div className="relative z-0 flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
      <main className="flex flex-1 min-h-0 bg-japhub-gray-light p-1 sm:p-2 overflow-hidden">
        <div
          className={`flex flex-1 min-h-0 flex-col transition-[border-radius] overflow-hidden ${
            isFullscreen ? 'fixed inset-0 z-50 p-1 sm:p-2 bg-japhub-gray-light' : ''
          }`}
        >
          <div className="flex flex-1 min-h-0 flex-col rounded-2xl border-2 border-japhub-gray-dark overflow-hidden bg-japhub-gray-dark shadow-sm min-w-0">
            <GridToolbar
              title={meta?.title || 'Tabela'}
              stats={stats}
              requiresApproval={meta?.requiresApproval}
              roleBadge={roleBadge}
              onNavigateInbox={formId ? handleNavInbox : undefined}
              searchText={searchInput}
              onSearchChange={handleSearchChange}
              userRole={userRole}
              selectionCount={selectedRowIds.size}
              views={views}
              activeViewId={activeViewId}
              onApplyView={handleApplyView}
              onResetView={handleResetView}
              onSaveView={handleSaveView}
              onOpenShare={handleOpenShare}
              onBulkApprove={meta?.requiresApproval ? handleBulkApprove : undefined}
              onBulkReject={meta?.requiresApproval ? handleBulkReject : undefined}
              onBulkDelete={handleBulkDelete}
              filterCount={filters.length}
              onToggleFilters={handleToggleFilters}
              onRefresh={loadData}
              onExportCSV={handleExportCSV}
              columns={columns}
              onToggleColumnVisibility={handleToggleColumnVisibility}
              onAddColumn={handleAddColumnForRole}
              sortCount={sorts.length}
              onClearSorts={handleClearSorts}
              rowHeight={rowHeight}
              onRowHeightChange={setRowHeight}
              embedded
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen((v) => !v)}
            />

            {showFilters && (
              <FilterPanel
                columns={columns}
                filters={filters}
                onFiltersChange={setFilters}
                onClose={handleCloseFilters}
              />
            )}

            <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
              <div className="flex-1 min-w-0 min-h-0 overflow-hidden p-2 sm:p-3">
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

            {formId && (
              <ShareModal
                formId={formId}
                isOpen={showShare}
                onClose={handleCloseShare}
              />
            )}

            <AddColumnModal
              isOpen={showAddColumn}
              onClose={handleCloseAddColumn}
              onAdd={handleAddColumn}
            />
          </div>
        </div>
      </main>
      </div>
    </div>
  )
}
