import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react'
import { useGetWithConfig } from '../hooks/useApiWithConfig'
import { MOCK_SECTORS } from '../data/mockData'

export type Sector = {
  id: string
  name: string
  description?: string
  color?: string
  icon?: string
}

type SectorContextType = {
  sectors: Sector[]
  sectorsLoading: boolean
  selectedSectorId: string | null
  setSelectedSectorId: (id: string | null) => void
  selectedSector: Sector | null
}

const SectorContext = createContext<SectorContextType | null>(null)

export function useSector(): SectorContextType {
  const ctx = useContext(SectorContext)
  if (!ctx) throw new Error('useSector must be used within SectorProvider')
  return ctx
}

interface SectorProviderProps {
  children: ReactNode
}

export function SectorProvider({ children }: SectorProviderProps) {
  const [selectedSectorId, setSelectedSectorId] = useState<string | null>(null)
  const { data: sectorsData, loading: sectorsLoading } = useGetWithConfig<Sector[]>(
    '/public/sectors',
    { immediate: true }
  )

  const sectors = useMemo(() => {
    if (sectorsData && sectorsData.length > 0) return sectorsData
    return MOCK_SECTORS as Sector[]
  }, [sectorsData])

  const selectedSector = useMemo(
    () => sectors.find((s) => s.id === selectedSectorId) ?? null,
    [sectors, selectedSectorId]
  )

  const value = useMemo(
    () => ({
      sectors,
      sectorsLoading: sectorsLoading.isLoading,
      selectedSectorId,
      setSelectedSectorId,
      selectedSector,
    }),
    [sectors, sectorsLoading.isLoading, selectedSectorId, selectedSector]
  )

  return (
    <SectorContext.Provider value={value}>
      {children}
    </SectorContext.Provider>
  )
}
