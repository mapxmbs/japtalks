/**
 * FormTableV2Page - Página principal da tabela V2 dentro do dashboard-app.
 * Rota: /forms/:formId/table-v2
 * Integra: grid, toolbar, filtros, detalhes, approve/reject, export CSV, share.
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  ArrowLeft,
  Home,
  Loader2,
  Table2,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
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
import { hasMinRole } from '@japhub/shared'
import { tableV2Api, type TableMeta } from '../services/tableV2Api'
import { DataGridV2, type DataGridV2Handle } from '../components/table-v2/DataGridV2'
import { GridToolbar } from '../components/table-v2/GridToolbar'
import { GridPropertiesPanel } from '../components/table-v2/GridPropertiesPanel'
import { GridContextMenu } from '../components/table-v2/GridContextMenu'
import { FilterPanel } from '../components/table-v2/FilterPanel'
import { ShareModal } from '../components/table-v2/ShareModal'
import { SubmissionDetailModal } from '../components/table-v2/SubmissionDetailModal'
import { AddColumnModal } from '../components/table-v2/AddColumnModal'
import { useTableViews } from '../components/table-v2/hooks/useTableViews'

const ROLE_BADGE: Record<string, { label: string; cls: string }> = {
  admin: { label: 'Admin', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  editor: { label: 'Editor', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  viewer: { label: 'Leitura', cls: 'bg-gray-50 text-gray-600 border-gray-200' },
}

export const FormTableV2Page: React.FC = () => {
  const { formId } = useParams<{ formId: string }>()
  const navigate = useNavigate()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()

  // Data state
  const [meta, setMeta] = useState<TableMeta | null>(null)
  const [columns, setColumns] = useState<TableColumn[]>([])
  const [rows, setRows] = useState<TableRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Grid ref (para acessar copy/paste/clear do context menu)
  const gridRef = useRef<DataGridV2Handle>(null)

  // Grid state
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const [sorts, setSorts] = useState<SortState[]>([])
  const [rowHeight, setRowHeight] = useState(36)
  const [filters, setFilters] = useState<ColumnFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)

  // Debounce da busca
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => setSearchText(text), 250)
  }, [])

  // Selection
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set())

  // Panels
  const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null)
  const [showShare, setShowShare] = useState(false)
  const [showAddColumn, setShowAddColumn] = useState(false)

  // Detail modal
  const [detailRowId, setDetailRowId] = useState<string | null>(null)

  // Context menu
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    target: { type: 'cell' | 'row' | 'column'; rowId?: string; columnId?: string }
  } | null>(null)

  // Views
  const { views, activeViewId, saveView, applyView, setActiveViewId } = useTableViews({
    formId: formId || '',
    userId: user?.id,
  })

  const userRole: TableRole = (meta?.userRole as TableRole) || 'viewer'
  const roleBadge = ROLE_BADGE[userRole] || ROLE_BADGE.viewer
  const canEdit = hasMinRole(userRole, 'editor')

  // Stats
  const stats = useMemo(() => {
    let pending = 0, approved = 0, rejected = 0
    for (const r of rows) {
      const s = (r['_status'] ?? r['status']) as string | undefined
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
      navigate('/login')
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
      if (err.message?.includes('não encontrado') || err.message?.includes('404')) {
        navigate('/forms')
      }
    } finally {
      setIsLoading(false)
    }
  }, [formId, navigate])

  // ============================================================================
  // Cell change
  // ============================================================================

  const handleCellChange = useCallback(
    async (rowId: string, columnKey: string, value: any) => {
      if (!formId) return
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, [columnKey]: value } : r))
      )
      try {
        await tableV2Api.updateRow(formId, rowId, { [columnKey]: value })
      } catch (err: any) {
        toast.error('Erro ao salvar: ' + err.message)
        loadData()
      }
    },
    [formId, loadData]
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

  const handleColumnUpdate = useCallback(
    async (columnId: string, updates: Partial<TableColumn>) => {
      // Atualização otimista local
      setColumns((prev) =>
        prev.map((c) => (c.id === columnId ? { ...c, ...updates } : c))
      )
      // Persistir opções/colorConfig no backend quando presentes
      if (formId && (updates.options !== undefined || updates.colorConfig !== undefined)) {
        try {
          await tableV2Api.updateColumn(formId, columnId, updates as any)
        } catch (err: any) {
          toast.error('Erro ao salvar opções: ' + err.message)
          // Reverter para dados do servidor em caso de erro
          loadData()
        }
      }
    },
    [formId, loadData]
  )

  const handleColumnResize = useCallback(
    (columnId: string, width: number) => {
      setColumns((prev) =>
        prev.map((c) => (c.id === columnId ? { ...c, width } : c))
      )
    },
    []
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
        prev.map((r) => (r.id === rowId ? { ...r, _status: 'approved', status: 'approved' } : r))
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
        prev.map((r) => (r.id === rowId ? { ...r, _status: 'rejected', status: 'rejected' } : r))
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
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, _status: 'approved', status: 'approved' } : r))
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
          prev.map((r) => (succeededSet.has(r.id) ? { ...r, _status: 'rejected', status: 'rejected' } : r))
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
    if (!window.confirm(`Limpar ${selectedRowIds.size} linha(s) selecionada(s)?`)) return
    const ids = Array.from(selectedRowIds)
    try {
      const rowMap = new Map(rows.map((r) => [r.id, r]))
      await Promise.all(
        ids.map((id) => {
          const row = rowMap.get(id)
          if (!row) return Promise.resolve()
          // Limpar todos os campos editáveis
          const fields: Record<string, any> = {}
          columns.filter((c) => !c.isSystem && c.editable !== false).forEach((c) => {
            fields[c.key] = ''
          })
          return Object.keys(fields).length > 0
            ? tableV2Api.updateRow(formId, id, fields)
            : Promise.resolve()
        })
      )
      toast.success(`${ids.length} linha(s) limpas`)
      loadData()
    } catch (err: any) {
      toast.error('Erro: ' + err.message)
      loadData()
    }
  }, [formId, selectedRowIds, rows, columns, loadData])

  // ============================================================================
  // Export CSV
  // ============================================================================

  const handleExportCSV = useCallback(() => {
    const visibleCols = columns.filter((c) => c.visible)
    const header = visibleCols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',')
    const csvRows = rows.map((row) =>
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
    toast.success('CSV exportado com sucesso')
  }, [columns, rows, meta])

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

  const handleNavHome = useCallback(() => navigate('/'), [navigate])
  const handleNavForms = useCallback(() => navigate('/forms'), [navigate])
  const handleNavInbox = useCallback(
    () => navigate(`/forms/${formId}/inbox`),
    [navigate, formId]
  )

  const handleAddColumnForRole = useMemo(
    () => (hasMinRole(userRole, 'admin') ? handleOpenAddColumn : undefined),
    [userRole, handleOpenAddColumn]
  )

  // ============================================================================
  // Render - Loading
  // ============================================================================

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-white shadow-lg shadow-gray-200/50 flex items-center justify-center">
              <Table2 className="w-8 h-8 text-blue-500" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center shadow-sm">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">Carregando tabela...</p>
            <p className="text-[12px] text-gray-400 mt-1">Buscando dados e permissões</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 max-w-md w-full text-center border border-gray-100">
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Erro ao carregar</h2>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleNavForms}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <button
              onClick={loadData}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================================
  // Render - Main
  // ============================================================================

  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">
      {/* Page header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6">
        <div className="flex items-center justify-between h-12">
          <nav className="flex items-center gap-1.5 min-w-0 text-sm">
            <button
              onClick={handleNavHome}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors flex-shrink-0"
              title="Dashboard"
            >
              <Home className="w-4 h-4" />
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0" />
            <button
              onClick={handleNavForms}
              className="text-gray-500 hover:text-gray-800 transition-colors whitespace-nowrap hidden sm:block"
            >
              Formulários
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300 flex-shrink-0 hidden sm:block" />
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-semibold text-gray-900 truncate max-w-[200px] sm:max-w-none">
                {meta?.title || 'Tabela'}
              </h1>
            </div>
          </nav>

          <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            {/* Stats */}
            {stats.total > 0 && (
              <div className="hidden md:flex items-center gap-3 mr-2 text-[12px]">
                <span className="text-gray-500 tabular-nums">
                  <span className="font-semibold text-gray-700">{stats.total}</span> total
                </span>
                {stats.pending > 0 && meta?.requiresApproval && (
                  <span className="flex items-center gap-1 tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    <span className="font-semibold text-amber-700">{stats.pending}</span>
                  </span>
                )}
                {stats.approved > 0 && meta?.requiresApproval && (
                  <span className="flex items-center gap-1 tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="font-semibold text-emerald-700">{stats.approved}</span>
                  </span>
                )}
                {stats.rejected > 0 && meta?.requiresApproval && (
                  <span className="flex items-center gap-1 tabular-nums">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    <span className="font-semibold text-red-700">{stats.rejected}</span>
                  </span>
                )}
              </div>
            )}

            {/* Inbox link */}
            {meta?.requiresApproval && stats.pending > 0 && formId && (
              <button
                onClick={handleNavInbox}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 transition-colors"
              >
                <Inbox className="w-3.5 h-3.5" />
                Inbox
                <span className="bg-amber-600 text-white text-[10px] font-bold min-w-[16px] h-[16px] rounded-full flex items-center justify-center px-1">
                  {stats.pending}
                </span>
              </button>
            )}

            {/* Role badge */}
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${roleBadge.cls}`}>
              {roleBadge.label}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <GridToolbar
        searchText={searchInput}
        onSearchChange={handleSearchChange}
        userRole={userRole}
        selectionCount={selectedRowIds.size}
        views={views}
        activeViewId={activeViewId}
        onApplyView={handleApplyView}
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
      />

      {/* Filter panel */}
      {showFilters && (
        <FilterPanel
          columns={columns}
          filters={filters}
          onFiltersChange={setFilters}
          onClose={handleCloseFilters}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* Grid */}
        <div className="flex-1 min-w-0 p-2 sm:p-3">
          <DataGridV2
            ref={gridRef}
            columns={columns}
            rows={rows}
            userRole={userRole}
            config={{ rowHeight }}
            onCellChange={handleCellChange}
            onInsertRow={handleInsertRow}
            onContextMenu={handleContextMenu}
            onColumnSelect={setSelectedColumnId}
            onColumnResize={handleColumnResize}
            onSelectionChange={setSelectedRowIds}
            onRowClick={setDetailRowId}
            searchText={searchText}
            filters={filters}
            sorts={sorts}
            onSortsChange={setSorts}
          />
        </div>

        {/* Properties panel */}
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
          onHideColumn={handleHideColumn}
          onPinColumn={handlePinColumn}
          onUnpinColumn={handleUnpinColumn}
          onEditColumn={handleEditColumnFromMenu}
          onSortColumn={handleSortColumn}
          isPinned={
            contextMenu.target.columnId
              ? columns.find((c) => c.id === contextMenu.target.columnId)?.pinned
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
    </div>
  )
}
