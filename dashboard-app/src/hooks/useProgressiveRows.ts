/**
 * useProgressiveRows — carrega linhas da tabela V2 em lotes progressivos.
 *
 * 1ª carga: `initialBatchSize` linhas (resposta rápida).
 * Em background: carrega lotes de `batchSize` até completar.
 * Expõe estado para indicador de progresso e flag de dados completos.
 *
 * `setRows` wraps the raw setter so that external mutations (SSE) are also
 * tracked in the internal rowMap, preventing batch loads from overwriting them.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type { TableRow } from '@japhub/shared'
import { tableV2Api } from '../services/tableV2Api'

interface UseProgressiveRowsOptions {
  formId: string | undefined
  shareToken?: string
  enabled?: boolean
  initialBatchSize?: number
  batchSize?: number
}

interface UseProgressiveRowsReturn {
  rows: TableRow[]
  setRows: React.Dispatch<React.SetStateAction<TableRow[]>>
  isFullyLoaded: boolean
  totalCount: number
  loadedCount: number
  isLoadingInitial: boolean
  isLoadingMore: boolean
  error: string | null
  reload: () => void
}

export function useProgressiveRows({
  formId,
  shareToken,
  enabled = true,
  initialBatchSize = 200,
  batchSize = 200,
}: UseProgressiveRowsOptions): UseProgressiveRowsReturn {
  const [rows, setRowsRaw] = useState<TableRow[]>([])
  const [isFullyLoaded, setIsFullyLoaded] = useState(false)
  const [totalCount, setTotalCount] = useState(0)
  const [isLoadingInitial, setIsLoadingInitial] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)
  const cursorRef = useRef<string | null>(null)
  const rowMapRef = useRef<Map<string, TableRow>>(new Map())
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const setRows: React.Dispatch<React.SetStateAction<TableRow[]>> = useCallback(
    (action) => {
      setRowsRaw((prev) => {
        const next = typeof action === 'function' ? action(prev) : action
        for (const r of next) rowMapRef.current.set(r.id as string, r)
        const prevIds = new Set(prev.map((r) => r.id))
        const nextIds = new Set(next.map((r) => r.id))
        for (const id of prevIds) {
          if (!nextIds.has(id)) rowMapRef.current.delete(id as string)
        }
        return next
      })
    },
    [],
  )

  const loadAll = useCallback(async () => {
    if (!formId || !enabled) return

    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac

    rowMapRef.current.clear()
    cursorRef.current = null
    setRowsRaw([])
    setIsFullyLoaded(false)
    setTotalCount(0)
    setError(null)
    setIsLoadingInitial(true)
    setIsLoadingMore(false)

    try {
      const first = await tableV2Api.getRowsPaginated(
        formId,
        { limit: initialBatchSize },
        shareToken,
      )

      if (ac.signal.aborted || !mountedRef.current) return

      for (const r of first.rows) rowMapRef.current.set(r.id as string, r)
      setRowsRaw(first.rows as TableRow[])
      setTotalCount(first.meta.totalCount)
      setIsLoadingInitial(false)

      if (!first.meta.hasMore) {
        setIsFullyLoaded(true)
        return
      }

      cursorRef.current = first.meta.nextCursor
      setIsLoadingMore(true)

      let hasMore: boolean = first.meta.hasMore
      while (hasMore && !ac.signal.aborted && mountedRef.current) {
        const batch = await tableV2Api.getRowsPaginated(
          formId,
          { limit: batchSize, cursor: cursorRef.current || undefined },
          shareToken,
        )

        if (ac.signal.aborted || !mountedRef.current) return

        for (const r of batch.rows) rowMapRef.current.set(r.id as string, r)
        cursorRef.current = batch.meta.nextCursor
        hasMore = batch.meta.hasMore

        setRowsRaw(Array.from(rowMapRef.current.values()))
      }

      if (mountedRef.current) {
        setIsFullyLoaded(true)
        setIsLoadingMore(false)
      }
    } catch (err: any) {
      if (ac.signal.aborted) return
      if (mountedRef.current) {
        setError(err.message || 'Erro ao carregar linhas')
        setIsLoadingInitial(false)
        setIsLoadingMore(false)
      }
    }
  }, [formId, enabled, initialBatchSize, batchSize, shareToken])

  useEffect(() => {
    loadAll()
    return () => { abortRef.current?.abort() }
  }, [loadAll])

  return {
    rows,
    setRows,
    isFullyLoaded,
    totalCount,
    loadedCount: rows.length,
    isLoadingInitial,
    isLoadingMore,
    error,
    reload: loadAll,
  }
}
