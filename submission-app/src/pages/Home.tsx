import React, { useState, useMemo, useCallback, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'
import { useAuth } from '../contexts/AuthContext'
import { useSector } from '../contexts/SectorContext'
import { AppLayout } from '../components/layout/AppLayout'
import { Form } from '../types/form'
import {
  Search,
  FileText,
  Lock,
  Inbox,
  X,
  ChevronDown,
  ChevronUp,
  Heart,
} from 'lucide-react'
import { useGetWithConfig, useApiWithConfig } from '../hooks/useApiWithConfig'
import { MOCK_FORMS, MOCK_STATES } from '../data/mockData'
import { icons } from '../config/icons'
import { InteractiveMap } from '../components/map/InteractiveMap'
import { Loading } from '../components/layout/Loading'
import { getSectorIcon } from '../utils/sectorIcons'

const LOADING_MAX_MS = 1000

const BLOCKED_SECTOR_PATTERN = /bem[\s\-]*estar/i

const STATE_PARAM = 'state'

export const Home: React.FC = () => {
  const { isLoading: authLoading } = useAuth()
  const { sectors, selectedSectorId } = useSector()
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState('')
  const [loadingTimedOut, setLoadingTimedOut] = useState(false)
  /** Quais setores estão com a lista expandida (id -> true); só usado quando não há setor selecionado na sidebar */
  const [expandedSectors, setExpandedSectors] = useState<Record<string, boolean>>({})

  // Buscar estados ativos da API (fallback para MOCK_STATES)
  const { data: statesData, error: statesError } = useGetWithConfig<{ id: string; name: string }[]>('/public/states', { immediate: true })
  const statesTimedOut = loadingTimedOut || statesError.hasError
  const availableStates = (statesData && statesData.length > 0) ? statesData : (statesTimedOut ? MOCK_STATES : [])

  /** Estado selecionado; sincronizado com URL ?state= para sobreviver a remontagens */
  const [selectedState, setSelectedStateInternal] = useState<string | null>(() => {
    const q = searchParams.get(STATE_PARAM)
    return q || null
  })

  // Buscar formulários sob demanda quando o estado muda
  const { data: formsData, loading: formsLoading, error: formsError, execute: fetchForms } = useApiWithConfig<Form[]>(
    (client) => client.get(`/public/forms${selectedState ? `?state=${selectedState}` : ''}`),
    {}
  )

  // Disparar busca de formulários quando um estado é selecionado
  useEffect(() => {
    if (selectedState) {
      fetchForms()
    }
  }, [selectedState]) // eslint-disable-line react-hooks/exhaustive-deps

  const apiLoading = formsLoading.isLoading
  const apiFailed = formsError.hasError
  const useMockData = loadingTimedOut || apiFailed

  const forms = (formsData && formsData.length > 0) ? formsData : (useMockData ? MOCK_FORMS : [])

  const isLoading = apiLoading && !loadingTimedOut && !apiFailed

  const showFullPageSkeleton = isLoading && selectedState !== null

  // Sincronizar selectedState com a URL para que persista ao remontar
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
    const valid = q && availableStates.some((s) => s.id === q) ? q : null
    setSelectedStateInternal(valid)
  }, [searchParams, availableStates])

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

  /** Setores exibidos: cada um com sua lista de formulários. Se há setor selecionado na sidebar, só esse setor. */
  const displayedSectors = useMemo(() => {
    const base = sectors
      .map((sector: { id: string; name: string; description?: string; [k: string]: unknown }) => ({
        ...sector,
        forms: filteredForms.filter((form: Form) => form.sector?.id === sector.id),
      }))
    if (selectedSectorId) return base.filter((s: { id: string }) => s.id === selectedSectorId)
    return base.filter((sector: { name: string; forms: Form[] }) => sector.forms.length > 0 || BLOCKED_SECTOR_PATTERN.test(sector.name))
  }, [sectors, filteredForms, selectedSectorId])

  const toggleSector = useCallback((sectorId: string) => {
    setExpandedSectors((prev) => ({ ...prev, [sectorId]: !prev[sectorId] }))
  }, [])

  // Tela de transição até o usuário/permissões estarem prontos (evita "Olá" e Admin aparecerem com delay)
  if (authLoading) {
    return <Loading />
  }

  // ── Tela de carregamento (cubo JAPHub girando) quando há estado selecionado e ainda carregando formulários/setores ──
  if (showFullPageSkeleton) {
    return (
      <AppLayout headerTitle="Formulários" headerSubtitle="FORMULÁRIOS DISPONÍVEIS">
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="text-center">
            <img
              src={icons.logoJaphub}
              alt=""
              className="w-14 h-14 mx-auto mb-4 opacity-90 animate-spin"
              aria-hidden
            />
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.primary, 'font-medium')}>
              Carregando
            </p>
          </div>
        </div>
      </AppLayout>
    )
  }

  // ── Page ───────────────────────────────────────────────────────────────────
  const totalFormsCount = filteredForms.length
  // Sem estado selecionado: mostrar seletor de estado na hora (tela inicial). Com estado: mostrar setores/formulários.
  const showStateSelector = selectedState === null
  const showSectors = selectedState !== null

  return (
    <AppLayout headerTitle="Formulários" headerSubtitle="FORMULÁRIOS DISPONÍVEIS">
      <div
        className={clsx(
          DesignTokens.spacing.sectionLarge,
          /* Só estados + mapa: centraliza no espaço entre header e footer */
          showStateSelector && 'flex min-h-0 flex-1 flex-col justify-center py-4 sm:py-8',
        )}
      >
            {/* Seletor de Estado (só em modo mock, antes de escolher) — "Olá" fica só no header */}
            {showStateSelector && (
              <section className={clsx('animate-fade-in', DesignTokens.spacing.section, 'mb-0')}>
                <div className={clsx('grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 mb-6', DesignTokens.spacing.gap)}>
                  {availableStates.map((state) => (
                    <button
                      key={state.id}
                      type="button"
                      onClick={() => setSelectedState(state.id)}
                      title={`${state.name} (${state.id})`}
                      className={clsx(
                        'flex flex-col items-center justify-center gap-0.5 py-4 px-3 border-2 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30',
                        DesignTokens.japhub.card.baseBordered,
                        DesignTokens.animation.transitionSlow,
                        selectedState === state.id
                          ? 'border-japhub-gray-dark bg-japhub-gray-light/70 ring-2 ring-japhub-gray-dark/20 shadow-sm'
                          : 'hover:border-japhub-gray-dark hover:bg-japhub-gray-light/50 hover:shadow-md',
                      )}
                    >
                      <span
                        className={clsx(
                          DesignTokens.typography.mainHeaderTitle,
                          DesignTokens.japhub.text.primary,
                          'tracking-tight leading-none',
                        )}
                      >
                        {state.id}
                      </span>
                      <span className={clsx(DesignTokens.typography.label, DesignTokens.japhub.text.secondary, 'leading-tight')}>
                        {state.name}
                      </span>
                    </button>
                  ))}
                </div>
                <InteractiveMap
                  selectedState={selectedState}
                  onSelectState={setSelectedState}
                  states={availableStates}
                />
              </section>
            )}

            {/* Estado selecionado + trocar (sempre que houver estado na URL, para não sumir ao voltar do form) */}
            {selectedState && (
              <div className={clsx('flex flex-wrap items-center mb-6', DesignTokens.spacing.gap)}>
                <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>Estado:</span>
                <span
                  className={clsx(
                    'inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold shadow-sm',
                    DesignTokens.japhub.card.baseBordered,
                    DesignTokens.japhub.text.primary,
                  )}
                >
                  {availableStates.find((s) => s.id === selectedState)?.name} ({selectedState})
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedState(null)}
                  className={clsx(DesignTokens.typography.bodySmall, 'font-medium text-japhub-gray-dark underline hover:no-underline focus:outline-none')}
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
                    className={clsx(
                      'h-12 w-full input-with-icon-left input-with-icon-right shadow-sm',
                      DesignTokens.japhub.form.control,
                    )}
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
                  <p className={clsx('mt-3', DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary)}>
                    {totalFormsCount} {totalFormsCount === 1 ? 'formulário disponível' : 'formulários disponíveis'}
                  </p>
                )}
              </div>
            )}

            {/* Setores expansíveis + listas de formulários */}
            {showSectors && (
              <div className="space-y-4 pb-24">
                {displayedSectors.length === 0 && (
                  <div
                    className={clsx(
                      'flex flex-col items-center justify-center py-16 sm:py-24 backdrop-blur-sm animate-fade-in',
                      DesignTokens.japhub.card.baseBordered,
                      DesignTokens.card.paddingLarge,
                    )}
                  >
                    <div className="w-16 h-16 bg-japhub-gray-light rounded-2xl flex items-center justify-center mb-5 border border-gray-200">
                      <Inbox className="w-8 h-8 text-japhub-gray-medium" />
                    </div>
                    <h3 className={clsx(DesignTokens.typography.sectionTitle, DesignTokens.japhub.text.primary, 'mb-2')}>
                      Nenhum formulário encontrado
                    </h3>
                    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mb-8 text-center max-w-md px-4')}>
                      {searchTerm
                        ? `Não encontramos resultados para "${searchTerm}". Tente outro termo.`
                        : 'Não há formulários disponíveis no momento.'}
                    </p>
                    {searchTerm && (
                      <button
                        type="button"
                        onClick={() => setSearchTerm('')}
                        className={clsx(DesignTokens.japhub.button.secondary, 'text-sm font-semibold')}
                      >
                        Limpar busca
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-4">
                  {displayedSectors.map((sector: { id: string; name: string; description?: string; forms: Form[] }, sectorIndex: number) => {
                    const SectorIcon = getSectorIcon(sector)
                    /** Com setor selecionado na sidebar, mostramos direto a lista de formulários (sem expandir). Senão, cards expansíveis. */
                    const isExpanded = selectedSectorId ? true : (expandedSectors[sector.id] ?? false)
                    return (
                      <section
                        key={sector.id}
                        className={clsx(
                          'animate-fade-in overflow-hidden backdrop-blur-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300',
                          DesignTokens.japhub.card.baseBordered,
                        )}
                        style={{ animationDelay: `${sectorIndex * 50}ms` }}
                      >
                        {!selectedSectorId ? (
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
                                <h2 className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.japhub.text.primary, '!normal-case')}>
                                  {sector.name}
                                </h2>
                                {sector.description && (
                                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mt-0.5')}>
                                    {sector.description}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <span
                                className={clsx(
                                  DesignTokens.typography.label,
                                  'rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-semibold text-japhub-gray-medium',
                                )}
                              >
                                {sector.forms.length} {sector.forms.length === 1 ? 'formulário' : 'formulários'}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-5 h-5 text-japhub-gray-dark" aria-hidden />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-japhub-gray-dark" aria-hidden />
                              )}
                            </div>
                          </button>
                        ) : (
                          <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
                            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center flex-shrink-0 shadow-sm">
                              <SectorIcon className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <h2 className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.japhub.text.primary, '!normal-case')}>
                                {sector.name}
                              </h2>
                              {sector.description && (
                                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mt-0.5')}>
                                  {sector.description}
                                </p>
                              )}
                            </div>
                            <span
                              className={clsx(
                                DesignTokens.typography.label,
                                'ml-auto rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-semibold text-japhub-gray-medium',
                              )}
                            >
                              {sector.forms.length} {sector.forms.length === 1 ? 'formulário' : 'formulários'}
                            </span>
                          </div>
                        )}

                        {isExpanded && (
                          BLOCKED_SECTOR_PATTERN.test(sector.name) ? (
                            <div className="border-t border-gray-100 px-5 py-8 text-center">
                              <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-4 border border-amber-200">
                                <Lock className="w-7 h-7 text-amber-500" />
                              </div>
                              <h3 className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.japhub.text.primary, '!normal-case mb-2')}>
                                Formulários em migração
                              </h3>
                              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'max-w-md mx-auto mb-5')}>
                                Os formulários do <strong>Espaço Bem Estar</strong> ainda devem ser preenchidos pelo <strong>Jotform</strong>. Em breve estarão disponíveis aqui no JAPHub.
                              </p>
                              <Link
                                to="/wellness"
                                className={clsx(
                                  'inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                                  'bg-emerald-600 text-white hover:bg-emerald-700',
                                )}
                              >
                                <Heart className="w-4 h-4" />
                                Agendar sessão — Espaço Bem Estar
                              </Link>
                            </div>
                          ) : (
                          <div className="border-t border-gray-100 divide-y divide-gray-100">
                            {sector.forms.map((form: Form) => (
                              <Link
                                key={form.id}
                                to={`/form/${form.id}`}
                                state={{ fromState: selectedState ?? undefined }}
                                className="group flex items-center gap-4 px-5 py-4 hover:bg-japhub-gray-light/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 rounded-xl mx-2 my-1"
                              >
                                <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0 group-hover:bg-japhub-gray-dark transition-colors duration-200 border border-gray-200/80">
                                  <FileText className="w-6 h-6 text-japhub-gray-dark group-hover:text-white transition-colors duration-200" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className={clsx(DesignTokens.typography.label, DesignTokens.japhub.text.primary, 'text-base leading-snug group-hover:text-japhub-gray-dark')}>
                                    {form.title}
                                  </h3>
                                  {form.description && (
                                    <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.japhub.text.secondary, 'mt-0.5 line-clamp-1')}>
                                      {form.description}
                                    </p>
                                  )}
                                  {form.formSchema?.settings?.requireAuthentication && (
                                    <span
                                      className={clsx(
                                        DesignTokens.typography.bodySmall,
                                        'mt-1.5 inline-flex items-center gap-1 text-japhub-gray-medium',
                                      )}
                                    >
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
                          )
                        )}
                      </section>
                    )
                  })}
                </div>
              </div>
            )}
      </div>

    </AppLayout>
  )
}
