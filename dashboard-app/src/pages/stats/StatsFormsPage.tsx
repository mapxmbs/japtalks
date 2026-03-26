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
import { ChevronRight, ArrowLeft, Building2, FileText, MapPin } from 'lucide-react'

interface FormItem {
  id: string
  title: string
  description?: string
  sectorId?: string
  formSchema?: { settings?: { stateIds?: string[] } }
  _count?: { submissions: number }
  stats?: { total?: number; pending?: number; approved?: number; rejected?: number; todaySubmissions?: number }
}

type View = 'estados' | 'sectors' | 'forms'
const SEM_SETOR_ID = '__sem_setor__'

function getFormStateIds(f: FormItem): string[] {
  const ids = f.formSchema?.settings?.stateIds
  return Array.isArray(ids) && ids.length > 0 ? ids : []
}

export const StatsFormsPage: React.FC = () => {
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
      const [formsData, sectorsData] = await Promise.all([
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

  const totalForms = forms.length
  const totalResponses = useMemo(
    () => forms.reduce((acc, f) => acc + (f.stats?.total ?? f._count?.submissions ?? 0), 0),
    [forms]
  )

  // Por estado: cada estado tem lista de formulários (um form pode estar em vários estados)
  const byEstado = useMemo(() => {
    const map = new Map<string, { estadoName: string; forms: FormItem[] }>()
    for (const e of ESTADOS_BR) {
      map.set(e.id, { estadoName: e.name, forms: [] })
    }
    map.set(SEM_ESTADO_ID, { estadoName: 'Sem estado', forms: [] })
    for (const f of forms) {
      const stateIds = getFormStateIds(f)
      if (stateIds.length === 0) {
        const entry = map.get(SEM_ESTADO_ID)!
        entry.forms.push(f)
      } else {
        for (const estadoId of stateIds) {
          if (!map.has(estadoId)) map.set(estadoId, { estadoName: estadoId, forms: [] })
          const entry = map.get(estadoId)!
          if (entry.forms.every((x) => x.id !== f.id)) entry.forms.push(f)
        }
      }
    }
    return map
  }, [forms])

  const estadoList = useMemo(() => {
    const list: { id: string; name: string; count: number }[] = []
    byEstado.forEach((entry, id) => {
      if (entry.forms.length === 0) return
      const name = id === SEM_ESTADO_ID ? entry.estadoName : (ESTADOS_BR.find((e) => e.id === id)?.name ?? entry.estadoName)
      list.push({ id, name, count: entry.forms.length })
    })
    return list.sort((a, b) => b.count - a.count)
  }, [byEstado])

  // Dentro do estado selecionado: agrupar por setor
  const formsInSelectedEstado = useMemo(() => {
    if (!selectedEstadoId) return []
    return byEstado.get(selectedEstadoId)?.forms ?? []
  }, [byEstado, selectedEstadoId])

  const bySectorInEstado = useMemo(() => {
    const map = new Map<string, { sector: Sector | null; forms: FormItem[] }>()
    for (const s of sectors) {
      map.set(s.id, { sector: s, forms: [] })
    }
    map.set(SEM_SETOR_ID, { sector: null, forms: [] })
    for (const f of formsInSelectedEstado) {
      const key = f.sectorId || SEM_SETOR_ID
      if (!map.has(key)) map.set(key, { sector: null, forms: [] })
      const entry = map.get(key)!
      if (key !== SEM_SETOR_ID && !entry.sector) {
        entry.sector = sectors.find((s) => s.id === key) ?? null
      }
      entry.forms.push(f)
    }
    return map
  }, [formsInSelectedEstado, sectors])

  const sectorListInEstado = useMemo(() => {
    const list: { id: string; name: string; count: number }[] = []
    bySectorInEstado.forEach((entry, id) => {
      if (entry.forms.length === 0) return
      if (id === SEM_SETOR_ID) {
        list.push({ id: SEM_SETOR_ID, name: 'Sem setor', count: entry.forms.length })
      } else if (entry.sector) {
        list.push({ id: entry.sector.id, name: entry.sector.name, count: entry.forms.length })
      }
    })
    return list.sort((a, b) => b.count - a.count)
  }, [bySectorInEstado])

  const selectedForms = useMemo(() => {
    if (!selectedSectorId) return []
    return bySectorInEstado.get(selectedSectorId)?.forms ?? []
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

  const subtitleText =
    view === 'estados'
      ? 'Clique em um estado para ver os setores e depois os formulários. Ao lado de cada estado está a quantidade de formulários.'
      : view === 'sectors'
        ? `Setores do estado: ${selectedEstadoName}. Clique em um setor para ver os formulários.`
        : `Formulários de ${selectedEstadoName} › ${selectedSectorName}. Clique para ver as respostas.`

  return (
    <PageTransition>
    <DashboardLayout
      user={user}
      header={
        <PageHeader
          variant="screen"
          title="Total de Formulários"
          description={subtitleText}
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="rounded-xl border border-zinc-200 bg-white p-6 animate-pulse"
            >
              <div className="h-5 w-3/4 bg-zinc-200 rounded mb-3" />
              <div className="h-4 w-full bg-zinc-100 rounded mb-4" />
              <div className="h-8 w-20 bg-zinc-100 rounded" />
            </div>
          ))}
        </div>
      ) : view === 'forms' ? (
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
          {selectedForms.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhum formulário neste setor.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedForms.map((form) => {
                const count = form.stats?.total ?? form._count?.submissions ?? 0
                return (
                  <Link
                    key={form.id}
                    to={`/forms/${form.id}/table`}
                    className="group block rounded-xl border border-zinc-200 bg-white p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h2 className={clsx(DesignTokens.typography.cardTitle, 'tracking-tight truncate')}>
                          {form.title}
                        </h2>
                        {form.description && (
                          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1 line-clamp-2')}>
                            {form.description}
                          </p>
                        )}
                        <p className={clsx(DesignTokens.typography.label, 'mt-3')}>
                          {count} resposta{count !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                    </div>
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
              Formulários no estado: {selectedEstadoName}
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {formsInSelectedEstado.length}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por setor</h2>
          {sectorListInEstado.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhum setor com formulários neste estado.</p>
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
                    <h2 className={clsx(DesignTokens.typography.cardTitle, 'tracking-tight truncate')}>
                      {item.name}
                    </h2>
                    <p className={clsx(DesignTokens.typography.label, 'mt-1')}>
                      {item.count} formulário{item.count !== 1 ? 's' : ''}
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
          <div className="mb-6 flex flex-wrap items-center gap-4">
            <div className="rounded-xl border border-zinc-200 bg-white px-5 py-3">
              <span className={DesignTokens.typography.sectionSubtitle}>
                Formulários
              </span>
              <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
                {totalForms}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white px-5 py-3">
              <span className={DesignTokens.typography.sectionSubtitle}>
                Total de respostas
              </span>
              <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
                {totalResponses}
              </p>
            </div>
          </div>

          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por estado</h2>
          {estadoList.length === 0 ? (
            <div className="col-span-full rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhum formulário encontrado.</p>
              <Link
                to="/forms/manage"
                className={clsx(DesignTokens.typography.label, 'mt-4 inline-flex items-center gap-2 hover:underline')}
              >
                Ir para Formulários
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
                    <h2 className={clsx(DesignTokens.typography.cardTitle, 'tracking-tight truncate')}>
                      {item.name}
                    </h2>
                    <p className={clsx(DesignTokens.typography.label, 'mt-1')}>
                      {item.count} formulário{item.count !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </>
    </DashboardLayout>
    </PageTransition>
  )
}
