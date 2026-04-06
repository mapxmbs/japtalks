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
  /** Called after SSE reconnects so the consumer can refetch data missed during the gap. */
  onReconnected?: () => void
}

export function useSubmissionStream({
  formId,
  enabled = true,
  onNew,
  onUpdated,
  onDeleted,
  onReconnected,
}: UseSubmissionStreamOptions) {
  const eventSourceRef = useRef<EventSource | null>(null)
  const retryDelayRef = useRef(INITIAL_RETRY_DELAY)
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)
  const hadConnectionRef = useRef(false)

  const onNewRef = useRef(onNew)
  const onUpdatedRef = useRef(onUpdated)
  const onDeletedRef = useRef(onDeleted)
  const onReconnectedRef = useRef(onReconnected)
  onNewRef.current = onNew
  onUpdatedRef.current = onUpdated
  onDeletedRef.current = onDeleted
  onReconnectedRef.current = onReconnected

  const cleanup = useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }
  }, [])

  const connect = useCallback(async () => {
    if (!formId || !enabled || !mountedRef.current) return

    cleanup()

    try {
      const token = await ensureValidToken() || localStorage.getItem('japhub_token')
      if (!token || !mountedRef.current) return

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
        const wasReconnect = hadConnectionRef.current
        retryDelayRef.current = INITIAL_RETRY_DELAY
        hadConnectionRef.current = true
        if (wasReconnect) {
          onReconnectedRef.current?.()
        }
      })

      es.onerror = () => {
        es.close()
        if (eventSourceRef.current === es) {
          eventSourceRef.current = null
        }
        if (!mountedRef.current) return
        const delay = retryDelayRef.current
        retryDelayRef.current = Math.min(delay * 2, MAX_RETRY_DELAY)
        retryTimerRef.current = setTimeout(connect, delay)
      }
    } catch {
      if (!mountedRef.current) return
      const delay = retryDelayRef.current
      retryDelayRef.current = Math.min(delay * 2, MAX_RETRY_DELAY)
      retryTimerRef.current = setTimeout(connect, delay)
    }
  }, [formId, enabled, cleanup])

  useEffect(() => {
    mountedRef.current = true
    connect()
    return () => {
      mountedRef.current = false
      cleanup()
    }
  }, [connect, cleanup])
}
