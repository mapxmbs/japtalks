import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { usePermissions } from '../../contexts/PermissionContext'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { PageHeader } from '../../components/layout/PageHeader'
import { PageTransition } from '../../components/ui'
import { dashboardApi } from '../../services/dashboardApi'
import { sectorService, Sector } from '../../services/sectorService'
import { ErrorToast, useErrorToast, redirectTo, ApiError, ErrorType, DesignTokens } from '@japhub/shared'
import clsx from 'clsx'
import { ESTADOS_BR, SEM_ESTADO_ID } from '../../constants/estados'
import {
  BarChart3,
  ChevronRight,
  FileText,
  ArrowLeft,
  Building2,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  MapPin,
} from 'lucide-react'

interface FormItem {
  id: string
  title: string
  description?: string
  sectorId?: string
  formSchema?: { settings?: { stateIds?: string[] } }
  _count?: { submissions: number }
  stats?: {
    total?: number
    pending?: number
    approved?: number
    rejected?: number
    todaySubmissions?: number
  }
}

type View = 'estados' | 'sectors' | 'forms'
const SEM_SETOR_ID = '__sem_setor__'

function getFormStateIds(f: FormItem): string[] {
  const ids = f.formSchema?.settings?.stateIds
  return Array.isArray(ids) && ids.length > 0 ? ids : []
}

export const StatsResponsesPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [forms, setForms] = useState<FormItem[]>([])
  const [sectors, setSectors] = useState<Sector[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [view, setView] = useState<View>('estados')
  const [selectedEstadoId, setSelectedEstadoId] = useState<string | null>(null)
  const [selectedSectorId, setSelectedSectorId] = useState<string | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      redirectTo.login()
      return
    }
    if (!hasPermission('view_responses')) {
      navigate('/')
      return
    }
    loadData()
  }, [isAuthenticated, hasPermission, navigate])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [statsData, formsData, sectorsData] = await Promise.all([
        dashboardApi.getStats(),
        dashboardApi.getForms(true),
        sectorService.getSectors(true),
      ])
      setForms(Array.isArray(formsData) ? formsData : [])
      setSectors(sectorsData ?? [])
    } catch (e) {
      const err = e as Error
      showError(new ApiError({ message: err.message, userMessage: err.message, type: ErrorType.UNKNOWN_ERROR, timestamp: new Date().toISOString() }))
    } finally {
      setIsLoading(false)
    }
  }

  const dashboard = useMemo(() => {
    let total = 0
    let pending = 0
    let approved = 0
    let rejected = 0
    let today = 0
    forms.forEach((f) => {
      const t = f.stats?.total ?? f._count?.submissions ?? 0
      total += t
      pending += f.stats?.pending ?? 0
      approved += f.stats?.approved ?? 0
      rejected += f.stats?.rejected ?? 0
      today += f.stats?.todaySubmissions ?? 0
    })
    const apiStats = dashboardApi.getStats as () => Promise<any>
    return { total, pending, approved, rejected, today }
  }, [forms])

  // Por estado: mesmo critério da tela Total de formulários (form pode estar em vários estados)
  const byEstado = useMemo(() => {
    const map = new Map<
      string,
      { estadoName: string; forms: FormItem[]; totalResponses: number }
    >()
    for (const e of ESTADOS_BR) {
      map.set(e.id, { estadoName: e.name, forms: [], totalResponses: 0 })
    }
    map.set(SEM_ESTADO_ID, { estadoName: 'Sem estado', forms: [], totalResponses: 0 })
    for (const f of forms) {
      const stateIds = getFormStateIds(f)
      const total = f.stats?.total ?? f._count?.submissions ?? 0
      if (stateIds.length === 0) {
        const entry = map.get(SEM_ESTADO_ID)!
        entry.forms.push(f)
        entry.totalResponses += total
      } else {
        for (const estadoId of stateIds) {
          if (!map.has(estadoId)) map.set(estadoId, { estadoName: estadoId, forms: [], totalResponses: 0 })
          const entry = map.get(estadoId)!
          if (entry.forms.every((x) => x.id !== f.id)) {
            entry.forms.push(f)
            entry.totalResponses += total
          }
        }
      }
    }
    return map
  }, [forms])

  const estadoList = useMemo(() => {
    const list: { id: string; name: string; responseCount: number; formCount: number }[] = []
    byEstado.forEach((entry, id) => {
      if (entry.forms.length === 0) return
      const name = id === SEM_ESTADO_ID ? entry.estadoName : (ESTADOS_BR.find((e) => e.id === id)?.name ?? entry.estadoName)
      list.push({
        id,
        name,
        responseCount: entry.totalResponses,
        formCount: entry.forms.length,
      })
    })
    return list.sort((a, b) => b.responseCount - a.responseCount)
  }, [byEstado])

  const formsInSelectedEstado = useMemo(() => {
    if (!selectedEstadoId) return []
    return byEstado.get(selectedEstadoId)?.forms ?? []
  }, [byEstado, selectedEstadoId])

  const bySectorInEstado = useMemo(() => {
    const map = new Map<
      string,
      { sector: Sector | null; forms: FormItem[]; totalResponses: number }
    >()
    for (const s of sectors) {
      map.set(s.id, { sector: s, forms: [], totalResponses: 0 })
    }
    map.set(SEM_SETOR_ID, { sector: null, forms: [], totalResponses: 0 })
    for (const f of formsInSelectedEstado) {
      const key = f.sectorId || SEM_SETOR_ID
      if (!map.has(key)) map.set(key, { sector: null, forms: [], totalResponses: 0 })
      const entry = map.get(key)!
      entry.forms.push(f)
      entry.totalResponses += f.stats?.total ?? f._count?.submissions ?? 0
    }
    return map
  }, [formsInSelectedEstado, sectors])

  const sectorListInEstado = useMemo(() => {
    const list: { id: string; name: string; responseCount: number; formCount: number }[] = []
    bySectorInEstado.forEach((entry, id) => {
      if (entry.forms.length === 0) return
      if (id === SEM_SETOR_ID) {
        list.push({ id: SEM_SETOR_ID, name: 'Sem setor', responseCount: entry.totalResponses, formCount: entry.forms.length })
      } else if (entry.sector) {
        list.push({
          id: entry.sector.id,
          name: entry.sector.name,
          responseCount: entry.totalResponses,
          formCount: entry.forms.length,
        })
      }
    })
    return list.sort((a, b) => b.responseCount - a.responseCount)
  }, [bySectorInEstado])

  const selectedEntry = useMemo(() => {
    if (!selectedSectorId) return null
    return bySectorInEstado.get(selectedSectorId) ?? null
  }, [bySectorInEstado, selectedSectorId])

  const selectedEstadoName =
    selectedEstadoId === SEM_ESTADO_ID
      ? 'Sem estado'
      : ESTADOS_BR.find((e) => e.id === selectedEstadoId)?.name ?? selectedEstadoId ?? ''
  const selectedSectorName =
    selectedSectorId === SEM_SETOR_ID
      ? 'Sem setor'
      : sectors.find((s) => s.id === selectedSectorId)?.name ?? 'Setor'

  const handleBackToEstados = () => {
    setView('estados')
    setSelectedEstadoId(null)
    setSelectedSectorId(null)
  }

  const handleBackToSectors = () => {
    setView('sectors')
    setSelectedSectorId(null)
  }

  return (
    <PageTransition>
    <DashboardLayout
      user={user}
      header={
        <PageHeader
          variant="screen"
          title="Total de Respostas"
          description={view === 'estados'
            ? 'Clique em um estado para ver os setores e depois os formulários. Ao lado de cada estado está a quantidade de respostas.'
            : view === 'sectors'
              ? `Respostas do estado: ${selectedEstadoName}. Clique em um setor para ver os formulários.`
              : `Respostas de ${selectedEstadoName} › ${selectedSectorName}. Clique em um formulário para ver a tabela.`}
        />
      }
    >
      <>
      <div className="mb-4 flex justify-end">
        <Link
          to="/"
          className="inline-flex items-center justify-center p-2.5 rounded-xl border border-zinc-200 bg-white text-japhub-text shadow-sm transition-colors hover:bg-japhub-gray-light hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 w-fit"
          title="Voltar ao dashboard"
          aria-label="Voltar ao dashboard"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        </Link>
      </div>
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-100 animate-pulse" />
            ))}
          </div>
          <div className="h-48 rounded-xl bg-zinc-100 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-zinc-100 animate-pulse" />
            ))}
          </div>
        </div>
      ) : view === 'forms' && selectedEntry ? (
        <>
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToSectors}
              className="inline-flex items-center justify-center p-2 rounded-lg border border-zinc-200 bg-white text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              title="Voltar aos setores"
              aria-label="Voltar aos setores"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleBackToEstados}
              className="inline-flex items-center justify-center p-2 rounded-lg border border-zinc-200 bg-white text-japhub-gray-medium hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              title="Voltar aos estados"
              aria-label="Voltar aos estados"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Total de respostas neste setor
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {selectedEntry.totalResponses.toLocaleString('pt-BR')}
            </p>
          </div>
          {selectedEntry.forms.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhum formulário com respostas neste setor.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...selectedEntry.forms]
                .sort(
                  (a, b) =>
                    (b.stats?.total ?? b._count?.submissions ?? 0) -
                    (a.stats?.total ?? a._count?.submissions ?? 0)
                )
                .map((form) => {
                  const count = form.stats?.total ?? form._count?.submissions ?? 0
                  return (
                    <Link
                      key={form.id}
                      to={`/forms/${form.id}/table`}
                      className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    >
                      <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-japhub-text" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-japhub-text truncate">{form.title}</p>
                        <p className={DesignTokens.typography.bodySmall}>
                          {count} resposta{count !== 1 ? 's' : ''}
                          {(form.stats?.pending ?? 0) > 0 && (
                            <span className="ml-1 text-amber-600">
                              · {form.stats?.pending} pendente{(form.stats?.pending ?? 0) !== 1 ? 's' : ''}
                            </span>
                          )}
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                    </Link>
                  )
                })}
            </div>
          )}
        </>
      ) : view === 'sectors' ? (
        <>
          <div className="mb-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToEstados}
              className="inline-flex items-center justify-center p-2 rounded-lg border border-zinc-200 bg-white text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
              title="Voltar aos estados"
              aria-label="Voltar aos estados"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Respostas no estado: {selectedEstadoName}
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {formsInSelectedEstado.reduce((acc, f) => acc + (f.stats?.total ?? f._count?.submissions ?? 0), 0).toLocaleString('pt-BR')}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por setor</h2>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
            Clique em um setor para ver os formulários e acessar as tabelas de respostas.
          </p>
          {sectorListInEstado.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhum setor com respostas neste estado.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sectorListInEstado.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSectorId(item.id)
                    setView('forms')
                  }}
                  className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                >
                  <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-6 h-6 text-japhub-text" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className={clsx(DesignTokens.typography.cardTitle, 'tracking-tight truncate')}>
                      {item.name}
                    </h3>
                    <p className={clsx(DesignTokens.typography.label, 'mt-1')}>
                      {item.responseCount} resposta{item.responseCount !== 1 ? 's' : ''}
                    </p>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                      {item.formCount} formulário{item.formCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Dashboard de respostas: cards de métricas */}
          <section className="mb-8" aria-label="Métricas de respostas">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-4')}>Resumo de respostas</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                    <BarChart3 className="w-5 h-5 text-white" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Total
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.total.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5 text-amber-700" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Pendentes
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.pending.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-emerald-700" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Aprovadas
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.approved.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center flex-shrink-0">
                    <XCircle className="w-5 h-5 text-red-700" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Rejeitadas
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.rejected.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm col-span-2 sm:col-span-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-5 h-5 text-japhub-text" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Hoje
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.today.toLocaleString('pt-BR')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Por estado: mesma organização da tela Total de formulários */}
          <section aria-label="Respostas por estado">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por estado</h2>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
              Clique em um estado para ver os setores e depois os formulários.
            </p>
            {estadoList.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className={DesignTokens.typography.bodySmall}>Nenhum formulário com respostas.</p>
                <Link
                  to="/forms/manage"
                  className={clsx(DesignTokens.typography.label, 'mt-4 inline-flex items-center gap-2 hover:underline')}
                >
                  Ver formulários
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {estadoList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedEstadoId(item.id)
                      setView('sectors')
                    }}
                    className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  >
                    <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-6 h-6 text-japhub-text" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className={clsx(DesignTokens.typography.cardTitle, 'tracking-tight truncate')}>
                        {item.name}
                      </h3>
                      <p className={clsx(DesignTokens.typography.label, 'mt-1')}>
                        {item.responseCount.toLocaleString('pt-BR')} resposta{item.responseCount !== 1 ? 's' : ''}
                      </p>
                      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                        {item.formCount} formulário{item.formCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </>
    </DashboardLayout>
    </PageTransition>
  )
}
