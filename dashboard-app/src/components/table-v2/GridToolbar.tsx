/**
 * GridToolbar — Barra unificada (header + toolbar) da tabela V2.
 * Design refinado com 2 linhas: título/nav + ferramentas.
 */

import React, { useState, useRef, useEffect } from 'react'
import {
  Search,
  Filter,
  Share2,
  Layers,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  X,
  RefreshCw,
  Download,
  Eye,
  EyeOff,
  ArrowUpDown,
  AlignJustify,
  ArrowLeft,
  Inbox,
  ChevronDown,
} from 'lucide-react'
import type { TableRole, TableView, TableColumn } from '@japhub/shared'
import { hasMinRole } from '@japhub/shared'

interface GridToolbarProps {
  searchText: string
  onSearchChange: (text: string) => void
  userRole: TableRole
  selectionCount: number
  views: TableView[]
  activeViewId: string | null
  onApplyView: (view: TableView) => void
  onSaveView: () => void
  onOpenShare: () => void
  onBulkDelete?: () => void
  onBulkApprove?: () => void
  onBulkReject?: () => void
  filterCount: number
  onToggleFilters: () => void
  onRefresh?: () => void
  onExportCSV?: () => void
  columns?: TableColumn[]
  onToggleColumnVisibility?: (columnId: string) => void
  onAddColumn?: () => void
  sortCount?: number
  onClearSorts?: () => void
  rowHeight?: number
  onRowHeightChange?: (h: number) => void
  title?: string
  onNavigateBack?: () => void
  stats?: { total: number; pending: number; approved: number; rejected: number }
  requiresApproval?: boolean
  roleBadge?: { label: string; cls: string }
  onNavigateInbox?: () => void
}

const GridToolbarInner: React.FC<GridToolbarProps> = ({
  searchText,
  onSearchChange,
  userRole,
  selectionCount,
  views,
  activeViewId,
  onApplyView,
  onSaveView,
  onOpenShare,
  onBulkDelete,
  onBulkApprove,
  onBulkReject,
  filterCount,
  onToggleFilters,
  onRefresh,
  onExportCSV,
  columns,
  onToggleColumnVisibility,
  onAddColumn,
  sortCount = 0,
  onClearSorts,
  rowHeight = 36,
  onRowHeightChange,
  title,
  onNavigateBack,
  stats,
  requiresApproval,
  roleBadge,
  onNavigateInbox,
}) => {
  const [showViews, setShowViews] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [showRowHeight, setShowRowHeight] = useState(false)
  const viewsRef = useRef<HTMLDivElement>(null)
  const columnsRef = useRef<HTMLDivElement>(null)
  const rowHeightRef = useRef<HTMLDivElement>(null)

  const ROW_HEIGHT_PRESETS = [
    { label: 'Compacto', value: 28 },
    { label: 'Padrão',   value: 36 },
    { label: 'Espaçoso', value: 52 },
  ]
  const isAdmin = hasMinRole(userRole, 'admin')
  const isEditor = hasMinRole(userRole, 'editor')

  useEffect(() => {
    if (!showViews && !showColumns && !showRowHeight) return
    const handleClick = (e: MouseEvent) => {
      if (showViews && viewsRef.current && !viewsRef.current.contains(e.target as Node)) setShowViews(false)
      if (showColumns && columnsRef.current && !columnsRef.current.contains(e.target as Node)) setShowColumns(false)
      if (showRowHeight && rowHeightRef.current && !rowHeightRef.current.contains(e.target as Node)) setShowRowHeight(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [showViews, showColumns, showRowHeight])

  const hiddenCount = columns?.filter((c) => !c.visible && (!c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status')).length || 0
  const hasBulk = selectionCount > 0 && isEditor

  return (
    <div className="flex-shrink-0 bg-white">
      {/* ═══════════════════════════════════════════════════════════════
          ROW 1 — Header: navegação, título, stats, compartilhar
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex items-center h-[52px] px-5 border-b border-gray-200/80">
        {/* Left cluster: back + title + stats */}
        <div className="flex items-center gap-3 min-w-0">
          {onNavigateBack && (
            <button
              onClick={onNavigateBack}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-japhub-black hover:bg-japhub-gray-light transition-all flex-shrink-0"
              title="Voltar"
            >
              <ArrowLeft className="w-[18px] h-[18px]" />
            </button>
          )}

          <div className="flex items-center gap-3 min-w-0">
            {title && (
              <h1 className="text-base font-bold text-japhub-black truncate max-w-[200px] sm:max-w-[320px] leading-tight">
                {title}
              </h1>
            )}

            {stats && stats.total > 0 && (
              <div className="hidden md:flex items-center gap-1 px-2.5 py-1 rounded-full bg-japhub-gray-light border border-gray-100">
                <span className="text-[11px] font-semibold text-japhub-gray-medium tabular-nums">
                  {stats.total} registro{stats.total !== 1 ? 's' : ''}
                </span>
                {requiresApproval && (stats.pending > 0 || stats.approved > 0 || stats.rejected > 0) && (
                  <>
                    <span className="text-gray-300 mx-0.5">·</span>
                    <div className="flex items-center gap-1.5">
                      {stats.pending > 0 && (
                        <span className="flex items-center gap-0.5 text-[11px] font-semibold text-amber-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          {stats.pending}
                        </span>
                      )}
                      {stats.approved > 0 && (
                        <span className="flex items-center gap-0.5 text-[11px] font-semibold text-emerald-600">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {stats.approved}
                        </span>
                      )}
                      {stats.rejected > 0 && (
                        <span className="flex items-center gap-0.5 text-[11px] font-semibold text-red-500">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                          {stats.rejected}
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {requiresApproval && stats && stats.pending > 0 && onNavigateInbox && (
              <button
                onClick={onNavigateInbox}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg hover:bg-amber-100 hover:border-amber-300 transition-all"
              >
                <Inbox className="w-3.5 h-3.5" />
                Inbox
                <span className="bg-amber-500 text-white text-[10px] min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                  {stats.pending}
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex-1" />

        {/* Right cluster: role + refresh + share */}
        <div className="flex items-center gap-2.5 flex-shrink-0">
          {roleBadge && (
            <span className={`hidden sm:inline-flex text-[10px] font-semibold px-2.5 py-1 rounded-full border ${roleBadge.cls}`}>
              {roleBadge.label}
            </span>
          )}

          {onRefresh && (
            <button
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-japhub-gray-dark hover:bg-japhub-gray-light transition-all"
              onClick={onRefresh}
              title="Atualizar"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          {isAdmin && (
            <button
              className="inline-flex items-center gap-2 px-4 h-9 text-[13px] rounded-lg bg-gray-900 text-white hover:bg-black transition-all font-semibold shadow-sm whitespace-nowrap"
              onClick={onOpenShare}
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ROW 2 — Toolbar: pesquisa, filtros, ferramentas, exportar
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex items-center h-11 px-5 border-b border-gray-200/80 bg-japhub-gray-light/50">
        {/* --- Left group: Search + Filters --- */}
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative w-40 sm:w-52">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-japhub-gray-dark pointer-events-none" aria-hidden />
            <input
              type="text"
              placeholder="Pesquisar"
              className="w-full h-8 text-[13px] bg-white border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark transition-all placeholder:text-japhub-gray-medium shadow-sm input-with-icon-left input-with-icon-right"
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchText && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center hover:bg-japhub-gray-light text-gray-400 transition-colors"
                onClick={() => onSearchChange('')}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Separator */}
          <div className="w-px h-5 bg-gray-200/80 hidden sm:block" />

          {/* Filter */}
          <button
            className={`inline-flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium rounded-lg border transition-all whitespace-nowrap shadow-sm ${
              filterCount > 0
                ? 'bg-blue-50 border-gray-200 text-japhub-gray-dark hover:bg-blue-100'
                : 'bg-white border-gray-200 text-japhub-gray-medium hover:bg-japhub-gray-light hover:border-gray-200'
            }`}
            onClick={onToggleFilters}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filtrar</span>
            {filterCount > 0 && (
              <span className="bg-japhub-gray-dark text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                {filterCount}
              </span>
            )}
            <ChevronDown className="w-3 h-3 opacity-40 -ml-0.5" />
          </button>

          {/* Sort */}
          {sortCount > 0 && onClearSorts && (
            <button
              className="inline-flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium rounded-lg border bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-100 transition-all whitespace-nowrap shadow-sm"
              onClick={onClearSorts}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>Ordenado</span>
              {sortCount > 1 && (
                <span className="bg-violet-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                  {sortCount}
                </span>
              )}
              <X className="w-3 h-3 opacity-50 -ml-0.5" />
            </button>
          )}

          {/* Views */}
          <div className="relative hidden sm:block" ref={viewsRef}>
            <button
              className={`inline-flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium rounded-lg border transition-all whitespace-nowrap shadow-sm ${
                activeViewId
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 hover:bg-indigo-100'
                  : 'bg-white border-gray-200 text-japhub-gray-medium hover:bg-japhub-gray-light hover:border-gray-200'
              }`}
              onClick={() => setShowViews(!showViews)}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Views</span>
              <ChevronDown className="w-3 h-3 opacity-40 -ml-0.5" />
            </button>
            {showViews && (
              <div className="absolute top-full left-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-xl shadow-black/8 z-[10000] overflow-hidden">
                <div className="p-1.5 max-h-48 overflow-y-auto">
                  {views.length === 0 ? (
                    <p className="text-xs text-gray-400 px-3 py-3 text-center">Nenhuma view salva</p>
                  ) : (
                    views.map((v) => (
                      <button
                        key={v.id}
                        className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                          activeViewId === v.id
                            ? 'bg-indigo-50 text-indigo-700 font-medium'
                            : 'text-japhub-gray-dark hover:bg-japhub-gray-light'
                        }`}
                        onClick={() => { onApplyView(v); setShowViews(false) }}
                      >
                        {v.name}
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-gray-100 p-1.5">
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-japhub-gray-dark rounded-lg hover:bg-japhub-gray-light font-medium transition-colors"
                    onClick={() => { onSaveView(); setShowViews(false) }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Salvar view atual
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Row height */}
          {onRowHeightChange && (
            <div className="relative hidden md:block" ref={rowHeightRef}>
              <button
                className="inline-flex items-center gap-1.5 px-2.5 h-8 text-[13px] font-medium rounded-lg border border-gray-200 bg-white text-japhub-gray-medium hover:bg-japhub-gray-light hover:border-gray-200 transition-all shadow-sm"
                onClick={() => setShowRowHeight(!showRowHeight)}
                title="Altura das linhas"
              >
                <AlignJustify className="w-3.5 h-3.5" />
                <ChevronDown className="w-3 h-3 opacity-40" />
              </button>
              {showRowHeight && (
                <div className="absolute top-full left-0 mt-2 w-44 bg-white border border-gray-200 rounded-xl shadow-xl shadow-black/8 z-[10000] p-1.5">
                  {ROW_HEIGHT_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                        rowHeight === p.value
                          ? 'bg-blue-50 text-japhub-gray-dark font-semibold'
                          : 'text-japhub-gray-dark hover:bg-japhub-gray-light'
                      }`}
                      onClick={() => { onRowHeightChange(p.value); setShowRowHeight(false) }}
                    >
                      <span>{p.label}</span>
                      <span className="text-[10px] text-gray-400 tabular-nums">{p.value}px</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* --- Right group: Bulk or Tools --- */}
        {hasBulk ? (
          <div className="flex items-center gap-1.5 bg-white rounded-lg px-3 py-1 border border-gray-200 shadow-sm">
            <span className="text-[12px] text-japhub-gray-dark font-semibold tabular-nums">
              {selectionCount} selecionado{selectionCount !== 1 ? 's' : ''}
            </span>
            <div className="w-px h-4 bg-gray-200 mx-1" />
            {onBulkApprove && (
              <button
                className="p-1.5 rounded-md hover:bg-emerald-50 text-emerald-600 transition-colors"
                title="Aprovar"
                onClick={onBulkApprove}
              >
                <CheckCircle className="w-4 h-4" />
              </button>
            )}
            {onBulkReject && (
              <button
                className="p-1.5 rounded-md hover:bg-red-50 text-red-500 transition-colors"
                title="Rejeitar"
                onClick={onBulkReject}
              >
                <XCircle className="w-4 h-4" />
              </button>
            )}
            {onBulkDelete && (
              <button
                className="p-1.5 rounded-md hover:bg-red-50 text-red-500 transition-colors"
                title="Limpar"
                onClick={onBulkDelete}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {/* Columns */}
            {columns && onToggleColumnVisibility && (
              <div className="relative" ref={columnsRef}>
                <button
                  className={`inline-flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium rounded-lg border transition-all whitespace-nowrap shadow-sm ${
                    hiddenCount > 0
                      ? 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100'
                      : 'bg-white border-gray-200 text-japhub-gray-medium hover:bg-japhub-gray-light hover:border-gray-200'
                  }`}
                  onClick={() => setShowColumns(!showColumns)}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Colunas</span>
                  {hiddenCount > 0 && (
                    <span className="bg-amber-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                      {hiddenCount}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 opacity-40 -ml-0.5" />
                </button>
                {showColumns && (
                  <div className="absolute top-full right-0 mt-2 w-64 bg-white border border-gray-200 rounded-xl shadow-xl shadow-black/8 z-[10000] overflow-hidden">
                    <div className="px-3 py-2.5 border-b border-gray-100">
                      <p className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider">Visibilidade de colunas</p>
                    </div>
                    <div className="max-h-64 overflow-y-auto p-1.5">
                      {columns.filter((c) => !c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status').map((col) => (
                        <button
                          key={col.id}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors ${
                            col.visible ? 'text-japhub-gray-dark hover:bg-japhub-gray-light' : 'text-gray-400 hover:bg-japhub-gray-light'
                          }`}
                          onClick={() => onToggleColumnVisibility(col.id)}
                        >
                          {col.visible ? (
                            <Eye className="w-4 h-4 text-blue-500 flex-shrink-0" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-gray-300 flex-shrink-0" />
                          )}
                          <span className={`flex-1 text-left truncate ${!col.visible ? 'line-through' : ''}`}>
                            {col.label}
                          </span>
                          {col.isSystem && (
                            <span className="text-[10px] text-gray-400 bg-japhub-gray-light px-1.5 py-0.5 rounded font-medium flex-shrink-0">
                              sistema
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Add column */}
            {isAdmin && onAddColumn && (
              <button
                className="inline-flex items-center gap-1.5 px-3 h-8 text-[13px] font-medium rounded-lg border border-dashed border-gray-200 text-japhub-gray-medium bg-white hover:bg-japhub-gray-light hover:border-gray-400 hover:text-japhub-gray-dark transition-all whitespace-nowrap"
                onClick={onAddColumn}
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Coluna</span>
              </button>
            )}

            {/* Separator */}
            <div className="w-px h-5 bg-gray-200/80 hidden sm:block" />

            {/* Export CSV */}
            {onExportCSV && (
              <button
                className="inline-flex items-center gap-2 px-4 h-8 text-[13px] rounded-lg bg-japhub-gray-dark text-white hover:bg-black active:bg-blue-800 transition-all font-semibold whitespace-nowrap shadow-sm shadow-blue-200 hover:shadow-md hover:shadow-blue-200"
                onClick={onExportCSV}
              >
                <Download className="w-4 h-4" />
                <span>Baixar Tudo</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export const GridToolbar = React.memo(GridToolbarInner)
GridToolbar.displayName = 'GridToolbar'
