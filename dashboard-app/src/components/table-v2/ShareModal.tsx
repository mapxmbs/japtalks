/**
 * Modal de compartilhamento da tabela V2.
 * Abas: Links (criar/copiar/revogar) e Acesso (conceder por email).
 * Design polido com animações e feedback visual.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  X,
  Link2,
  Users,
  Plus,
  Copy,
  Trash2,
  Check,
  Loader2,
  AlertCircle,
  Shield,
  Eye,
  Edit2,
  Crown,
  ExternalLink,
  UserPlus,
} from 'lucide-react'
import { tableV2Api, type TableShareLinkDTO, type TableAccessDTO } from '../../services/tableV2Api'

interface ShareModalProps {
  formId: string
  isOpen: boolean
  onClose: () => void
}

const ROLE_LABELS: Record<string, { label: string; icon: React.ReactNode; color: string; bg: string }> = {
  viewer: { label: 'Leitura', icon: <Eye className="w-3 h-3" />, color: 'text-japhub-gray-medium', bg: 'bg-japhub-gray-light' },
  editor: { label: 'Edição', icon: <Edit2 className="w-3 h-3" />, color: 'text-japhub-text', bg: 'bg-blue-50' },
  admin: { label: 'Admin', icon: <Crown className="w-3 h-3" />, color: 'text-amber-700', bg: 'bg-amber-50' },
}

export const ShareModal: React.FC<ShareModalProps> = ({ formId, isOpen, onClose }) => {
  const [tab, setTab] = useState<'links' | 'access'>('links')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Links state
  const [links, setLinks] = useState<TableShareLinkDTO[]>([])
  const [newLinkRole, setNewLinkRole] = useState<string>('viewer')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [creatingLink, setCreatingLink] = useState(false)
  // Tokens ficam apenas em memória (sessão atual) — o DB só armazena o hash.
  // Após fechar o modal ou recarregar a página os tokens são perdidos por design (segurança).
  const [sessionTokens, setSessionTokens] = useState<Map<string, string>>(new Map())

  // Access state
  const [accessList, setAccessList] = useState<TableAccessDTO[]>([])
  const [newEmail, setNewEmail] = useState('')
  const [newRole, setNewRole] = useState<string>('viewer')
  const [granting, setGranting] = useState(false)

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 2500)
  }

  const loadLinks = useCallback(async () => {
    try {
      const data = await tableV2Api.listShareLinks(formId)
      setLinks(data)
    } catch (err: any) {
      setError(err.message)
    }
  }, [formId])

  const loadAccess = useCallback(async () => {
    try {
      const data = await tableV2Api.listAccess(formId)
      setAccessList(data)
    } catch (err: any) {
      setError(err.message)
    }
  }, [formId])

  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    setError(null)
    setSuccessMsg(null)
    Promise.all([loadLinks(), loadAccess()]).finally(() => setLoading(false))
  }, [isOpen, loadLinks, loadAccess])

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

  const handleCreateLink = async () => {
    setError(null)
    setCreatingLink(true)
    try {
      const link = await tableV2Api.createShareLink(formId, newLinkRole)
      // Guardar token em estado local (apenas desta sessão — DB só armazena hash)
      if (link.token) {
        setSessionTokens((prev) => new Map(prev).set(link.id, link.token!))
      }
      const shareUrl = `${window.location.origin}/t/${link.token}`
      await navigator.clipboard.writeText(shareUrl)
      setCopiedId(link.id)
      showSuccess('Link criado e copiado para a área de transferência!')
      setTimeout(() => setCopiedId(null), 3000)
      await loadLinks()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setCreatingLink(false)
    }
  }

  const handleRevokeLink = async (linkId: string) => {
    try {
      await tableV2Api.revokeShareLink(formId, linkId)
      showSuccess('Link revogado com sucesso')
      await loadLinks()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleGrantAccess = async () => {
    if (!newEmail.trim()) return
    setError(null)
    setGranting(true)
    try {
      await tableV2Api.grantAccess(formId, newEmail.trim(), newRole)
      setNewEmail('')
      showSuccess('Acesso concedido com sucesso!')
      await loadAccess()
    } catch (err: any) {
      setError(err.message)
    } finally {
      setGranting(false)
    }
  }

  const handleUpdateRole = async (userId: string, role: string) => {
    try {
      await tableV2Api.updateAccess(formId, userId, role)
      await loadAccess()
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleRemoveAccess = async (userId: string) => {
    try {
      await tableV2Api.removeAccess(formId, userId)
      showSuccess('Acesso removido')
      await loadAccess()
    } catch (err: any) {
      setError(err.message)
    }
  }

  if (!isOpen) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        style={{ animation: 'fadeIn 150ms ease-out' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        ref={panelRef}
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[85vh] flex flex-col overflow-hidden"
        style={{ animation: 'modalIn 200ms ease-out' }}
      >
        <style>{`
          @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
          @keyframes modalIn { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: scale(1) translateY(0); } }
        `}</style>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-japhub-gray-dark flex items-center justify-center shadow-sm">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-japhub-text">Compartilhar tabela</h2>
              <p className="text-sm text-gray-400">Gerencie links e permissões de acesso</p>
            </div>
          </div>
          <button
            className="p-2 rounded-lg hover:bg-japhub-gray-light text-gray-400 hover:text-japhub-gray-medium transition-colors"
            onClick={onClose}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex px-6 pt-2 gap-1 border-b border-gray-100">
          {([
            { key: 'links' as const, icon: <Link2 className="w-3.5 h-3.5" />, label: 'Links', count: links.filter(l => !l.revokedAt).length },
            { key: 'access' as const, icon: <Users className="w-3.5 h-3.5" />, label: 'Acesso', count: accessList.length },
          ]).map((t) => (
            <button
              key={t.key}
              className={`flex items-center gap-2 px-4 pb-3 pt-2 text-sm font-medium border-b-2 transition-all duration-150 rounded-t-lg ${
                tab === t.key
                  ? 'border-blue-600 text-japhub-text bg-blue-50/50'
                  : 'border-transparent text-japhub-gray-medium hover:text-japhub-text hover:bg-japhub-gray-light'
              }`}
              onClick={() => setTab(t.key)}
            >
              {t.icon}
              {t.label}
              {t.count > 0 && (
                <span className={`text-sm font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 ${
                  tab === t.key ? 'bg-japhub-gray-dark text-white' : 'bg-gray-200 text-japhub-gray-medium'
                }`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Messages */}
        {error && (
          <div className="mx-6 mt-3 flex items-center gap-2.5 px-4 py-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100" style={{ animation: 'fadeIn 150ms ease-out' }}>
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1">{error}</span>
            <button className="p-0.5 hover:bg-red-100 rounded" onClick={() => setError(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-3 flex items-center gap-2.5 px-4 py-3 bg-emerald-50 text-emerald-700 text-sm rounded-xl border border-emerald-100" style={{ animation: 'fadeIn 150ms ease-out' }}>
            <Check className="w-4 h-4 flex-shrink-0" />
            {successMsg}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-7 h-7 text-blue-500 animate-spin" />
              <span className="text-sm text-gray-400">Carregando...</span>
            </div>
          ) : tab === 'links' ? (
            <div className="space-y-5">
              {/* Create */}
              <div className="bg-japhub-gray-light rounded-xl p-4 border border-gray-100">
                <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-3">Novo link de compartilhamento</p>
                <div className="flex gap-2">
                  <select
                    className="flex-1 px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 bg-white transition-all"
                    value={newLinkRole}
                    onChange={(e) => setNewLinkRole(e.target.value)}
                  >
                    <option value="viewer">Somente leitura</option>
                    <option value="editor">Pode editar</option>
                  </select>
                  <button
                    className="flex items-center gap-2 px-5 py-2.5 text-sm bg-japhub-gray-dark text-white rounded-lg hover:bg-black active:bg-blue-800 font-medium transition-all shadow-sm shadow-blue-200 disabled:opacity-50 whitespace-nowrap"
                    onClick={handleCreateLink}
                    disabled={creatingLink}
                  >
                    {creatingLink ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    Criar link
                  </button>
                </div>
              </div>

              {/* List */}
              {links.length === 0 ? (
                <div className="flex flex-col items-center py-8 gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-japhub-gray-light flex items-center justify-center mb-1">
                    <Link2 className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm text-japhub-gray-medium font-medium">Nenhum link criado</p>
                  <p className="text-sm text-gray-400">Crie um link acima para compartilhar esta tabela</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {links.map((link) => {
                    const isActive = !link.revokedAt && (!link.expiresAt || new Date(link.expiresAt) > new Date())
                    const roleInfo = ROLE_LABELS[link.role] || ROLE_LABELS.viewer
                    const sessionToken = sessionTokens.get(link.id)

                    const copyOrExpired =
                      copiedId === link.id ? (
                        <span className="text-sm text-emerald-600 flex items-center gap-1 font-medium px-2 py-1 bg-emerald-50 rounded-lg">
                          <Check className="w-3 h-3" />
                          Copiado!
                        </span>
                      ) : isActive && sessionToken ? (
                        <button
                          type="button"
                          className="p-2 rounded-lg hover:bg-japhub-gray-light text-gray-400 hover:text-japhub-gray-medium transition-colors"
                          title="Copiar link"
                          onClick={async () => {
                            const url = `${window.location.origin}/t/${sessionToken}`
                            await navigator.clipboard.writeText(url).catch(() => {})
                            setCopiedId(link.id)
                            setTimeout(() => setCopiedId(null), 2000)
                          }}
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      ) : isActive && !sessionToken ? (
                        <span
                          className="text-sm text-gray-400 italic px-2 py-1"
                          title="Token disponível apenas no momento da criação. Crie um novo link para compartilhar."
                        >
                          Token expirado da sessão
                        </span>
                      ) : null

                    return (
                      <div
                        key={link.id}
                        className={`flex items-center gap-3 px-4 py-3 border rounded-xl transition-all duration-150 ${
                          isActive
                            ? 'border-gray-200 bg-white hover:border-gray-200 hover:shadow-sm'
                            : 'border-gray-100 bg-japhub-gray-light/70 opacity-60'
                        }`}
                      >
                        <div className={`w-8 h-8 rounded-lg ${roleInfo.bg} flex items-center justify-center flex-shrink-0`}>
                          <Link2 className={`w-4 h-4 ${roleInfo.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-semibold px-2 py-0.5 rounded-full ${roleInfo.bg} ${roleInfo.color}`}>
                              {roleInfo.label}
                            </span>
                            {!isActive && (
                              <span className="text-sm font-medium text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                                {link.revokedAt ? 'Revogado' : 'Expirado'}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-400 mt-1">
                            Por {link.createdByName} · {new Date(link.createdAt).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {copyOrExpired}
                          {isActive && (
                            <button
                              type="button"
                              className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                              title="Revogar link"
                              onClick={() => handleRevokeLink(link.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Grant */}
              <div className="bg-japhub-gray-light rounded-xl p-4 border border-gray-100">
                <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-3">Conceder acesso</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    className="flex-1 min-w-0 px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 bg-white transition-all placeholder:text-gray-400"
                    placeholder="email@japura.com.br"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleGrantAccess() }}
                  />
                  <div className="flex gap-2">
                    <select
                      className="flex-1 sm:flex-none px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 bg-white transition-all"
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      className="flex items-center gap-2 px-4 py-2.5 text-sm bg-japhub-gray-dark text-white rounded-lg hover:bg-black active:bg-blue-800 font-medium transition-all shadow-sm shadow-blue-200 disabled:opacity-50 flex-shrink-0"
                      onClick={handleGrantAccess}
                      disabled={granting || !newEmail.trim()}
                    >
                      {granting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* List */}
              {accessList.length === 0 ? (
                <div className="flex flex-col items-center py-8 gap-2">
                  <div className="w-12 h-12 rounded-2xl bg-japhub-gray-light flex items-center justify-center mb-1">
                    <Users className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm text-japhub-gray-medium font-medium">Nenhum acesso concedido</p>
                  <p className="text-sm text-gray-400">Adicione pessoas acima para compartilhar o acesso</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {accessList.map((entry) => {
                    const roleInfo = ROLE_LABELS[entry.role] || ROLE_LABELS.viewer
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center gap-3 px-4 py-3 border border-gray-200 rounded-xl hover:border-gray-200 hover:shadow-sm transition-all duration-150"
                      >
                        {/* Avatar */}
                        {entry.userPicture ? (
                          <img src={entry.userPicture} className="w-9 h-9 rounded-full ring-2 ring-gray-100 flex-shrink-0" alt="" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-japhub-gray-light flex items-center justify-center text-sm font-semibold text-japhub-gray-medium ring-2 ring-gray-100 flex-shrink-0">
                            {entry.userName?.charAt(0).toUpperCase() || '?'}
                          </div>
                        )}

                        {/* User info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-japhub-text truncate">{entry.userName}</p>
                          <p className="text-sm text-gray-400 truncate">{entry.userEmail}</p>
                        </div>

                        {/* Role select */}
                        <select
                          className={`text-sm font-medium px-2.5 py-1.5 border rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 transition-all cursor-pointer ${roleInfo.bg} ${roleInfo.color} border-transparent`}
                          value={entry.role}
                          onChange={(e) => handleUpdateRole(entry.userId, e.target.value)}
                        >
                          <option value="viewer">Viewer</option>
                          <option value="editor">Editor</option>
                          <option value="admin">Admin</option>
                        </select>

                        {/* Remove */}
                        <button
                          className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          title="Remover acesso"
                          onClick={() => handleRemoveAccess(entry.userId)}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="px-6 py-3 border-t border-gray-100 bg-japhub-gray-light/50">
          <p className="text-sm text-gray-400 flex items-center gap-1.5">
            <Shield className="w-3 h-3" />
            Apenas usuários autenticados com @japura.com.br podem acessar
          </p>
        </div>
      </div>
    </div>,
    document.body
  )
}
