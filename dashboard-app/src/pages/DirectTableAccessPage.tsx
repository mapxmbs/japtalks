/**
 * DirectTableAccessPage - Acesso direto a uma tabela via ACL.
 * Rota: /table/:formId
 * Layout mínimo (sem sidebar do dashboard) para usuários que possuem
 * acesso à tabela mas não ao JAPForm Admin.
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
  Eye,
  Edit2,
  Crown,
  Shield,
  Inbox,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  TableColumn,
  TableRow,
  SortState,
  ColumnFilter,
  TableRole,
} from '@japhub/shared'
import { hasMinRole, redirectTo } from '@japhub/shared'
import { tableV2Api, type TableMeta } from '../services/tableV2Api'
import { DataGridV2 } from '../components/table-v2/DataGridV2'
import { GridToolbar } from '../components/table-v2/GridToolbar'
import { FilterPanel } from '../components/table-v2/FilterPanel'
import { SubmissionDetailModal } from '../components/table-v2/SubmissionDetailModal'

const ROLE_BADGE: Record<string, { label: string; icon: React.ReactNode }> = {
  admin: { label: 'Admin', icon: <Crown className="w-3 h-3" /> },
  editor: { label: 'Edição', icon: <Edit2 className="w-3 h-3" /> },
  viewer: { label: 'Leitura', icon: <Eye className="w-3 h-3" /> },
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

  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [sorts, setSorts] = useState<SortState[]>([])
  const [filters, setFilters] = useState<ColumnFilter[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [detailRowId, setDetailRowId] = useState<string | null>(null)

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => setSearchText(text), 250)
  }, [])

  const userRole: TableRole = (meta?.userRole as TableRole) || 'viewer'
  const badge = ROLE_BADGE[userRole] || ROLE_BADGE.viewer

  const detailRow = useMemo(
    () => (detailRowId ? rows.find((r) => r.id === detailRowId) || null : null),
    [detailRowId, rows]
  )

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

  const handleApprove = useCallback(
    async (rowId: string, comments?: string) => {
      try {
        await tableV2Api.approveSubmission(rowId, comments)
        toast.success('Aprovado')
        loadData()
      } catch (err: any) {
        toast.error('Erro: ' + err.message)
      }
    },
    [loadData]
  )

  const handleReject = useCallback(
    async (rowId: string, comments?: string) => {
      try {
        await tableV2Api.rejectSubmission(rowId, comments)
        toast.success('Rejeitado')
        loadData()
      } catch (err: any) {
        toast.error('Erro: ' + err.message)
      }
    },
    [loadData]
  )

  // ── Auth loading ──────────────────────────────────────────────────────────

  if (authLoading) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-lg shadow-gray-200/50 flex items-center justify-center">
            <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
          </div>
          <p className="text-sm text-gray-400">Verificando autenticação...</p>
        </div>
      </div>
    )
  }

  // ── Not authenticated ─────────────────────────────────────────────────────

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
            onClick={() => redirectTo.login()}
            className="inline-flex items-center gap-2.5 px-7 py-3 bg-japhub-gray-dark text-white rounded-xl hover:bg-black transition-all font-semibold text-sm shadow-lg shadow-blue-200 w-full justify-center"
          >
            <LogIn className="w-4.5 h-4.5" />
            Fazer login com Google
          </button>
          <p className="text-[11px] text-gray-400 mt-5 flex items-center justify-center gap-1">
            <Shield className="w-3 h-3" />
            Acesso seguro via permissão direta
          </p>
        </div>
      </div>
    )
  }

  // ── Loading data ──────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-white shadow-lg shadow-gray-200/50 flex items-center justify-center">
              <Table2 className="w-8 h-8 text-blue-500" />
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-japhub-gray-dark flex items-center justify-center shadow-sm">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-japhub-gray-dark">Carregando tabela...</p>
            <p className="text-[12px] text-gray-400 mt-1">Verificando permissões</p>
          </div>
        </div>
      </div>
    )
  }

  // ── Error / Access denied ─────────────────────────────────────────────────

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
          <h2 className="text-lg font-bold text-japhub-black mb-2">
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

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="h-screen flex flex-col bg-japhub-gray-light overflow-hidden">
      {/* Minimal header */}
      <div className="flex-shrink-0 bg-white border-b border-gray-200 px-4 sm:px-6">
        <div className="flex items-center justify-between h-12">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Table2 className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-japhub-black truncate">
                {meta?.title || 'Tabela'}
              </h1>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1.5 flex-shrink-0 ${
                userRole === 'admin'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : userRole === 'editor'
                  ? 'bg-blue-50 text-japhub-gray-dark border-gray-200'
                  : 'bg-japhub-gray-light text-japhub-gray-medium border-gray-200'
              }`}
            >
              {badge.icon}
              {badge.label}
            </span>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Link
              to={`/inbox/${formId}`}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-gray-500 hover:text-japhub-gray-dark transition-colors"
            >
              <Inbox className="w-3.5 h-3.5" />
              Inbox
            </Link>
            <div className="flex items-center gap-2 text-[11px] text-gray-400">
              <Shield className="w-3 h-3" />
              <span className="hidden sm:inline">
                {user?.name || user?.email || ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <GridToolbar
        title={meta?.title || 'Tabela'}
        searchText={searchInput}
        onSearchChange={handleSearchChange}
        userRole={userRole}
        selectionCount={0}
        views={[]}
        activeViewId={null}
        onApplyView={() => {}}
        onSaveView={() => {}}
        onOpenShare={() => {}}
        filterCount={filters.length}
        onToggleFilters={() => setShowFilters((v) => !v)}
        onRefresh={loadData}
        sortCount={sorts.length}
        onClearSorts={() => setSorts([])}
      />

      {/* Filter panel */}
      {showFilters && (
        <FilterPanel
          columns={columns}
          filters={filters}
          onFiltersChange={setFilters}
          onClose={() => setShowFilters(false)}
        />
      )}

      {/* Grid */}
      <div className="flex-1 min-h-0 p-2 sm:p-3">
        <DataGridV2
          columns={columns}
          rows={rows}
          userRole={userRole}
          onCellChange={handleCellChange}
          onInsertRow={hasMinRole(userRole, 'editor') ? handleInsertRow : undefined}
          onRowClick={setDetailRowId}
          searchText={searchText}
          filters={filters}
          sorts={sorts}
          onSortsChange={setSorts}
        />
      </div>

      {/* Submission detail modal */}
      <SubmissionDetailModal
        isOpen={!!detailRowId}
        onClose={() => setDetailRowId(null)}
        row={detailRow}
        columns={columns}
        userRole={userRole}
        requiresApproval={meta?.requiresApproval ?? false}
        onApprove={handleApprove}
        onReject={handleReject}
      />
    </div>
  )
}
