/**
 * Hook para gerenciar views salvas (localStorage).
 * Cada view guarda colunas (visibility, order, width), filtros e sort.
 */

import { useState, useCallback, useEffect, useMemo } from 'react'
import type { TableView, ColumnFilter, SortState, TableColumn } from '@japhub/shared'

const STORAGE_KEY_PREFIX = 'japhub_table_views_'
const ACTIVE_VIEW_KEY_PREFIX = 'japhub_table_active_view_'

interface UseTableViewsOptions {
  formId: string
  userId?: string
}

export function useTableViews({ formId, userId }: UseTableViewsOptions) {
  const storageKey = `${STORAGE_KEY_PREFIX}${formId}_${userId || 'anon'}`
  const activeViewKey = `${ACTIVE_VIEW_KEY_PREFIX}${formId}_${userId || 'anon'}`

  const [views, setViews] = useState<TableView[]>([])
  const [activeViewId, setActiveViewId] = useState<string | null>(null)

  // Carregar views e activeViewId do localStorage (re-executa quando userId muda)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      const savedActiveId = localStorage.getItem(activeViewKey)

      if (raw) {
        const parsed = JSON.parse(raw) as TableView[]
        setViews(parsed)
        if (savedActiveId && parsed.some((v) => v.id === savedActiveId)) {
          setActiveViewId(savedActiveId)
        } else {
          setActiveViewId(null)
          if (savedActiveId) localStorage.removeItem(activeViewKey)
        }
      } else {
        setViews([])
        setActiveViewId(null)
      }
    } catch {
      setViews([])
      setActiveViewId(null)
    }
  }, [storageKey, activeViewKey])

  // Persistir activeViewId no localStorage sempre que mudar
  useEffect(() => {
    try {
      if (activeViewId) {
        localStorage.setItem(activeViewKey, activeViewId)
      } else {
        localStorage.removeItem(activeViewKey)
      }
    } catch {
      // Ignorar se storage cheio
    }
  }, [activeViewId, activeViewKey])

  // Persistir views no localStorage
  const persist = useCallback(
    (updated: TableView[]) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated))
      } catch {
        // Ignorar se storage cheio
      }
    },
    [storageKey]
  )

  /** Salvar view atual */
  const saveView = useCallback(
    (
      name: string,
      columns: TableColumn[],
      filters: ColumnFilter[],
      sort: SortState | null
    ) => {
      const view: TableView = {
        id: `view_${Date.now()}`,
        name,
        columns: columns.map((c, i) => ({
          id: c.id,
          visible: c.visible,
          pinned: c.pinned,
          width: c.width || 200,
          order: i,
        })),
        filters,
        sort,
        createdAt: new Date().toISOString(),
      }
      const updated = [...views, view]
      setViews(updated)
      setActiveViewId(view.id)
      persist(updated)
      return view
    },
    [views, persist]
  )

  /** Remover view */
  const deleteView = useCallback(
    (viewId: string) => {
      const updated = views.filter((v) => v.id !== viewId)
      setViews(updated)
      if (activeViewId === viewId) setActiveViewId(null)
      persist(updated)
    },
    [views, activeViewId, persist]
  )

  /** Renomear view */
  const renameView = useCallback(
    (viewId: string, name: string) => {
      const updated = views.map((v) => (v.id === viewId ? { ...v, name } : v))
      setViews(updated)
      persist(updated)
    },
    [views, persist]
  )

  /** Aplicar view (retorna dados para o chamador configurar) */
  const applyView = useCallback(
    (viewId: string) => {
      const view = views.find((v) => v.id === viewId)
      if (view) setActiveViewId(view.id)
      return view || null
    },
    [views]
  )

  /** Atualizar coluna(s) na view ativa para manter sincronia com o estado real */
  const updateActiveViewColumns = useCallback(
    (columnId: string, updates: Partial<Pick<TableColumn, 'pinned' | 'visible' | 'width'>>) => {
      if (!activeViewId) return
      const updated = views.map((v) => {
        if (v.id !== activeViewId) return v
        return {
          ...v,
          columns: v.columns.map((vc) =>
            vc.id === columnId ? { ...vc, ...updates } : vc
          ),
        }
      })
      setViews(updated)
      persist(updated)
    },
    [views, activeViewId, persist]
  )

  const activeView = useMemo(
    () => (activeViewId ? views.find((v) => v.id === activeViewId) || null : null),
    [views, activeViewId]
  )

  return {
    views,
    activeViewId,
    activeView,
    saveView,
    deleteView,
    renameView,
    applyView,
    setActiveViewId,
    updateActiveViewColumns,
  }
}
