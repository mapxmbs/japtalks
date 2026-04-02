/**
 * MyTablesPage — Lista todas as tabelas acessíveis ao usuário.
 * Separa em "Criadas por mim" e "Compartilhadas comigo".
 * Cada card linka para /table/:formId no dashboard-app.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { Loading } from '../components/layout/Loading'
import clsx from 'clsx'
import { DesignTokens, redirectTo, APP_CONFIG, buildAuthenticatedUrl } from '@japhub/shared'
import {
  Table2,
  Eye,
  Edit2,
  Crown,
  ExternalLink,
  RefreshCw,
  Inbox,
  Search,
} from 'lucide-react'

interface TableEntry {
  formId: string
  title: string
  description: string | null
  role: string
  grantedAt: string
  requiresApproval?: boolean
  isApprover?: boolean
  pendingCount?: number
}

interface MyTablesData {
  shared: TableEntry[]
  owned: TableEntry[]
}

const ROLE_CONFIG: Record<string, { label: string; icon: React.ReactNode; cls: string }> = {
  admin: { label: 'Admin', icon: <Crown className="w-3 h-3" />, cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  editor: { label: 'Edição', icon: <Edit2 className="w-3 h-3" />, cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  viewer: { label: 'Leitura', icon: <Eye className="w-3 h-3" />, cls: 'bg-gray-100 text-gray-600 border-gray-200' },
}

function getTableUrl(formId: string): string {
  const base = APP_CONFIG.DASHBOARD_URL || 'http://localhost:5173'
  return `${base.replace(/\/$/, '')}/table/${formId}`
}

function getInboxUrl(formId: string): string {
  const base = APP_CONFIG.DASHBOARD_URL || 'http://localhost:5173'
  return `${base.replace(/\/$/, '')}/inbox/${formId}`
}

const TableCard: React.FC<{ entry: TableEntry }> = ({ entry }) => {
  const role = ROLE_CONFIG[entry.role] || ROLE_CONFIG.viewer

  const openWithAuth = (url: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    window.open(buildAuthenticatedUrl(url), '_blank', 'noopener,noreferrer')
  }

  return (
    <div className={clsx(DesignTokens.card.base, 'group px-5 py-4 hover:shadow-lg')}>
      <div className="flex items-center gap-4">
        <div className={clsx(DesignTokens.projectOverview.statIconWrap, 'w-11 h-11 bg-zinc-900')}>
          <Table2 className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className={clsx(DesignTokens.typography.pageSubtitle, 'truncate')}>
            {entry.title}
          </h3>
          {entry.description && (
            <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5 truncate')}>
              {entry.description}
            </p>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            <span
              className={clsx(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
                role.cls,
              )}
            >
              {role.icon}
              {role.label}
            </span>
            {entry.grantedAt && (
              <span className={clsx(DesignTokens.typography.bodySmall)}>
                {new Date(entry.grantedAt).toLocaleDateString('pt-BR')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <a
            href={getInboxUrl(entry.formId)}
            onClick={openWithAuth(getInboxUrl(entry.formId))}
            className={clsx(DesignTokens.button.secondary, 'relative text-sm')}
            title="Inbox"
          >
            <Inbox className="w-3.5 h-3.5" />
            Inbox
            {(entry.pendingCount ?? 0) > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 text-xs font-bold text-white">
                {entry.pendingCount}
              </span>
            )}
          </a>
          <a
            href={getTableUrl(entry.formId)}
            onClick={openWithAuth(getTableUrl(entry.formId))}
            className={clsx(DesignTokens.button.primary, 'text-sm')}
            title="Abrir tabela"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Tabela
          </a>
        </div>
      </div>
    </div>
  )
}

export const MyTablesPage: React.FC = () => {
  const { user, isLoading: authLoading } = useAuth()
  const [data, setData] = useState<MyTablesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const fetchTables = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const token = localStorage.getItem('japhub_token')
      const apiBase = APP_CONFIG.API_BASE_URL.replace(/\/$/, '')
      const res = await fetch(`${apiBase}/v2/my-tables`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json?.message || `Erro ${res.status}`)
      setData(json.data)
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar tabelas')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      redirectTo.login()
      return
    }
    fetchTables()
  }, [authLoading, user, fetchTables])

  if (authLoading || (!user && !error)) {
    return <Loading />
  }

  const filterEntries = (entries: TableEntry[]) => {
    if (!search.trim()) return entries
    const q = search.toLowerCase()
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        (e.description && e.description.toLowerCase().includes(q))
    )
  }

  const filteredOwned = data ? filterEntries(data.owned) : []
  const filteredShared = data ? filterEntries(data.shared) : []
  const totalCount = (data?.owned.length || 0) + (data?.shared.length || 0)
  const filteredCount = filteredOwned.length + filteredShared.length

  return (
    <AppLayout
      headerTitle="Minhas Tabelas"
      headerSubtitle={`${totalCount} tabela${totalCount !== 1 ? 's' : ''} disponíve${totalCount !== 1 ? 'is' : 'l'}`}
    >
      <div className={DesignTokens.spacing.section}>
        {/* Busca + Refresh */}
        <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
          <div className={clsx(DesignTokens.projectTab.toolbarWrap, 'pb-0')}>
            <div className={clsx(DesignTokens.projectTab.searchWrap, 'flex-1 !w-auto max-w-md')}>
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Buscar tabelas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={DesignTokens.projectTab.toolbarSearchInput}
              />
            </div>
            <div className={DesignTokens.projectTab.trailCluster}>
              <button
                onClick={fetchTables}
                disabled={loading}
                className={clsx(DesignTokens.projectTab.iconBtn, 'disabled:opacity-50')}
                title="Atualizar"
              >
                <RefreshCw className={clsx('w-4 h-4', loading && 'animate-spin')} />
              </button>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && !data && (
          <div className={clsx(DesignTokens.card.base, 'flex flex-col items-center justify-center py-16 gap-3')}>
            <div className="w-5 h-5 border-2 border-zinc-300 rounded-full animate-spin border-t-zinc-900" />
            <p className={DesignTokens.typography.bodySmall}>Carregando tabelas...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className={clsx(DesignTokens.card.base, 'border-0 bg-red-50 p-6 text-center')}>
            <p className={clsx(DesignTokens.typography.bodySmall, 'mb-3 !text-red-600')}>{error}</p>
            <button
              type="button"
              onClick={fetchTables}
              className={DesignTokens.button.danger}
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </button>
          </div>
        )}

        {/* Empty state */}
        {data && totalCount === 0 && (
          <div className={clsx(DesignTokens.card.base, 'flex flex-col items-center justify-center py-16 gap-3')}>
            <div className={clsx(DesignTokens.projectOverview.emptyScope, 'w-16 h-16 flex items-center justify-center')}>
              <Inbox className="w-8 h-8 text-zinc-400" />
            </div>
            <p className={clsx(DesignTokens.typography.body, 'font-medium')}>Nenhuma tabela disponível</p>
            <p className={clsx(DesignTokens.typography.bodySmall, 'max-w-sm text-center')}>
              Quando alguém compartilhar uma tabela com você, ela aparecerá aqui.
            </p>
          </div>
        )}

        {/* Filtered empty */}
        {data && totalCount > 0 && filteredCount === 0 && search.trim() && (
          <div className={clsx(DesignTokens.card.base, 'flex flex-col items-center justify-center py-12 gap-2')}>
            <Search className="w-6 h-6 text-zinc-400" />
            <p className={DesignTokens.typography.bodySmall}>
              Nenhuma tabela corresponde a &quot;{search}&quot;
            </p>
          </div>
        )}

        {/* Owned tables */}
        {filteredOwned.length > 0 && (
          <section>
            <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-3 px-1')}>
              Criadas por mim
            </h2>
            <div className="space-y-2">
              {filteredOwned.map((entry) => (
                <TableCard key={entry.formId} entry={entry} />
              ))}
            </div>
          </section>
        )}

        {/* Shared tables */}
        {filteredShared.length > 0 && (
          <section>
            <h2 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-3 px-1')}>
              Compartilhadas comigo
            </h2>
            <div className="space-y-2">
              {filteredShared.map((entry) => (
                <TableCard key={entry.formId} entry={entry} />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  )
}
