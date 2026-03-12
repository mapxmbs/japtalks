import React, { useState } from 'react'
import { Modal } from './Modal'
import { TireIcon } from './TireIcon'
import { apiUrl } from '@japhub/shared'
import axios from 'axios'
import toast from 'react-hot-toast'

interface FeedbackModalProps {
  isOpen: boolean
  onClose: () => void
  userName?: string
  userEmail?: string
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  userName = '',
  userEmail = '',
}) => {
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [sending, setSending] = useState(false)

  const displayRating = hoverRating || rating

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (rating < 1) {
      toast.error('Selecione quantos pneus você dá para a plataforma.')
      return
    }
    setSending(true)
    try {
      const url = apiUrl.build('/home/feedback')
      await axios.post(url, {
        message: message.trim(),
        rating,
        anonymous,
        userName: anonymous ? undefined : userName,
        userEmail: anonymous ? undefined : userEmail,
      })
      toast.success('Feedback enviado! Obrigado.')
      setRating(0)
      setMessage('')
      setAnonymous(false)
      onClose()
    } catch {
      toast.error('Não foi possível enviar. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Feedback" size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        <p className="text-sm text-japhub-gray-medium">
          Tem um feedback? Adoraríamos ouvir você. Conte o que achou e se tem sugestões de melhoria.
        </p>

        <div>
          <p className="text-sm font-medium text-japhub-gray-dark mb-2">
            Quantos pneus você dá para nossa plataforma?
          </p>
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30"
                onMouseEnter={() => setHoverRating(n)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(n)}
                aria-label={`${n} pneu${n > 1 ? 's' : ''}`}
              >
                <TireIcon
                  filled={n <= displayRating}
                  size={32}
                  className={n <= displayRating ? 'text-japhub-gray-dark' : 'text-gray-300'}
                />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="feedback-message" className="block text-sm font-medium text-japhub-gray-dark mb-1">
            Sua mensagem (opcional)
          </label>
          <textarea
            id="feedback-message"
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark placeholder-japhub-gray-medium focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
            placeholder="O que você achou? Sugestões de melhoria?"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={5000}
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-japhub-gray-dark focus:ring-japhub-gray-dark/20"
          />
          <span className="text-sm text-japhub-gray-dark">Enviar de forma anônima</span>
        </label>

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
            disabled={sending || rating < 1}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-japhub-gray-dark text-white hover:bg-black transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sending ? 'Enviando…' : 'Enviar feedback'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
