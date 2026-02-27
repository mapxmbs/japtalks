/**
 * Toolbar superior da tabela V2.
 * Busca, views, filtros, bulk actions, share.
 * Design responsivo e polido.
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
  Columns,
  Eye,
  EyeOff,
  ArrowUpDown,
  AlignJustify,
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
  /** Colunas para o gerenciador de visibilidade */
  columns?: TableColumn[]
  /** Callback para toggle de visibilidade de uma coluna */
  onToggleColumnVisibility?: (columnId: string) => void
  /** Callback para abrir o modal de adicionar coluna (apenas admin) */
  onAddColumn?: () => void
  /** Número de ordenações ativas */
  sortCount?: number
  /** Limpar todas as ordenações */
  onClearSorts?: () => void
  /** Altura atual das linhas em px */
  rowHeight?: number
  /** Mudar altura das linhas */
  onRowHeightChange?: (h: number) => void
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
}) => {
  const [showViews, setShowViews] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [showRowHeight, setShowRowHeight] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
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

  // Fechar dropdowns ao clicar fora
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

  const hiddenCount = columns?.filter((c) => !c.visible).length || 0

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-200 flex-shrink-0 min-h-[48px]">
      {/* Search */}
      <div className={`relative transition-all duration-200 ${searchFocused ? 'flex-1 max-w-md' : 'w-48 sm:w-56 md:w-64'}`}>
        <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors duration-150 ${searchFocused ? 'text-blue-500' : 'text-gray-400'}`} />
        <input
          type="text"
          placeholder="Buscar na tabela..."
          className="w-full pl-9 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 focus:bg-white transition-all duration-150 placeholder:text-gray-400"
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
        {searchText && (
          <button
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
            onClick={() => onSearchChange('')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-gray-200 hidden sm:block" />

      {/* Filters */}
      <button
        className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-all duration-150 font-medium whitespace-nowrap ${
          filterCount > 0
            ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm shadow-blue-100'
            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
        }`}
        onClick={onToggleFilters}
      >
        <Filter className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Filtros</span>
        {filterCount > 0 && (
          <span className="bg-blue-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none px-1">
            {filterCount}
          </span>
        )}
      </button>

      {/* Sort clear pill — visível quando há ordenações ativas */}
      {sortCount > 0 && onClearSorts && (
        <button
          className="flex items-center gap-1.5 px-2.5 py-2 text-sm rounded-lg border border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 transition-all duration-150 font-medium whitespace-nowrap"
          onClick={onClearSorts}
          title="Limpar todas as ordenações"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ordenado</span>
          {sortCount > 1 && (
            <span className="bg-violet-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none px-1">
              {sortCount}
            </span>
          )}
          <X className="w-3 h-3 opacity-60" />
        </button>
      )}

      {/* Views dropdown */}
      <div className="relative" ref={viewsRef}>
        <button
          className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-all duration-150 font-medium whitespace-nowrap ${
            activeViewId
              ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
          }`}
          onClick={() => setShowViews(!showViews)}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Views</span>
        </button>
        {showViews && (
          <div className="absolute top-full left-0 mt-1.5 w-60 bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-200/50 z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150">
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
                        : 'text-gray-700 hover:bg-gray-50'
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
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors"
                onClick={() => { onSaveView(); setShowViews(false) }}
              >
                <Plus className="w-3.5 h-3.5" />
                Salvar view atual
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Row height picker */}
      {onRowHeightChange && (
        <div className="relative" ref={rowHeightRef}>
          <button
            className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-all duration-150 font-medium whitespace-nowrap"
            onClick={() => setShowRowHeight(!showRowHeight)}
            title="Altura das linhas"
          >
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
          {showRowHeight && (
            <div className="absolute top-full left-0 mt-1.5 w-40 bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-200/50 z-50 p-1.5">
              {ROW_HEIGHT_PRESETS.map((p) => (
                <button
                  key={p.value}
                  className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-lg transition-colors ${
                    rowHeight === p.value
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-gray-700 hover:bg-gray-50'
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

      {/* Columns manager */}
      {columns && onToggleColumnVisibility && (
        <div className="relative" ref={columnsRef}>
          <button
            className={`flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-all duration-150 font-medium whitespace-nowrap ${
              hiddenCount > 0
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300'
            }`}
            onClick={() => setShowColumns(!showColumns)}
          >
            <Columns className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Colunas</span>
            {hiddenCount > 0 && (
              <span className="bg-amber-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center leading-none px-1">
                {hiddenCount}
              </span>
            )}
          </button>
          {showColumns && (
            <div className="absolute top-full left-0 mt-1.5 w-64 bg-white border border-gray-200 rounded-xl shadow-xl shadow-gray-200/50 z-50 overflow-hidden"
              style={{ animation: 'columnsDropIn 150ms ease-out' }}>
              <style>{`
                @keyframes columnsDropIn {
                  from { opacity: 0; transform: translateY(-4px); }
                  to { opacity: 1; transform: translateY(0); }
                }
              `}</style>
              <div className="px-3 py-2.5 border-b border-gray-100">
                <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Visibilidade de colunas</p>
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5">
                {columns.filter((c) => !c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status').map((col) => (
                  <button
                    key={col.id}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors ${
                      col.visible
                        ? 'text-gray-700 hover:bg-gray-50'
                        : 'text-gray-400 hover:bg-gray-50'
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
                      <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded font-medium flex-shrink-0">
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

      {/* Refresh */}
      {onRefresh && (
        <button
          className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 hover:border-gray-300 hover:text-gray-700 transition-all duration-150"
          onClick={onRefresh}
          title="Atualizar dados"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Export CSV */}
      {onExportCSV && (
        <button
          className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 font-medium transition-all duration-150 whitespace-nowrap"
          onClick={onExportCSV}
          title="Exportar como CSV"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Exportar</span>
        </button>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bulk actions */}
      {selectionCount > 0 && isEditor && (
        <div className="flex items-center gap-1.5 bg-gray-50 rounded-lg px-2 py-1 border border-gray-200">
          <span className="text-[11px] text-gray-600 font-semibold tabular-nums mr-1">
            {selectionCount}
          </span>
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
      )}

      {/* Add column (admin only) */}
      {isAdmin && onAddColumn && (
        <button
          className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 font-medium transition-all duration-150 whitespace-nowrap"
          onClick={onAddColumn}
          title="Adicionar coluna customizada"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Adicionar coluna</span>
        </button>
      )}

      {/* Share */}
      {isAdmin && (
        <button
          className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 transition-all duration-150 font-medium shadow-sm shadow-blue-200 hover:shadow whitespace-nowrap"
          onClick={onOpenShare}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Compartilhar</span>
        </button>
      )}
    </div>
  )
}

export const GridToolbar = React.memo(GridToolbarInner)
GridToolbar.displayName = 'GridToolbar'
