import React, { useState, useMemo, useCallback, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { AccessibilityMenu } from '../components/ui/AccessibilityMenu'
import { Form } from '../types/form'
import {
  Search,
  FileText,
  Building2,
  Users,
  DollarSign,
  Truck,
  Settings,
  ClipboardList,
  Megaphone,
  FolderOpen,
  Lock,
  Inbox,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'
import { MOCK_FORMS, MOCK_SECTORS, MOCK_STATES } from '../data/mockData'
import { icons } from '../config/icons'
import { InteractiveMap } from '../components/map/InteractiveMap'

const getSectorIcon = (sectorName: string): React.ElementType => {
  const iconMap: Record<string, React.ElementType> = {
    'rh': Users,
    'recursos humanos': Users,
    'departamento pessoal': Users,
    'financeiro': DollarSign,
    'financas': DollarSign,
    'logistica': Truck,
    'logística': Truck,
    'infraestrutura': Settings,
    'inovacao': ClipboardList,
    'inovação': ClipboardList,
    'marketing': Megaphone,
    'comercial': Building2,
    'vendas': Building2,
  }
  return iconMap[sectorName.toLowerCase().trim()] || FolderOpen
}

const LOADING_MAX_MS = 3500

const STATE_PARAM = 'state'

export const Home: React.FC = () => {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState('')
  const [loadingTimedOut, setLoadingTimedOut] = useState(false)
  /** Estado selecionado (só usado em modo mock); sincronizado com URL ?state= para sobreviver a remontagens */
  const [selectedState, setSelectedStateInternal] = useState<string | null>(() => {
    const q = searchParams.get(STATE_PARAM)
    return q && MOCK_STATES.some((s) => s.id === q) ? q : null
  })
  /** Quais setores estão com a lista expandida (id -> true) */
  const [expandedSectors, setExpandedSectors] = useState<Record<string, boolean>>({})

  const { data: formsData, loading: formsLoading, error: formsError } = useGetWithConfig<Form[]>('/public/forms', { immediate: true })
  const { data: sectorsData, loading: sectorsLoading, error: sectorsError } = useGetWithConfig<any[]>('/public/sectors', { immediate: true })

  const apiLoading = formsLoading.isLoading || sectorsLoading.isLoading
  const apiFailed = formsError.hasError || sectorsError.hasError
  const useMockData = loadingTimedOut || apiFailed

  const forms = (formsData && formsData.length > 0) ? formsData : (useMockData ? MOCK_FORMS : [])
  const sectors = (sectorsData && sectorsData.length > 0) ? sectorsData : (useMockData ? MOCK_SECTORS : [])

  const isLoading = apiLoading && !loadingTimedOut && !apiFailed

  // Sincronizar selectedState com a URL para que persista ao remontar (ex.: após atualização do AuthContext)
  const setSelectedState = useCallback((stateId: string | null) => {
    setSelectedStateInternal(stateId)
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (stateId) next.set(STATE_PARAM, stateId)
      else next.delete(STATE_PARAM)
      return next
    }, { replace: true })
  }, [setSearchParams])

  // Ao montar ou quando a URL mudar externamente, refletir no state
  useEffect(() => {
    const q = searchParams.get(STATE_PARAM)
    const valid = q && MOCK_STATES.some((s) => s.id === q) ? q : null
    setSelectedStateInternal(valid)
  }, [searchParams])

  React.useEffect(() => {
    const t = setTimeout(() => setLoadingTimedOut(true), LOADING_MAX_MS)
    return () => clearTimeout(t)
  }, [])

  const filteredForms = useMemo(() => {
    return forms.filter((form: Form) =>
      !searchTerm ||
      form.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      form.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [forms, searchTerm])

  /** Setores exibidos: cada um com sua lista de formulários. Sem opção "Geral". */
  const displayedSectors = useMemo(() => {
    return sectors
      .map((sector: any) => ({
        ...sector,
        forms: filteredForms.filter((form: Form) => form.sector?.id === sector.id),
      }))
      .filter((sector: any) => sector.forms.length > 0)
  }, [sectors, filteredForms])

  const toggleSector = useCallback((sectorId: string) => {
    setExpandedSectors((prev) => ({ ...prev, [sectorId]: !prev[sectorId] }))
  }, [])

  // ── Skeleton (só por pouco tempo; após timeout ou erro mostramos a página) ──
  if (isLoading) {
    return (
      <AppLayout user={user}>
        <div className="flex-1 overflow-auto">
          <div className="relative min-h-full bg-japhub-gray-light">
            <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(62,63,64,0.03)_0%,transparent_50%),linear-gradient(225deg,rgba(240,239,238,0.8)_0%,transparent_50%)]" />
            <div className="relative p-6 lg:p-8">
              <div className="max-w-4xl">
                <div className="h-10 w-56 bg-white/80 rounded-xl animate-pulse mb-6" />
                <div className="h-5 w-80 bg-white/60 rounded animate-pulse mb-8" />
                <div className="h-12 w-full max-w-xl bg-white rounded-xl border border-gray-200 animate-pulse mb-6" />
                <div className="h-5 w-40 bg-white/60 rounded animate-pulse mb-8" />
              </div>
              <div className="space-y-6">
                {[1, 2].map(i => (
                  <div key={i} className="rounded-2xl bg-white/90 border border-gray-200 overflow-hidden shadow-sm">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/80">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-200 animate-pulse" />
                        <div className="space-y-2">
                          <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
                          <div className="h-3 w-32 bg-gray-100 rounded animate-pulse" />
                        </div>
                      </div>
                      <div className="h-6 w-20 bg-gray-100 rounded-lg animate-pulse" />
                    </div>
                    <div className="divide-y divide-gray-100">
                      {[1, 2].map(j => (
                        <div key={j} className="px-5 py-4 flex items-center gap-4">
                          <div className="w-12 h-12 bg-gray-100 rounded-xl animate-pulse flex-shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse" />
                            <div className="h-3 w-1/2 bg-gray-100 rounded animate-pulse" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </AppLayout>
    )
  }

  // ── Page ───────────────────────────────────────────────────────────────────
  const totalFormsCount = filteredForms.length
  const userName = user?.name?.split(' ')[0] || 'Usuário'
  const showStateSelector = useMockData && selectedState === null
  const showSectors = !useMockData || selectedState !== null

  return (
    <AppLayout user={user}>
      <div className="flex-1 overflow-auto">
        <div className="relative min-h-full bg-japhub-gray-light">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `
                linear-gradient(135deg, rgba(62,63,64,0.04) 0%, transparent 45%),
                linear-gradient(225deg, rgba(240,239,238,0.9) 0%, transparent 40%),
                radial-gradient(ellipse 80% 50% at 20% 0%, rgba(62,63,64,0.06) 0%, transparent 50%)
              `,
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.02]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0L30 60M0 30L60 30' stroke='%233E3F40' stroke-width='0.5' fill='none'/%3E%3C/svg%3E")`,
            }}
          />

          <div className="relative p-6 lg:p-8 xl:p-10">
            {/* Hero */}
            <div className="flex flex-wrap items-center gap-5 mb-8">
              <div className="flex items-center gap-4">
                <img
                  src={icons.circuloJapurabilidade}
                  alt="Japurá"
                  className="w-12 h-12 flex-shrink-0 object-contain"
                />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-japhub-black tracking-tight">
                    Olá, {userName}
                  </h1>
                  <p className="text-base text-japhub-gray-medium mt-0.5">
                    {showStateSelector
                      ? 'Selecione seu estado para ver os formulários disponíveis.'
                      : 'Escolha um setor e depois o formulário para preencher e enviar.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Seletor de Estado (só em modo mock, antes de escolher) */}
            {showStateSelector && (
              <section className="mb-10 animate-fade-in">
                <h2 className="text-lg font-bold text-japhub-black mb-1">Selecione o Estado</h2>
                <p className="text-sm text-japhub-gray-medium mb-4">Clique no card do estado ou na sigla no mapa abaixo.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 mb-6">
                  {MOCK_STATES.map((state) => (
                    <button
                      key={state.id}
                      type="button"
                      onClick={() => setSelectedState(state.id)}
                      title={`${state.name} (${state.id})`}
                      className={`flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 py-4 px-3 shadow-sm transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 ${
                        selectedState === state.id
                          ? 'border-japhub-gray-dark bg-japhub-gray-light/70 ring-2 ring-japhub-gray-dark/20'
                          : 'border-gray-200 bg-white hover:border-japhub-gray-dark hover:bg-japhub-gray-light/50 hover:shadow-md'
                      }`}
                    >
                      <span className="text-2xl font-extrabold text-japhub-black tracking-tight leading-none">{state.id}</span>
                      <span className="text-xs font-semibold text-japhub-gray-medium leading-tight">{state.name}</span>
                    </button>
                  ))}
                </div>
                <InteractiveMap
                  selectedState={selectedState}
                  onSelectState={setSelectedState}
                  states={MOCK_STATES}
                />
                <p className="mt-2 text-center text-xs text-japhub-gray-medium">
                  No mapa, cada sigla indica o estado; clique nela para selecionar.
                </p>
                <div className="mt-8 flex justify-center">
                  <img
                    src={icons.sloganHorizontal}
                    alt=""
                    className="max-w-xs w-full h-auto opacity-80"
                    aria-hidden
                  />
                </div>
              </section>
            )}

            {/* Estado selecionado + trocar (sempre que houver estado na URL, para não sumir ao voltar do form) */}
            {selectedState && (
              <div className="flex flex-wrap items-center gap-3 mb-6">
                <span className="text-sm text-japhub-gray-medium">Estado:</span>
                <span className="inline-flex items-center gap-2 rounded-xl bg-white border border-gray-200 px-4 py-2 text-sm font-semibold text-japhub-black shadow-sm">
                  {MOCK_STATES.find((s) => s.id === selectedState)?.name} ({selectedState})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedState(null)}
                  className="text-sm font-medium text-japhub-gray-dark underline hover:no-underline focus:outline-none"
                >
                  Trocar estado
                </button>
              </div>
            )}

            {/* Busca (só quando já passou do seletor de estado) */}
            {showSectors && (
              <div className="max-w-2xl mb-6">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-japhub-gray-medium pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar formulários..."
                    className="h-12 w-full rounded-xl bg-white border border-gray-200 pl-11 pr-10 text-base text-japhub-black placeholder:text-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/15 focus:border-japhub-gray-dark/40 transition-all shadow-sm"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 hover:bg-gray-100 text-japhub-gray-medium transition-colors"
                      aria-label="Limpar busca"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {displayedSectors.length > 0 && (
                  <p className="mt-3 text-sm text-japhub-gray-medium">
                    {totalFormsCount} {totalFormsCount === 1 ? 'formulário disponível' : 'formulários disponíveis'}
                  </p>
                )}
              </div>
            )}

            {/* Setores expansíveis + listas de formulários */}
            {showSectors && (
              <main className="space-y-4 pb-24">
                {displayedSectors.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 sm:py-24 rounded-2xl bg-white/90 border border-gray-200 shadow-sm backdrop-blur-sm animate-fade-in">
                    <div className="w-16 h-16 bg-japhub-gray-light rounded-2xl flex items-center justify-center mb-5 border border-gray-200">
                      <Inbox className="w-8 h-8 text-japhub-gray-medium" />
                    </div>
                    <h3 className="text-xl font-bold text-japhub-black mb-2">
                      Nenhum formulário encontrado
                    </h3>
                    <p className="text-sm text-japhub-gray-medium mb-8 text-center max-w-md px-4">
                      {searchTerm
                        ? `Não encontramos resultados para "${searchTerm}". Tente outro termo.`
                        : 'Não há formulários disponíveis no momento.'}
                    </p>
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-japhub-gray-dark hover:bg-japhub-gray-light transition-colors shadow-sm"
                      >
                        Limpar busca
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-4">
                  {displayedSectors.map((sector: any, sectorIndex: number) => {
                    const SectorIcon = getSectorIcon(sector.name)
                    const isExpanded = expandedSectors[sector.id] ?? false
                    return (
                      <section
                        key={sector.id}
                        className="animate-fade-in rounded-2xl bg-white/90 border border-gray-200 shadow-sm overflow-hidden backdrop-blur-sm"
                        style={{ animationDelay: `${sectorIndex * 50}ms` }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSector(sector.id)}
                          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-gray-50/80 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-japhub-gray-dark/20"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0 shadow-sm">
                              <SectorIcon className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <h2 className="text-lg font-bold text-japhub-black">
                                {sector.name}
                              </h2>
                              {sector.description && (
                                <p className="text-sm text-japhub-gray-medium mt-0.5">
                                  {sector.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            <span className="text-xs font-semibold text-japhub-gray-medium bg-white border border-gray-200 px-3 py-1.5 rounded-lg">
                              {sector.forms.length} {sector.forms.length === 1 ? 'formulário' : 'formulários'}
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-5 h-5 text-japhub-gray-dark" aria-hidden />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-japhub-gray-dark" aria-hidden />
                            )}
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="border-t border-gray-100 divide-y divide-gray-100">
                            {sector.forms.map((form: Form) => (
                              <Link
                                key={form.id}
                                to={`/form/${form.id}`}
                                state={{ fromState: selectedState ?? undefined }}
                                className="group flex items-center gap-4 px-5 py-4 hover:bg-japhub-gray-light/50 transition-colors duration-150"
                              >
                                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0 group-hover:bg-japhub-gray-dark transition-colors duration-200 border border-gray-200/80">
                                  <FileText className="w-6 h-6 text-japhub-gray-dark group-hover:text-white transition-colors duration-200" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-semibold text-japhub-black text-base leading-snug group-hover:text-japhub-gray-dark">
                                    {form.title}
                                  </h3>
                                  {form.description && (
                                    <p className="text-sm text-japhub-gray-medium mt-0.5 line-clamp-1">
                                      {form.description}
                                    </p>
                                  )}
                                  {form.formSchema?.settings?.requireAuthentication && (
                                    <span className="inline-flex items-center gap-1 mt-1.5 text-xs text-japhub-gray-medium">
                                      <Lock className="w-3 h-3 flex-shrink-0" />
                                      Requer login
                                    </span>
                                  )}
                                </div>
                                <div className="flex-shrink-0 text-japhub-gray-medium group-hover:text-japhub-gray-dark transition-colors">
                                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                  </svg>
                                </div>
                              </Link>
                            ))}
                          </div>
                        )}
                      </section>
                    )
                  })}
                </div>
              </main>
            )}
          </div>
        </div>
      </div>

      <AccessibilityMenu />
    </AppLayout>
  )
}
