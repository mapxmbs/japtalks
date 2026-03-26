import { useCallback, useEffect, useMemo, useSyncExternalStore, ReactNode } from 'react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'
import { MOCK_SECTORS } from '../data/mockData'

export type Sector = {
  id: string
  name: string
  description?: string
  color?: string
  icon?: string
}

export type SectorContextType = {
  sectors: Sector[]
  sectorsLoading: boolean
  selectedSectorId: string | null
  setSelectedSectorId: (id: string | null) => void
  selectedSector: Sector | null
}

type SectorSnapshot = {
  sectors: Sector[]
  sectorsLoading: boolean
  selectedSectorId: string | null
}

const listeners = new Set<() => void>()

let snapshot: SectorSnapshot = {
  sectors: MOCK_SECTORS as Sector[],
  sectorsLoading: true,
  selectedSectorId: null,
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): SectorSnapshot {
  return snapshot
}

function emit() {
  listeners.forEach((l) => l())
}

function patchSnapshot(partial: Partial<SectorSnapshot>) {
  snapshot = { ...snapshot, ...partial }
  emit()
}

export function useSector(): SectorContextType {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const setSelectedSectorId = useCallback((id: string | null) => {
    if (snapshot.selectedSectorId === id) return
    patchSnapshot({ selectedSectorId: id })
  }, [])

  const selectedSector = useMemo(
    () => snap.sectors.find((s) => s.id === snap.selectedSectorId) ?? null,
    [snap.sectors, snap.selectedSectorId]
  )

  return {
    sectors: snap.sectors,
    sectorsLoading: snap.sectorsLoading,
    selectedSectorId: snap.selectedSectorId,
    setSelectedSectorId,
    selectedSector,
  }
}

interface SectorProviderProps {
  children: ReactNode
}

/**
 * Mantém setores (API + fallback) e loading no store global do módulo.
 * useSyncExternalStore em useSector evita falhas de useContext=null por HMR / duplicação de módulo.
 */
export function SectorProvider({ children }: SectorProviderProps) {
  const { data: sectorsData, loading: sectorsLoading } = useGetWithConfig<Sector[]>(
    '/public/sectors',
    { immediate: true }
  )

  const sectors = useMemo(() => {
    if (sectorsData && sectorsData.length > 0) return sectorsData
    return MOCK_SECTORS as Sector[]
  }, [sectorsData])

  useEffect(() => {
    patchSnapshot({
      sectors,
      sectorsLoading: sectorsLoading.isLoading,
    })
  }, [sectors, sectorsLoading.isLoading])

  return <>{children}</>
}
