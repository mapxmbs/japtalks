import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { usePermissions } from '../../contexts/PermissionContext'
import { DashboardLayout } from '../../components/layout/DashboardLayout'
import { PageHeader } from '../../components/layout/PageHeader'
import { PageTransition } from '../../components/ui'
import { dashboardApi } from '../../services/dashboardApi'
import { sectorService, Sector } from '../../services/sectorService'
import { FormSubmission } from '../../types/form'
import { ErrorToast, useErrorToast, redirectTo, ApiError, ErrorType, DesignTokens } from '@japhub/shared'
import clsx from 'clsx'
import { ESTADOS_BR, SEM_ESTADO_ID } from '../../constants/estados'
import {
  Clock,
  Inbox,
  ChevronRight,
  ArrowLeft,
  Building2,
  CheckCircle,
  FileText,
  MapPin,
} from 'lucide-react'

type View = 'estados' | 'sectors' | 'list'
const SEM_SETOR_ID = '__sem_setor__'

function getFormStateIds(f: { formSchema?: { settings?: { stateIds?: string[] } } }): string[] {
  const ids = f.formSchema?.settings?.stateIds
  return Array.isArray(ids) && ids.length > 0 ? ids : []
}

export const StatsPendingPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [pending, setPending] = useState<FormSubmission[]>([])
  const [forms, setForms] = useState<{ id: string; sectorId?: string; formSchema?: { settings?: { stateIds?: string[] } } }[]>([])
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
    if (!hasPermission('approve_submissions')) {
      navigate('/')
      return
    }
    loadData()
  }, [isAuthenticated, hasPermission, navigate])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [submissionsData, formsData, sectorsData] = await Promise.all([
        dashboardApi.getAllSubmissions(),
        dashboardApi.getForms(true),
        sectorService.getSectors(true),
      ])
      const pendingList = submissionsData.filter((s) => s.status === 'pending')
      setPending(pendingList)
      setForms(Array.isArray(formsData) ? formsData : [])
      setSectors(sectorsData ?? [])
    } catch (e) {
      const err = e as Error
      showError(new ApiError({ message: err.message, userMessage: err.message, type: ErrorType.UNKNOWN_ERROR, timestamp: new Date().toISOString() }))
    } finally {
      setIsLoading(false)
    }
  }

  const formById = useMemo(() => {
    const map = new Map<string, { sectorId?: string; stateIds: string[] }>()
    forms.forEach((f) => {
      const stateIds = getFormStateIds(f)
      map.set(f.id, { sectorId: f.sectorId, stateIds: stateIds.length > 0 ? stateIds : [SEM_ESTADO_ID] })
    })
    return map
  }, [forms])

  const byEstado = useMemo(() => {
    const map = new Map<string, { estadoName: string; submissions: FormSubmission[] }>()
    for (const e of ESTADOS_BR) {
      map.set(e.id, { estadoName: e.name, submissions: [] })
    }
    map.set(SEM_ESTADO_ID, { estadoName: 'Sem estado', submissions: [] })
    for (const sub of pending) {
      const stateIds = formById.get(sub.formId)?.stateIds ?? [SEM_ESTADO_ID]
      for (const estadoId of stateIds) {
        if (!map.has(estadoId)) map.set(estadoId, { estadoName: estadoId, submissions: [] })
        map.get(estadoId)!.submissions.push(sub)
      }
    }
    return map
  }, [pending, formById])

  const estadoList = useMemo(() => {
    const list: { id: string; name: string; count: number }[] = []
    byEstado.forEach((entry, id) => {
      if (entry.submissions.length === 0) return
      const name = id === SEM_ESTADO_ID ? entry.estadoName : (ESTADOS_BR.find((e) => e.id === id)?.name ?? entry.estadoName)
      list.push({ id, name, count: entry.submissions.length })
    })
    return list.sort((a, b) => b.count - a.count)
  }, [byEstado])

  const pendingInSelectedEstado = useMemo(() => {
    if (!selectedEstadoId) return []
    return byEstado.get(selectedEstadoId)?.submissions ?? []
  }, [byEstado, selectedEstadoId])

  const bySectorInEstado = useMemo(() => {
    const map = new Map<string, { sector: Sector | null; submissions: FormSubmission[] }>()
    for (const s of sectors) {
      map.set(s.id, { sector: s, submissions: [] })
    }
    map.set(SEM_SETOR_ID, { sector: null, submissions: [] })
    for (const sub of pendingInSelectedEstado) {
      const form = formById.get(sub.formId)
      const sectorId = form?.sectorId ?? SEM_SETOR_ID
      if (!map.has(sectorId)) map.set(sectorId, { sector: null, submissions: [] })
      const entry = map.get(sectorId)!
      if (sectorId !== SEM_SETOR_ID && !entry.sector) {
        entry.sector = sectors.find((s) => s.id === sectorId) ?? null
      }
      entry.submissions.push(sub)
    }
    return map
  }, [pendingInSelectedEstado, sectors, formById])

  const sectorListInEstado = useMemo(() => {
    const list: { id: string; name: string; count: number }[] = []
    bySectorInEstado.forEach((entry, id) => {
      if (entry.submissions.length === 0) return
      if (id === SEM_SETOR_ID) {
        list.push({ id: SEM_SETOR_ID, name: 'Sem setor', count: entry.submissions.length })
      } else if (entry.sector) {
        list.push({ id: entry.sector.id, name: entry.sector.name, count: entry.submissions.length })
      }
    })
    return list.sort((a, b) => b.count - a.count)
  }, [bySectorInEstado])

  const selectedEntry = useMemo(() => {
    if (!selectedSectorId) return null
    return bySectorInEstado.get(selectedSectorId) ?? null
  }, [bySectorInEstado, selectedSectorId])

  const selectedEstadoName =
    selectedEstadoId === SEM_ESTADO_ID ? 'Sem estado' : ESTADOS_BR.find((e) => e.id === selectedEstadoId)?.name ?? selectedEstadoId ?? ''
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
          title="Pendentes"
          description={view === 'estados'
            ? 'Clique em um estado para ver os setores e depois as submissões pendentes. Use "Abrir Inbox" para aprovar ou rejeitar.'
            : view === 'sectors'
              ? `Pendentes no estado: ${selectedEstadoName}. Clique em um setor ou use "Abrir Inbox".`
              : `Pendentes em ${selectedEstadoName} › ${selectedSectorName}. Use "Revisar no Inbox" para aprovar ou rejeitar.`}
        />
      }
    >
      <>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
        <Link
          to="/"
          className="inline-flex items-center justify-center p-2.5 rounded-xl border border-zinc-200 bg-white text-japhub-text shadow-sm transition-colors hover:bg-japhub-gray-light hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 w-fit"
          title="Voltar ao dashboard"
          aria-label="Voltar ao dashboard"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
        </Link>
        <Link
          to="/inbox"
          className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
        >
          <Inbox className="w-4 h-4" strokeWidth={2} />
          Abrir Inbox
        </Link>
      </div>
      {isLoading ? (
        <div className="space-y-6">
          <div className="h-24 rounded-xl bg-zinc-100 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-20 rounded-xl bg-zinc-100 animate-pulse" />
            ))}
          </div>
        </div>
      ) : view === 'list' && selectedEntry ? (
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
            <Link
              to="/inbox"
              className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-3 py-2 text-sm font-semibold text-white hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            >
              <Inbox className="w-4 h-4" />
              Abrir Inbox
            </Link>
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Pendentes neste setor
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {selectedEntry.submissions.length}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Revisar submissões</h2>
          {selectedEntry.submissions.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhuma pendente neste setor.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {selectedEntry.submissions.map((s) => (
                <li key={s.id}>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-japhub-text" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-japhub-text truncate">
                          {s.form?.title ?? `Formulário ${s.formId}`}
                        </p>
                        <p className={DesignTokens.typography.bodySmall}>
                          Enviado por {s.submitter?.name ?? s.submittedBy}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Link
                        to={`/forms/${s.formId}/inbox`}
                        className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      >
                        <CheckCircle className="w-4 h-4" strokeWidth={2} />
                        Revisar no Inbox
                      </Link>
                      <Link
                        to={`/forms/${s.formId}/table`}
                        className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-japhub-text hover:bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      >
                        Ver tabela
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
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
            <Link
              to="/inbox"
              className="inline-flex items-center gap-2 rounded-xl bg-japhub-gray-dark px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-japhub-gray-dark/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
            >
              <Inbox className="w-4 h-4" strokeWidth={2} />
              Abrir Inbox
            </Link>
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Pendentes no estado: {selectedEstadoName}
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {pendingInSelectedEstado.length}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por setor</h2>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
            Selecione um setor para ver as pendentes e acessar o Inbox do formulário.
          </p>
          {sectorListInEstado.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhuma pendente neste estado.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sectorListInEstado.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedSectorId(item.id)
                    setView('list')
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
                      {item.count} pendente{item.count !== 1 ? 's' : ''}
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
          {/* Dashboard: total aguardando revisão */}
          <section className="mb-8" aria-label="Resumo de pendentes">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-4')}>Resumo</h2>
            <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                    <Clock className="w-6 h-6 text-japhub-text" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Aguardando revisão
                    </p>
                    <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
                      {pending.length}
                    </p>
                  </div>
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, 'max-w-md')}>
                  Clique em um setor para ver as submissões pendentes e use &quot;Revisar no Inbox&quot; para aprovar ou rejeitar.
                </p>
              </div>
            </div>
          </section>

          {/* Por estado: mesma organização da tela Total de formulários */}
          <section aria-label="Pendentes por estado">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por estado</h2>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
              Clique em um estado para ver os setores e depois as submissões pendentes.
            </p>
            {estadoList.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className={DesignTokens.typography.bodySmall}>Nenhuma submissão pendente no momento.</p>
                <Link
                  to="/inbox"
                  className={clsx(DesignTokens.typography.label, 'mt-4 inline-flex items-center gap-2 hover:underline')}
                >
                  Ir para o Inbox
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
                        {item.count} pendente{item.count !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                  </button>
                ))}
              </div>
            )}
          </section>
          <div className="mt-6">
            <Link
              to="/inbox"
              className={clsx(
                DesignTokens.typography.label,
                'inline-flex items-center gap-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 rounded'
              )}
            >
              Ver todas no Inbox
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
      <ErrorToast error={errorToast} onDismiss={dismissError} />
      </>
    </DashboardLayout>
    </PageTransition>
  )
}
