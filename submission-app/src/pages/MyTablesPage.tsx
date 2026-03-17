/**
 * MyTablesPage — Lista todas as tabelas acessíveis ao usuário.
 * Separa em "Criadas por mim" e "Compartilhadas comigo".
 * Cada card linka para /table/:formId no dashboard-app.
 */

import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { AppLayout } from '../components/layout/AppLayout'
import { Loading } from '../components/layout/Loading'
import { redirectTo, APP_CONFIG, buildAuthenticatedUrl } from '@japhub/shared'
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
    <div className="group bg-white rounded-2xl border border-gray-200 px-5 py-4 hover:border-gray-300 hover:shadow-md transition-all duration-150">
      <div className="flex items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm">
          <Table2 className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-japhub-text truncate">
            {entry.title}
          </h3>
          {entry.description && (
            <p className="text-[12px] text-gray-400 truncate mt-0.5">{entry.description}</p>
          )}
          <div className="flex items-center gap-2 mt-1.5">
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${role.cls}`}>
              {role.icon}
              {role.label}
            </span>
            {entry.grantedAt && (
              <span className="text-[11px] text-gray-400">
                {new Date(entry.grantedAt).toLocaleDateString('pt-BR')}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <a
            href={getInboxUrl(entry.formId)}
            onClick={openWithAuth(getInboxUrl(entry.formId))}
            className="relative inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-gray-500 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 hover:text-japhub-gray-dark transition-colors"
            title="Inbox"
          >
            <Inbox className="w-3.5 h-3.5" />
            Inbox
            {(entry.pendingCount ?? 0) > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] flex items-center justify-center px-1 text-[10px] font-bold text-white bg-amber-500 rounded-full">
                {entry.pendingCount}
              </span>
            )}
          </a>
          <a
            href={getTableUrl(entry.formId)}
            onClick={openWithAuth(getTableUrl(entry.formId))}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium text-white bg-japhub-gray-dark rounded-lg hover:bg-black transition-colors"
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
    <AppLayout user={user} headerTitle="Minhas Tabelas" headerSubtitle={`${totalCount} tabela${totalCount !== 1 ? 's' : ''} disponíve${totalCount !== 1 ? 'is' : 'l'}`}>
      <div className="space-y-6">
        {/* Busca + Refresh */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar tabelas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-gray-300 transition-all placeholder:text-gray-400"
            />
          </div>
          <button
            onClick={fetchTables}
            disabled={loading}
            className="p-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-500 hover:text-japhub-text transition-colors disabled:opacity-50"
            title="Atualizar"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Loading */}
        {loading && !data && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <RefreshCw className="w-6 h-6 text-blue-500 animate-spin" />
            <p className="text-sm text-gray-400">Carregando tabelas...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
            <p className="text-sm text-red-600 mb-3">{error}</p>
            <button
              onClick={fetchTables}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Tentar novamente
            </button>
          </div>
        )}

        {/* Empty state */}
        {data && totalCount === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
              <Inbox className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500">Nenhuma tabela disponível</p>
            <p className="text-[12px] text-gray-400">Quando alguém compartilhar uma tabela com você, ela aparecerá aqui.</p>
          </div>
        )}

        {/* Filtered empty */}
        {data && totalCount > 0 && filteredCount === 0 && search.trim() && (
          <div className="flex flex-col items-center justify-center py-12 gap-2">
            <Search className="w-6 h-6 text-gray-400" />
            <p className="text-sm text-gray-500">Nenhuma tabela corresponde a "{search}"</p>
          </div>
        )}

        {/* Owned tables */}
        {filteredOwned.length > 0 && (
          <section>
            <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-1">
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
            <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3 px-1">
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
