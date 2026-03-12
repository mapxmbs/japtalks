import React, { useState } from 'react'
import { Modal } from './Modal'
import { apiUrl } from '@japhub/shared'
import axios from 'axios'
import toast from 'react-hot-toast'

interface SuporteModalProps {
  isOpen: boolean
  onClose: () => void
  userName?: string
  userEmail?: string
}

const ONDE_OPCOES = [
  'Admin do Sistema',
  'JAPForm (formulários)',
  'JAPFinance',
  'Login / acesso',
  'Outro',
]

const TIPO_OPCOES = [
  'Plataforma com bug / não funciona',
  'Não sei como usar',
  'Dúvida de processo',
  'Outros motivos',
]

const URGENCIA_OPCOES = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'media', label: 'Média' },
  { value: 'alta', label: 'Alta' },
]

export const SuporteModal: React.FC<SuporteModalProps> = ({
  isOpen,
  onClose,
  userName = '',
  userEmail = '',
}) => {
  const [where, setWhere] = useState('')
  const [type, setType] = useState('')
  const [urgency, setUrgency] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!where.trim() || !type.trim() || !urgency) {
      toast.error('Preencha onde precisa de suporte, tipo e urgência.')
      return
    }
    setSending(true)
    try {
      const url = apiUrl.build('/home/suporte')
      await axios.post(url, {
        where: where.trim(),
        type: type.trim(),
        urgency,
        message: message.trim(),
        userName,
        userEmail,
      })
      toast.success('Solicitação enviada. Em breve entraremos em contato.')
      setWhere('')
      setType('')
      setUrgency('')
      setMessage('')
      onClose()
    } catch {
      toast.error('Não foi possível enviar. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Suporte" size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="suporte-where" className="block text-sm font-medium text-japhub-gray-dark mb-1">
            Onde você precisa de suporte? *
          </label>
          <select
            id="suporte-where"
            required
            value={where}
            onChange={(e) => setWhere(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          >
            <option value="">Selecione</option>
            {ONDE_OPCOES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="suporte-type" className="block text-sm font-medium text-japhub-gray-dark mb-1">
            Tipo *
          </label>
          <select
            id="suporte-type"
            required
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          >
            <option value="">Selecione</option>
            {TIPO_OPCOES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="suporte-urgency" className="block text-sm font-medium text-japhub-gray-dark mb-1">
            Nível de urgência *
          </label>
          <select
            id="suporte-urgency"
            required
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          >
            <option value="">Selecione</option>
            {URGENCIA_OPCOES.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="suporte-message" className="block text-sm font-medium text-japhub-gray-dark mb-1">
            Mensagem (opcional)
          </label>
          <textarea
            id="suporte-message"
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark placeholder-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            placeholder="Descreva o problema ou dúvida"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <p className="text-xs text-japhub-gray-medium">
          Sua solicitação será enviada para dpi@japura.com.br.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-sm font-medium text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={sending}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-japhub-gray-dark text-white hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? 'Enviando…' : 'Enviar solicitação'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
