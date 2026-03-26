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
  TrendingUp,
  FileText,
  ChevronRight,
  ArrowLeft,
  Building2,
  Clock,
  CheckCircle,
  XCircle,
  MapPin,
} from 'lucide-react'

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr)
  const today = new Date()
  return (
    d.getUTCDate() === today.getUTCDate() &&
    d.getUTCMonth() === today.getUTCMonth() &&
    d.getUTCFullYear() === today.getUTCFullYear()
  )
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

type View = 'estados' | 'sectors' | 'list'
const SEM_SETOR_ID = '__sem_setor__'

function getFormStateIds(f: { formSchema?: { settings?: { stateIds?: string[] } } }): string[] {
  const ids = f.formSchema?.settings?.stateIds
  return Array.isArray(ids) && ids.length > 0 ? ids : []
}

export const StatsTodayPage: React.FC = () => {
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()
  const { hasPermission } = usePermissions()
  const { error: errorToast, showError, dismissError } = useErrorToast()
  const [submissions, setSubmissions] = useState<FormSubmission[]>([])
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
    if (!hasPermission('view_responses')) {
      navigate('/')
      return
    }
    loadData()
  }, [isAuthenticated, hasPermission, navigate])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const [allSubmissions, formsData, sectorsData] = await Promise.all([
        dashboardApi.getAllSubmissions(),
        dashboardApi.getForms(true),
        sectorService.getSectors(true),
      ])
      const todayList = allSubmissions.filter((s) => isToday(s.createdAt))
      setSubmissions(todayList)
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

  const dashboard = useMemo(() => {
    let total = submissions.length
    let pending = submissions.filter((s) => s.status === 'pending').length
    let approved = submissions.filter((s) => s.status === 'approved').length
    let rejected = submissions.filter((s) => s.status === 'rejected').length
    return { total, pending, approved, rejected }
  }, [submissions])

  const byEstado = useMemo(() => {
    const map = new Map<string, { estadoName: string; submissions: FormSubmission[] }>()
    for (const e of ESTADOS_BR) {
      map.set(e.id, { estadoName: e.name, submissions: [] })
    }
    map.set(SEM_ESTADO_ID, { estadoName: 'Sem estado', submissions: [] })
    for (const sub of submissions) {
      const stateIds = formById.get(sub.formId)?.stateIds ?? [SEM_ESTADO_ID]
      for (const estadoId of stateIds) {
        if (!map.has(estadoId)) map.set(estadoId, { estadoName: estadoId, submissions: [] })
        map.get(estadoId)!.submissions.push(sub)
      }
    }
    return map
  }, [submissions, formById])

  const estadoList = useMemo(() => {
    const list: { id: string; name: string; count: number }[] = []
    byEstado.forEach((entry, id) => {
      if (entry.submissions.length === 0) return
      const name = id === SEM_ESTADO_ID ? entry.estadoName : (ESTADOS_BR.find((e) => e.id === id)?.name ?? entry.estadoName)
      list.push({ id, name, count: entry.submissions.length })
    })
    return list.sort((a, b) => b.count - a.count)
  }, [byEstado])

  const submissionsInSelectedEstado = useMemo(() => {
    if (!selectedEstadoId) return []
    return byEstado.get(selectedEstadoId)?.submissions ?? []
  }, [byEstado, selectedEstadoId])

  const bySectorInEstado = useMemo(() => {
    const map = new Map<string, { sector: Sector | null; submissions: FormSubmission[] }>()
    for (const s of sectors) {
      map.set(s.id, { sector: s, submissions: [] })
    }
    map.set(SEM_SETOR_ID, { sector: null, submissions: [] })
    for (const sub of submissionsInSelectedEstado) {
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
  }, [submissionsInSelectedEstado, sectors, formById])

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
          title="Respostas Hoje"
          description={view === 'estados'
            ? 'Clique em um estado para ver os setores e depois as submissões de hoje.'
            : view === 'sectors'
              ? `Respostas hoje no estado: ${selectedEstadoName}. Clique em um setor para ver a lista.`
              : `Submissões de hoje em ${selectedEstadoName} › ${selectedSectorName}. Clique para abrir a tabela.`}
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-100 animate-pulse" />
            ))}
          </div>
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
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Respostas hoje neste setor
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {selectedEntry.submissions.length}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Últimas submissões</h2>
          {selectedEntry.submissions.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhuma resposta recebida hoje neste setor.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {[...selectedEntry.submissions]
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                )
                .map((s) => (
                  <li key={s.id}>
                    <Link
                      to={`/forms/${s.formId}/table`}
                      className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md hover:border-japhub-gray-dark/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                    >
                      <div className="w-10 h-10 rounded-lg bg-japhub-gray-light flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-japhub-text" strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-japhub-text truncate">
                          {s.form?.title ?? `Formulário ${s.formId}`}
                        </p>
                        <p className={DesignTokens.typography.bodySmall}>
                          {s.submitter?.name ?? s.submittedBy} · {formatTime(s.createdAt)}
                        </p>
                      </div>
                      <span className={clsx(DesignTokens.typography.sectionSubtitle, 'flex-shrink-0')}>
                        {s.status === 'pending'
                          ? 'Pendente'
                          : s.status === 'approved'
                            ? 'Aprovado'
                            : s.status === 'rejected'
                              ? 'Rejeitado'
                              : s.status}
                      </span>
                      <ChevronRight className="w-5 h-5 text-japhub-gray-medium flex-shrink-0 group-hover:text-japhub-text transition-colors" />
                    </Link>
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
          </div>
          <div className="mb-6 rounded-xl border border-zinc-200 bg-white p-4">
            <p className={DesignTokens.typography.sectionSubtitle}>
              Respostas hoje no estado: {selectedEstadoName}
            </p>
            <p className={clsx(DesignTokens.typography.value, 'tabular-nums mt-0.5')}>
              {submissionsInSelectedEstado.length}
            </p>
          </div>
          <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por setor</h2>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
            Clique em um setor para ver a lista de submissões de hoje.
          </p>
          {sectorListInEstado.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
              <p className={DesignTokens.typography.bodySmall}>Nenhuma resposta hoje neste estado.</p>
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
                      {item.count} resposta{item.count !== 1 ? 's' : ''} hoje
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
          {/* Dashboard: métricas de respostas hoje */}
          <section className="mb-8" aria-label="Respostas hoje">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-4')}>Resumo de hoje</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-5 h-5 text-white" strokeWidth={2} />
                  </div>
                  <div>
                    <p className={DesignTokens.typography.sectionSubtitle}>
                      Total hoje
                    </p>
                    <p className={clsx(DesignTokens.typography.valueSmall, 'tabular-nums')}>
                      {dashboard.total}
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
                      {dashboard.pending}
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
                      {dashboard.approved}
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
                      {dashboard.rejected}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Por estado: mesma organização da tela Total de formulários */}
          <section aria-label="Por estado">
            <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-3')}>Por estado</h2>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>
              Clique em um estado para ver os setores e depois as submissões de hoje.
            </p>
            {estadoList.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className={DesignTokens.typography.bodySmall}>Nenhuma resposta recebida hoje.</p>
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
                        {item.count} resposta{item.count !== 1 ? 's' : ''} hoje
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
