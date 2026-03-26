import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import ReactDOM from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Table2,
  FileSpreadsheet,
  Clock,
  CheckCircle,
  AlertCircle,
  Building2,
  MapPin,
  ArrowUpDown,
  ChevronDown,
  X,
} from 'lucide-react'
import clsx from 'clsx'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { PageHeader } from '../components/layout/PageHeader'
import { PageTransition } from '../components/ui'
import { PageToolbar, DesignTokens } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { dashboardApi } from '../services/dashboardApi'
import { sectorService, type Sector } from '../services/sectorService'
import { ESTADOS_BR } from '../constants/estados'

interface TableForm {
  id: string
  title: string
  description?: string
  sectorId?: string
  sectorName?: string
  sectorColor?: string
  stateIds?: string[]
  createdAt: string
  stats?: {
    total: number
    pending: number
    approved: number
    rejected: number
    requiresApproval?: boolean
  }
}

type SortKey = 'az' | 'za' | 'newest' | 'oldest' | 'responses'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'az', label: 'A → Z' },
  { value: 'za', label: 'Z → A' },
  { value: 'newest', label: 'Mais recentes' },
  { value: 'oldest', label: 'Mais antigos' },
  { value: 'responses', label: 'Mais respostas' },
]

function useDebounce(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

export function TablesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [forms, setForms] = useState<TableForm[]>([])
  const [sectors, setSectors] = useState<Sector[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const [searchInput, setSearchInput] = useState('')
  const searchText = useDebounce(searchInput, 250)
  const [sectorFilter, setSectorFilter] = useState('all')
  const [stateFilter, setStateFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortKey>('az')

  const [showSector, setShowSector] = useState(false)
  const [showState, setShowState] = useState(false)
  const [showSort, setShowSort] = useState(false)

  const sectorBtnRef = useRef<HTMLButtonElement>(null)
  const sectorMenuRef = useRef<HTMLDivElement>(null)
  const stateBtnRef = useRef<HTMLButtonElement>(null)
  const stateMenuRef = useRef<HTMLDivElement>(null)
  const sortBtnRef = useRef<HTMLButtonElement>(null)
  const sortMenuRef = useRef<HTMLDivElement>(null)

  const [sectorPos, setSectorPos] = useState({ top: 0, left: 0 })
  const [statePos, setStatePos] = useState({ top: 0, left: 0 })
  const [sortPos, setSortPos] = useState({ top: 0, left: 0 })

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)

    Promise.all([
      dashboardApi.getForms(true),
      sectorService.getSectors().catch(() => [] as Sector[]),
    ]).then(([formsData, sectorsData]: [any[], Sector[]]) => {
      if (cancelled) return
      setSectors(sectorsData)

      const sectorMap = new Map(sectorsData.map((s) => [s.id, s]))
      const published: TableForm[] = formsData
        .filter((f) => f.isPublished)
        .map((f) => {
          const sector = f.sectorId ? sectorMap.get(f.sectorId) : undefined
          return {
            id: f.id,
            title: f.title,
            description: f.description || undefined,
            sectorId: f.sectorId || undefined,
            sectorName: sector?.name,
            sectorColor: sector?.color,
            stateIds: f.formSchema?.settings?.stateIds || undefined,
            createdAt: f.createdAt || new Date().toISOString(),
            stats: f.stats || undefined,
          }
        })
      setForms(published)
    }).catch(() => {}).finally(() => {
      if (!cancelled) setIsLoading(false)
    })

    return () => { cancelled = true }
  }, [])

  // Dropdown positioning
  const calcPos = useCallback((btnRef: React.RefObject<HTMLButtonElement | null>) => {
    if (!btnRef.current) return { top: 0, left: 0 }
    const r = btnRef.current.getBoundingClientRect()
    const top = Math.min(r.bottom + 4, window.innerHeight - 320)
    const left = Math.max(8, Math.min(r.left, window.innerWidth - 240))
    return { top, left }
  }, [])

  useEffect(() => {
    if (showSector) setSectorPos(calcPos(sectorBtnRef))
  }, [showSector, calcPos])
  useEffect(() => {
    if (showState) setStatePos(calcPos(stateBtnRef))
  }, [showState, calcPos])
  useEffect(() => {
    if (showSort) setSortPos(calcPos(sortBtnRef))
  }, [showSort, calcPos])

  // Click outside
  useEffect(() => {
    if (!showSector && !showState && !showSort) return
    const handle = (e: MouseEvent) => {
      const t = e.target as Node
      if (showSector && sectorMenuRef.current && !sectorMenuRef.current.contains(t) && sectorBtnRef.current && !sectorBtnRef.current.contains(t)) setShowSector(false)
      if (showState && stateMenuRef.current && !stateMenuRef.current.contains(t) && stateBtnRef.current && !stateBtnRef.current.contains(t)) setShowState(false)
      if (showSort && sortMenuRef.current && !sortMenuRef.current.contains(t) && sortBtnRef.current && !sortBtnRef.current.contains(t)) setShowSort(false)
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [showSector, showState, showSort])

  const hasActiveFilter = sectorFilter !== 'all' || stateFilter !== 'all' || searchText.trim() !== ''
  const activeSectorName = sectorFilter !== 'all' ? sectors.find((s) => s.id === sectorFilter)?.name : undefined
  const activeStateName = stateFilter !== 'all' ? ESTADOS_BR.find((e) => e.id === stateFilter)?.name : undefined
  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? 'A → Z'

  // Filtering & sorting
  const filtered = useMemo(() => {
    let list = [...forms]
    if (searchText.trim()) {
      const q = searchText.toLowerCase()
      list = list.filter(
        (f) =>
          f.title.toLowerCase().includes(q) ||
          (f.description && f.description.toLowerCase().includes(q)) ||
          (f.sectorName && f.sectorName.toLowerCase().includes(q)),
      )
    }
    if (sectorFilter !== 'all') list = list.filter((f) => f.sectorId === sectorFilter)
    if (stateFilter !== 'all') list = list.filter((f) => f.stateIds?.includes(stateFilter))

    list.sort((a, b) => {
      switch (sortBy) {
        case 'az': return a.title.localeCompare(b.title, 'pt-BR')
        case 'za': return b.title.localeCompare(a.title, 'pt-BR')
        case 'newest': return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'oldest': return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'responses': return (b.stats?.total ?? 0) - (a.stats?.total ?? 0)
        default: return 0
      }
    })
    return list
  }, [forms, searchText, sectorFilter, stateFilter, sortBy])

  const clearFilters = useCallback(() => {
    setSectorFilter('all')
    setStateFilter('all')
    setSearchInput('')
    setSortBy('az')
  }, [])

  // Header
  const header = useMemo(() => {
    const desc = isLoading
      ? 'Carregando...'
      : hasActiveFilter
        ? `Mostrando ${filtered.length} de ${forms.length} tabela${forms.length !== 1 ? 's' : ''}`
        : `${forms.length} tabela${forms.length !== 1 ? 's' : ''} disponíve${forms.length !== 1 ? 'is' : 'l'}`
    return <PageHeader variant="screen" title="Tabelas" description={desc} />
  }, [isLoading, hasActiveFilter, filtered.length, forms.length])

  // Toolbar custom actions
  const toolbarActions = useMemo(() => (
    <div className="flex items-center gap-2 flex-wrap gap-y-1">
      {/* Sector filter */}
      <div>
        <button
          ref={sectorBtnRef}
          type="button"
          onClick={() => { setShowSector((v) => !v); setShowState(false); setShowSort(false) }}
          className={clsx(
            DesignTokens.projectTab.pill,
            sectorFilter !== 'all' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
          )}
        >
          <Building2 className="w-4 h-4" />
          <span className="hidden sm:inline">{activeSectorName || 'Setores'}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {showSector && ReactDOM.createPortal(
          <div ref={sectorMenuRef} className="fixed w-56 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: sectorPos.top, left: sectorPos.left, zIndex: 9999 }}>
            <div className="px-3 py-2.5 border-b border-gray-100">
              <p className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">Setor</p>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5">
              <button
                className={clsx('w-full text-left px-3 py-2 text-sm rounded-lg transition-colors', sectorFilter === 'all' ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50')}
                onClick={() => { setSectorFilter('all'); setShowSector(false) }}
              >
                Todos
              </button>
              {sectors.filter((s) => s.isActive).map((s) => (
                <button
                  key={s.id}
                  className={clsx('w-full flex items-center gap-2 text-left px-3 py-2 text-sm rounded-lg transition-colors', sectorFilter === s.id ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50')}
                  onClick={() => { setSectorFilter(s.id); setShowSector(false) }}
                >
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color || '#a1a1aa' }} />
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
      </div>

      {/* State filter */}
      <div>
        <button
          ref={stateBtnRef}
          type="button"
          onClick={() => { setShowState((v) => !v); setShowSector(false); setShowSort(false) }}
          className={clsx(
            DesignTokens.projectTab.pill,
            stateFilter !== 'all' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
          )}
        >
          <MapPin className="w-4 h-4" />
          <span className="hidden sm:inline">{activeStateName || 'Estados'}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {showState && ReactDOM.createPortal(
          <div ref={stateMenuRef} className="fixed w-56 bg-white rounded-xl shadow-2xl overflow-hidden" style={{ top: statePos.top, left: statePos.left, zIndex: 9999 }}>
            <div className="px-3 py-2.5 border-b border-gray-100">
              <p className="text-sm font-semibold text-zinc-900 uppercase tracking-wider">Estado</p>
            </div>
            <div className="max-h-64 overflow-y-auto p-1.5">
              <button
                className={clsx('w-full text-left px-3 py-2 text-sm rounded-lg transition-colors', stateFilter === 'all' ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50')}
                onClick={() => { setStateFilter('all'); setShowState(false) }}
              >
                Todos
              </button>
              {ESTADOS_BR.map((e) => (
                <button
                  key={e.id}
                  className={clsx('w-full text-left px-3 py-2 text-sm rounded-lg transition-colors', stateFilter === e.id ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50')}
                  onClick={() => { setStateFilter(e.id); setShowState(false) }}
                >
                  {e.name}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
      </div>

      {/* Sort */}
      <div>
        <button
          ref={sortBtnRef}
          type="button"
          onClick={() => { setShowSort((v) => !v); setShowSector(false); setShowState(false) }}
          className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}
        >
          <ArrowUpDown className="w-4 h-4" />
          <span className="hidden sm:inline">{activeSortLabel}</span>
          <ChevronDown className="w-3 h-3 opacity-60" />
        </button>
        {showSort && ReactDOM.createPortal(
          <div ref={sortMenuRef} className="fixed w-48 bg-white rounded-xl shadow-2xl p-1.5" style={{ top: sortPos.top, left: sortPos.left, zIndex: 9999 }}>
            {SORT_OPTIONS.map((o) => (
              <button
                key={o.value}
                className={clsx('w-full text-left px-3 py-2 text-sm rounded-lg transition-colors', sortBy === o.value ? 'bg-zinc-900 text-white font-semibold' : 'text-zinc-900 hover:bg-zinc-50')}
                onClick={() => { setSortBy(o.value); setShowSort(false) }}
              >
                {o.label}
              </button>
            ))}
          </div>,
          document.body,
        )}
      </div>

      {/* Clear filters */}
      {hasActiveFilter && (
        <button
          type="button"
          onClick={clearFilters}
          className={clsx(DesignTokens.projectTab.pill, 'bg-red-50 text-red-600 shadow-sm hover:bg-red-100 hover:shadow-md')}
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Limpar</span>
        </button>
      )}
    </div>
  ), [sectorFilter, stateFilter, sortBy, showSector, showState, showSort, sectorPos, statePos, sortPos, sectors, activeSectorName, activeStateName, activeSortLabel, hasActiveFilter, clearFilters])

  return (
    <PageTransition>
    <DashboardLayout user={user} header={header}>
      <PageToolbar
        customActions={toolbarActions}
        searchPlaceholder="Buscar tabela..."
        searchValue={searchInput}
        onSearchChange={setSearchInput}
      />

      {/* Loading skeletons */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm border-l-4 border-zinc-200 p-5 animate-pulse">
              <div className="flex items-start gap-3 mb-4">
                <div className="h-10 w-10 rounded-xl bg-zinc-100" />
                <div className="flex-1 min-w-0">
                  <div className="h-4 w-3/4 rounded bg-zinc-200 mb-2" />
                  <div className="h-3 w-full rounded bg-zinc-100" />
                </div>
              </div>
              <div className="flex gap-2">
                <div className="h-5 w-20 rounded-full bg-zinc-100" />
                <div className="h-5 w-16 rounded-full bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100 mb-4">
            <Table2 className="h-8 w-8 text-zinc-400" />
          </div>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-1')}>
            {hasActiveFilter ? 'Nenhuma tabela encontrada' : 'Nenhuma tabela ainda'}
          </h3>
          <p className={clsx(DesignTokens.typography.bodySmall, 'max-w-sm')}>
            {hasActiveFilter
              ? 'Tente ajustar os filtros ou buscar por outro termo.'
              : 'Quando houver formulários publicados, eles aparecerão aqui.'}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, 'mt-4')}
            >
              <X className="w-4 h-4" />
              Limpar filtros
            </button>
          )}
        </div>
      )}

      {/* Cards grid */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
          {filtered.map((form) => {
            const borderColor = form.sectorColor || '#d4d4d8'
            const totalResponses = form.stats?.total ?? 0
            const hasApproval = form.stats?.requiresApproval
            const approvedPct = hasApproval && totalResponses > 0 ? Math.round((form.stats!.approved / totalResponses) * 100) : 0

            return (
              <button
                key={form.id}
                type="button"
                onClick={() => navigate(`/forms/${form.id}/table`)}
                className="bg-white rounded-xl shadow-sm border-l-4 p-5 text-left cursor-pointer group transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 focus:outline-none"
                style={{ borderLeftColor: borderColor }}
              >
                <div className="flex items-start gap-3 mb-3">
                  <div
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl transition-colors"
                    style={{ backgroundColor: `${borderColor}18` }}
                  >
                    <FileSpreadsheet className="h-5 w-5" style={{ color: borderColor }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className={clsx(DesignTokens.typography.label, 'truncate text-zinc-900')}>
                      {form.title}
                    </h3>
                    {form.description && (
                      <p className={clsx(DesignTokens.typography.bodySmall, 'line-clamp-2 mt-0.5')}>
                        {form.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Badges row */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  {form.sectorName && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: `${form.sectorColor || '#a1a1aa'}18`, color: form.sectorColor || '#71717a' }}
                    >
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: form.sectorColor || '#a1a1aa' }} />
                      {form.sectorName}
                    </span>
                  )}
                  {form.stateIds && form.stateIds.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                      <MapPin className="h-2.5 w-2.5" />
                      {form.stateIds.length === 1
                        ? form.stateIds[0]
                        : `${form.stateIds.length} estados`}
                    </span>
                  )}
                </div>

                {/* Stats row */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                    <FileSpreadsheet className="h-2.5 w-2.5" />
                    {totalResponses} resposta{totalResponses !== 1 ? 's' : ''}
                  </span>
                  {hasApproval && (form.stats!.pending > 0) && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                      <Clock className="h-2.5 w-2.5" />
                      {form.stats!.pending}
                    </span>
                  )}
                  {hasApproval && (form.stats!.approved > 0) && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <CheckCircle className="h-2.5 w-2.5" />
                      {form.stats!.approved}
                    </span>
                  )}
                  {hasApproval && (form.stats!.rejected > 0) && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                      <AlertCircle className="h-2.5 w-2.5" />
                      {form.stats!.rejected}
                    </span>
                  )}
                </div>

                {/* Approval progress bar */}
                {hasApproval && totalResponses > 0 && (
                  <div className="mt-3">
                    <div className="h-1 w-full rounded-full bg-zinc-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                        style={{ width: `${approvedPct}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-zinc-400 mt-1 text-right">{approvedPct}% aprovado</p>
                  </div>
                )}
              </button>
            )
          })}
        </div>
      )}
    </DashboardLayout>
    </PageTransition>
  )
}
