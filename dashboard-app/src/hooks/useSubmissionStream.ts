/**
 * Hook para receber mudanças em submissões em tempo real via SSE.
 * Conecta ao endpoint GET /api/v2/forms/:formId/stream e dispara callbacks
 * quando submissões são criadas, atualizadas ou excluídas.
 */

import { useEffect, useRef, useCallback } from 'react'
import { apiUrl, ensureValidToken } from '@japhub/shared'

const MAX_RETRY_DELAY = 60_000
const INITIAL_RETRY_DELAY = 5_000

export interface SubmissionEvent {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  id: string
  status?: string
  source?: string
  submittedBy?: string
  submissionData?: Record<string, any>
  createdAt?: string
  updatedAt?: string
  isApproved?: boolean
  approvedBy?: string
  approvedAt?: string
  rejectedBy?: string
  rejectedAt?: string
}

interface UseSubmissionStreamOptions {
  formId: string | undefined
  enabled?: boolean
  onNew?: (event: SubmissionEvent) => void
  onUpdated?: (event: SubmissionEvent) => void
  onDeleted?: (event: SubmissionEvent) => void
}

export function useSubmissionStream({
  formId,
  enabled = true,
  onNew,
  onUpdated,
  onDeleted,
}: UseSubmissionStreamOptions) {
  const eventSourceRef = useRef<EventSource | null>(null)
  const retryDelayRef = useRef(INITIAL_RETRY_DELAY)

  const onNewRef = useRef(onNew)
  const onUpdatedRef = useRef(onUpdated)
  const onDeletedRef = useRef(onDeleted)
  onNewRef.current = onNew
  onUpdatedRef.current = onUpdated
  onDeletedRef.current = onDeleted

  const connect = useCallback(async () => {
    if (!formId || !enabled) return

    const token = await ensureValidToken() || localStorage.getItem('japhub_token')
    if (!token) return

    const baseUrl = apiUrl.build('/v2')
    const url = `${baseUrl}/forms/${formId}/stream?token=${encodeURIComponent(token)}`

    const es = new EventSource(url)
    eventSourceRef.current = es

    es.addEventListener('submission:new', (e) => {
      try {
        const data: SubmissionEvent = JSON.parse(e.data)
        onNewRef.current?.(data)
      } catch { /* ignore parse errors */ }
    })

    es.addEventListener('submission:updated', (e) => {
      try {
        const data: SubmissionEvent = JSON.parse(e.data)
        onUpdatedRef.current?.(data)
      } catch { /* ignore */ }
    })

    es.addEventListener('submission:deleted', (e) => {
      try {
        const data: SubmissionEvent = JSON.parse(e.data)
        onDeletedRef.current?.(data)
      } catch { /* ignore */ }
    })

    es.addEventListener('connected', () => {
      retryDelayRef.current = INITIAL_RETRY_DELAY
    })

    es.onerror = () => {
      es.close()
      eventSourceRef.current = null
      const delay = retryDelayRef.current
      retryDelayRef.current = Math.min(delay * 2, MAX_RETRY_DELAY)
      setTimeout(connect, delay)
    }
  }, [formId, enabled])

  useEffect(() => {
    connect()
    return () => {
      eventSourceRef.current?.close()
      eventSourceRef.current = null
    }
  }, [connect])
}
