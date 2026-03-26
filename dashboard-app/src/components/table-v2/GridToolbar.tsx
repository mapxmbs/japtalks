/**
 * GridToolbar — Barra unificada (header + toolbar) da tabela V2.
 * Design refinado com 2 linhas: título/nav + ferramentas.
 */

import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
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
  Maximize2,
  Minimize2,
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
  onResetView?: () => void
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
  /** Quando true, toolbar fica dentro do container escuro (estilo Inbox), sem wrapper próprio, com botão tela cheia */
  embedded?: boolean
  isFullscreen?: boolean
  onToggleFullscreen?: () => void
}

const GridToolbarInner: React.FC<GridToolbarProps> = ({
  searchText,
  onSearchChange,
  userRole,
  selectionCount,
  views,
  activeViewId,
  onApplyView,
  onResetView,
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
  embedded = false,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const [showViews, setShowViews] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [showRowHeight, setShowRowHeight] = useState(false)
  const [viewsPos, setViewsPos] = useState({ top: 0, left: 0 })
  const [columnsPos, setColumnsPos] = useState({ top: 0, right: 0 })
  const [rowHeightPos, setRowHeightPos] = useState({ top: 0, left: 0 })
  const viewsBtnRef = useRef<HTMLButtonElement>(null)
  const viewsMenuRef = useRef<HTMLDivElement>(null)
  const viewsRef = useRef<HTMLDivElement>(null)
  const columnsBtnRef = useRef<HTMLButtonElement>(null)
  const columnsMenuRef = useRef<HTMLDivElement>(null)
  const columnsRef = useRef<HTMLDivElement>(null)
  const rowHeightBtnRef = useRef<HTMLButtonElement>(null)
  const rowHeightMenuRef = useRef<HTMLDivElement>(null)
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
      setViewsPos({ top: rect.bottom + 8, left: rect.left })
    }
  }, [showViews])

  useEffect(() => {
    if (showColumns && columnsBtnRef.current) {
      const rect = columnsBtnRef.current.getBoundingClientRect()
      setColumnsPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right })
    }
  }, [showColumns])

  useEffect(() => {
    if (showRowHeight && rowHeightBtnRef.current) {
      const rect = rowHeightBtnRef.current.getBoundingClientRect()
      setRowHeightPos({ top: rect.bottom + 8, left: rect.left })
    }
  }, [showRowHeight])

  const hiddenCount = columns?.filter((c) => !c.visible && (!c.isSystem || c.id === '_submitter' || c.id === '_submittedAt' || c.id === '_status')).length || 0
  const hasBulk = selectionCount > 0 && isEditor

  const Wrapper = embedded ? 'div' : 'div'
  const wrapperClassName = embedded
    ? 'flex-shrink-0 flex flex-col min-h-0'
    : 'flex-shrink-0 mx-2 sm:mx-3 mt-2 sm:mt-3 rounded-t-2xl overflow-hidden shadow-xl border border-gray-300/50'

  return (
    <Wrapper className={wrapperClassName}>
      {/* ═══════════════════════════════════════════════════════════════
          ROW 1 — Header cinza escuro Japurá: logo, navegação, título, ações
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex items-center h-14 px-4 sm:px-5 bg-japhub-gray-dark border-b border-white/20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {/* Logo marca Japurá + back + title (sempre visível completo) + stats */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          {/* Ícone da marca Japurá */}
          <div className="flex-shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl bg-white/10">
            <img
              src="/icons/LOGO JAPHUB SVG.svg"
              alt="JAPHub"
              className="w-5 h-5 sm:w-6 sm:h-6 object-contain"
            />
          </div>
          {onNavigateBack && (
            <button
              onClick={onNavigateBack}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 flex-shrink-0"
              title="Voltar"
            >
              <ArrowLeft className="w-5 h-5" strokeWidth={2} />
            </button>
          )}

          {/* Título sempre visível completo (até 2 linhas) */}
          {title && (
            <h1 className="flex-1 min-w-0 text-base sm:text-base font-bold text-white leading-tight tracking-tight break-words line-clamp-2">
              {title}
            </h1>
          )}

          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">

            {stats && stats.total > 0 && (
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 border border-white/20">
                <span className="text-sm font-semibold text-white tabular-nums">
                  {stats.total} registro{stats.total !== 1 ? 's' : ''}
                </span>
                {requiresApproval && (stats.pending > 0 || stats.approved > 0 || stats.rejected > 0) && (
                  <>
                    <span className="text-white/40 mx-0.5">·</span>
                    <div className="flex items-center gap-1.5">
                      {stats.pending > 0 && (
                        <span className="flex items-center gap-0.5 text-sm font-semibold text-amber-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          {stats.pending}
                        </span>
                      )}
                      {stats.approved > 0 && (
                        <span className="flex items-center gap-0.5 text-sm font-semibold text-emerald-300">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          {stats.approved}
                        </span>
                      )}
                      {stats.rejected > 0 && (
                        <span className="flex items-center gap-0.5 text-sm font-semibold text-red-300">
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
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-sm font-bold text-amber-200 bg-amber-500/30 border border-amber-400/40 rounded-xl hover:bg-amber-500/50 transition-all"
              >
                <Inbox className="w-3.5 h-3.5" />
                Inbox
                <span className="bg-amber-400 text-japhub-gray-dark text-sm min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 font-bold">
                  {stats.pending}
                </span>
              </button>
            )}
          </div>
        </div>
        </div>

        <div className="flex-shrink-0 w-2" />

        {/* Right cluster: role + refresh + share + fullscreen (when embedded) */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {embedded && onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title={isFullscreen ? 'Sair da tela cheia' : 'Ampliar (tela cheia)'}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ampliar tela'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" strokeWidth={2} />
              ) : (
                <Maximize2 className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
          )}
          {roleBadge && (
            <span className="hidden sm:inline-flex text-sm font-semibold px-2.5 py-1 rounded-xl bg-white/15 text-white border border-white/25">
              {roleBadge.label}
            </span>
          )}

          {onRefresh && (
            <button
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/15 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0"
              onClick={onRefresh}
              title="Atualizar"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={2} />
            </button>
          )}

          {isAdmin && (
            <button
              className="inline-flex items-center gap-2 px-4 sm:px-5 h-10 text-sm rounded-xl bg-white text-japhub-gray-dark hover:bg-gray-100 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 font-medium whitespace-nowrap shadow-md"
              onClick={onOpenShare}
            >
              <Share2 className="w-4 h-4" strokeWidth={2} />
              <span className="hidden sm:inline">Compartilhar</span>
            </button>
          )}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ROW 2 — Toolbar: pesquisa, filtros, ferramentas (fundo cinza escuro suave)
          ═══════════════════════════════════════════════════════════════ */}
      <div className={`flex items-center h-12 px-4 sm:px-5 border-t ${embedded ? 'bg-japhub-gray-dark border-white/20' : 'bg-[#4a4b4c] border-white/10'}`}>
        {/* Ícone marca Japurabilidade (segunda linha) */}
        <div className="flex-shrink-0 mr-2 hidden sm:flex items-center justify-center w-7 h-7 rounded-lg overflow-hidden bg-white/5">
          <img
            src="/icons/CIRCULO JAPURABILIDADE.svg"
            alt=""
            className="w-4 h-4 object-contain invert brightness-200"
            aria-hidden
          />
        </div>
        {/* --- Left group: Search + Filters --- */}
        <div className="flex items-center gap-2.5">
          {/* Search */}
          <div className="relative w-44 sm:w-56">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 pointer-events-none" aria-hidden />
            <input
              type="text"
              placeholder="Pesquisar"
              className="w-full h-10 text-sm bg-white/15 border border-white/30 rounded-xl focus:outline-none focus:ring-2 focus:ring-white/40 focus:border-white/50 transition-[background-color,color,box-shadow,transform] duration-200 placeholder:text-white/70 text-white input-with-icon-left input-with-icon-right"
              value={searchText}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchText && (
              <button
                className="absolute right-2 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center hover:bg-white/20 text-white/70 transition-colors"
                onClick={() => onSearchChange('')}
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-white/20 hidden sm:block" />

          {/* Filter */}
          <button
            className={`inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 whitespace-nowrap ${
              filterCount > 0
                ? 'bg-blue-500/40 border-blue-400/60 text-white hover:bg-blue-500/50'
                : 'bg-white/15 border-white/30 text-white hover:bg-white/25'
            }`}
            onClick={onToggleFilters}
          >
            <Filter className="w-4 h-4" strokeWidth={2} />
            <span>Filtrar</span>
            {filterCount > 0 && (
              <span className="bg-white text-japhub-gray-dark text-sm font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                {filterCount}
              </span>
            )}
            <ChevronDown className="w-3 h-3 opacity-50 -ml-0.5" />
          </button>

          {/* Sort */}
          {sortCount > 0 && onClearSorts && (
            <button
              className="inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border bg-violet-500/30 border-violet-400/40 text-white hover:bg-violet-500/40 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 whitespace-nowrap"
              onClick={onClearSorts}
            >
              <ArrowUpDown className="w-4 h-4" strokeWidth={2} />
              <span>Ordenado</span>
              {sortCount > 1 && (
                <span className="bg-white text-violet-700 text-sm font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                  {sortCount}
                </span>
              )}
              <X className="w-3 h-3 opacity-70 -ml-0.5" />
            </button>
          )}

          {/* Views */}
          <div className="hidden sm:block" ref={viewsRef}>
            <button
              ref={viewsBtnRef}
              className={`inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 whitespace-nowrap ${
                activeViewId
                  ? 'bg-indigo-500/40 border-indigo-400/60 text-white hover:bg-indigo-500/50'
                  : 'bg-white/15 border-white/30 text-white hover:bg-white/25'
              }`}
              onClick={() => setShowViews(!showViews)}
            >
              <Layers className="w-4 h-4" strokeWidth={2} />
              <span className="hidden md:inline">Views</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60 -ml-0.5" />
            </button>
            {showViews && ReactDOM.createPortal(
              <div ref={viewsMenuRef} className="fixed w-56 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: viewsPos.top, left: viewsPos.left, zIndex: 9999 }}>
                <div className="p-1.5 max-h-48 overflow-y-auto">
                  {views.length === 0 ? (
                    <p className="text-sm text-gray-400 px-3 py-3 text-center">Nenhuma view salva</p>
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
                <div className="border-t border-gray-100 p-1.5 flex flex-col gap-0.5">
                  {activeViewId && onResetView && (
                    <button
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-amber-600 rounded-lg hover:bg-amber-50 font-medium transition-colors"
                      onClick={() => { onResetView(); setShowViews(false) }}
                    >
                      <X className="w-3.5 h-3.5" />
                      Desselecionar view
                    </button>
                  )}
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-japhub-gray-dark rounded-lg hover:bg-japhub-gray-light font-medium transition-colors"
                    onClick={() => { onSaveView(); setShowViews(false) }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Salvar view atual
                  </button>
                </div>
              </div>,
              document.body
            )}
          </div>

          {/* Row height */}
          {onRowHeightChange && (
            <div className="hidden md:block" ref={rowHeightRef}>
              <button
                ref={rowHeightBtnRef}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border border-white/30 bg-white/15 text-white hover:bg-white/25 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0"
                onClick={() => setShowRowHeight(!showRowHeight)}
                title="Altura das linhas"
              >
                <AlignJustify className="w-4 h-4" strokeWidth={2} />
                <ChevronDown className="w-3.5 h-3.5 opacity-60" />
              </button>
              {showRowHeight && ReactDOM.createPortal(
                <div ref={rowHeightMenuRef} className="fixed w-44 bg-white rounded-xl shadow-2xl p-1.5" style={{ top: rowHeightPos.top, left: rowHeightPos.left, zIndex: 9999 }}>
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
                      <span className="text-sm text-gray-400 tabular-nums">{p.value}px</span>
                    </button>
                  ))}
                </div>,
                document.body
              )}
            </div>
          )}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* --- Right group: Bulk or Tools --- */}
        {hasBulk ? (
          <div className="flex items-center gap-1.5 bg-white/15 rounded-xl px-4 py-2 border border-white/25">
            <span className="text-sm text-white font-semibold tabular-nums">
              {selectionCount} selecionado{selectionCount !== 1 ? 's' : ''}
            </span>
            <div className="w-px h-5 bg-white/30 mx-1" />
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
                title="Excluir selecionados"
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
              <div ref={columnsRef}>
                <button
                  ref={columnsBtnRef}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 whitespace-nowrap ${
                    hiddenCount > 0
                      ? 'bg-amber-500/30 border-amber-400/50 text-amber-200 hover:bg-amber-500/40'
                      : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                  }`}
                  onClick={() => setShowColumns(!showColumns)}
                >
                  <Eye className="w-4 h-4" strokeWidth={2} />
                  <span>Colunas</span>
                  {hiddenCount > 0 && (
                    <span className="bg-white text-amber-700 text-xs font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1">
                      {hiddenCount}
                    </span>
                  )}
                  <ChevronDown className="w-3.5 h-3.5 opacity-60 -ml-0.5" />
                </button>
                {showColumns && ReactDOM.createPortal(
                  <div ref={columnsMenuRef} className="fixed w-64 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: columnsPos.top, right: columnsPos.right, zIndex: 9999 }}>
                    <div className="px-3 py-2.5 border-b border-gray-200">
                      <p className="text-sm font-semibold text-japhub-gray-dark uppercase tracking-wider">Visibilidade de colunas</p>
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
                            <span className="text-sm text-gray-400 bg-japhub-gray-light px-1.5 py-0.5 rounded font-medium flex-shrink-0">
                              sistema
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>,
                  document.body
                )}
              </div>
            )}

            {/* Add column */}
            {isAdmin && onAddColumn && (
              <button
                className="inline-flex items-center gap-1.5 px-3.5 h-10 text-sm font-medium rounded-xl border border-dashed border-white/40 text-white hover:bg-white/20 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 whitespace-nowrap"
                onClick={onAddColumn}
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span className="hidden sm:inline">Coluna</span>
              </button>
            )}

            {/* Separator */}
            <div className="w-px h-6 bg-white/20 hidden sm:block" />

            {/* Export CSV */}
            {onExportCSV && (
              <button
                className="inline-flex items-center gap-2 px-4 sm:px-5 h-10 text-sm rounded-xl bg-white text-japhub-gray-dark hover:bg-gray-100 transition-[background-color,color,box-shadow,transform] duration-200 active:scale-[0.98] !outline-none !ring-0 font-medium whitespace-nowrap shadow-md"
                onClick={onExportCSV}
              >
                <Download className="w-4 h-4" strokeWidth={2} />
                <span>Baixar Tudo</span>
              </button>
            )}
          </div>
        )}
      </div>
    </Wrapper>
  )
}

export const GridToolbar = React.memo(GridToolbarInner)
GridToolbar.displayName = 'GridToolbar'
