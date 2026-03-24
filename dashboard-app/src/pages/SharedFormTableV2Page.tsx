/**
 * SharedFormTableV2Page - Tabela acessada via link de compartilhamento.
 * Rota: /t/:shareToken
 * Layout minimal com design polido e estados de autenticação.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  Loader2,
  AlertTriangle,
  LogIn,
  Table2,
  Link2,
  ShieldAlert,
  RefreshCw,
  Eye,
  Edit2,
} from 'lucide-react'
import toast from 'react-hot-toast'
import type {
  TableColumn,
  TableRow,
  SortState,
  ColumnFilter,
  TableRole,
} from '@japhub/shared'
import { redirectTo } from '@japhub/shared'
import { tableV2Api, type ShareResolveResult } from '../services/tableV2Api'
import { DataGridV2 } from '../components/table-v2/DataGridV2'
import { GridToolbar } from '../components/table-v2/GridToolbar'

export const SharedFormTableV2Page: React.FC = () => {
  const { shareToken } = useParams<{ shareToken: string }>()
  const navigate = useNavigate()
  const { isAuthenticated, isLoading: authLoading } = useAuth()

  // Resolve state
  const [resolveResult, setResolveResult] = useState<ShareResolveResult | null>(null)
  const [resolveError, setResolveError] = useState<string | null>(null)

  // Data state
  const [columns, setColumns] = useState<TableColumn[]>([])
  const [rows, setRows] = useState<TableRow[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Grid state
  const [searchInput, setSearchInput] = useState('')
  const [searchText, setSearchText] = useState('')
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [sorts, setSorts] = useState<SortState[]>([])
  const [filters, setFilters] = useState<ColumnFilter[]>([])

  const handleSearchChange = useCallback((text: string) => {
    setSearchInput(text)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => setSearchText(text), 250)
  }, [])

  const userRole = (resolveResult?.role || 'viewer') as TableRole

  useEffect(() => {
    if (resolveResult?.formTitle) {
      document.title = `${resolveResult.formTitle} - JAPForm`
    }
    return () => { document.title = 'JAPForm Interno - JAPHub' }
  }, [resolveResult?.formTitle])

  // ============================================================================
  // Resolve token
  // ============================================================================

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) return
    if (!shareToken) return
    resolveToken()
  }, [isAuthenticated, authLoading, shareToken])

  const resolveToken = useCallback(async () => {
    if (!shareToken) return
    setIsLoading(true)
    setResolveError(null)
    try {
      const result = await tableV2Api.resolveShareToken(shareToken)
      setResolveResult(result)
      await loadData(result.formId)
    } catch (err: any) {
      setResolveError(err.message || 'Link inválido ou expirado')
    } finally {
      setIsLoading(false)
    }
  }, [shareToken])

  const loadData = useCallback(
    async (formId: string) => {
      try {
        const [colsData, rowsData] = await Promise.all([
          tableV2Api.getColumns(formId, shareToken),
          tableV2Api.getRows(formId, shareToken),
        ])
        setColumns(colsData as TableColumn[])
        setRows(rowsData)
      } catch (err: any) {
        setResolveError(err.message || 'Erro ao carregar dados')
      }
    },
    [shareToken]
  )

  const handleCellChange = useCallback(
    async (rowId: string, columnKey: string, value: any) => {
      if (!resolveResult?.formId || !shareToken) return
      setRows((prev) =>
        prev.map((r) => (r.id === rowId ? { ...r, [columnKey]: value } : r))
      )
      try {
        await tableV2Api.updateRow(resolveResult.formId, rowId, { [columnKey]: value }, shareToken)
      } catch (err: any) {
        toast.error('Erro ao salvar: ' + err.message)
        if (resolveResult.formId) loadData(resolveResult.formId)
      }
    },
    [resolveResult, shareToken, loadData]
  )

  // ============================================================================
  // Auth loading
  // ============================================================================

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

  // ============================================================================
  // Login required
  // ============================================================================

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100"
          style={{ animation: 'fadeInUp 300ms ease-out' }}
        >
          <style>{`
            @keyframes fadeInUp {
              from { opacity: 0; transform: translateY(12px); }
              to { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-200">
            <Table2 className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-bold text-japhub-black mb-2">Tabela compartilhada</h2>
          <p className="text-sm text-japhub-gray-medium mb-8 leading-relaxed">
            Para acessar esta tabela, faça login com sua conta Google <span className="font-medium text-japhub-gray-dark">@japura.com.br</span>
          </p>
          <button
            onClick={() => redirectTo.login()}
            className="inline-flex items-center gap-2.5 px-7 py-3 bg-japhub-gray-dark text-white rounded-xl hover:bg-black active:bg-blue-800 transition-all font-semibold text-sm shadow-lg shadow-blue-200 hover:shadow-xl hover:shadow-blue-200 w-full justify-center"
          >
            <LogIn className="w-4.5 h-4.5" />
            Fazer login com Google
          </button>
          <p className="text-[11px] text-gray-400 mt-5 flex items-center justify-center gap-1">
            <Link2 className="w-3 h-3" />
            Acesso seguro via compartilhamento
          </p>
        </div>
      </div>
    )
  }

  // ============================================================================
  // Loading data
  // ============================================================================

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
            <p className="text-sm font-medium text-japhub-gray-dark">Verificando acesso...</p>
            <p className="text-[12px] text-gray-400 mt-1">Validando link de compartilhamento</p>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================================
  // Error / denied
  // ============================================================================

  if (resolveError) {
    return (
      <div className="min-h-screen bg-japhub-gray-light flex items-center justify-center p-4">
        <div
          className="bg-white rounded-2xl shadow-xl shadow-gray-200/50 p-8 sm:p-10 max-w-md w-full text-center border border-gray-100"
          style={{ animation: 'fadeInUp 300ms ease-out' }}
        >
          <style>{`@keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }`}</style>

          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-lg font-bold text-japhub-black mb-2">Acesso negado</h2>
          <p className="text-sm text-japhub-gray-medium mb-6 leading-relaxed">{resolveError}</p>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="px-5 py-2.5 text-sm font-medium text-japhub-gray-dark bg-japhub-gray-light rounded-lg hover:bg-gray-200 transition-colors"
            >
              Ir para o Dashboard
            </button>
            <button
              onClick={resolveToken}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-black transition-colors shadow-sm shadow-blue-200"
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
                {resolveResult?.formTitle || 'Tabela'}
              </h1>
            </div>
            <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border flex items-center gap-1.5 flex-shrink-0 ${
              userRole === 'editor'
                ? 'bg-blue-50 text-japhub-gray-dark border-gray-200'
                : 'bg-japhub-gray-light text-japhub-gray-medium border-gray-200'
            }`}>
              {userRole === 'viewer' ? <Eye className="w-3 h-3" /> : <Edit2 className="w-3 h-3" />}
              {userRole === 'viewer' ? 'Somente leitura' : 'Edição'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-400 flex-shrink-0">
            <Link2 className="w-3 h-3" />
            <span className="hidden sm:inline">Compartilhado via link</span>
          </div>
        </div>
      </div>

      {/* Toolbar (minimal: sem share/views) */}
      <GridToolbar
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
        onToggleFilters={() => {}}
        onRefresh={resolveResult?.formId ? () => loadData(resolveResult.formId) : undefined}
      />

      {/* Grid */}
      <div className="flex-1 min-h-0 p-2 sm:p-3">
        <DataGridV2
          columns={columns}
          rows={rows}
          userRole={userRole}
          onCellChange={handleCellChange}
          searchText={searchText}
          filters={filters}
          sorts={sorts}
          onSortsChange={setSorts}
        />
      </div>
    </div>
  )
}
