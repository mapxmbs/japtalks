import { useState, useEffect } from 'react'
import { vehicleApi } from '@/services/vehicleApi'
import type { Vehicle } from '@/types/vehicle'

const CACHE_TTL = 120_000 // 2 minutes

let vehiclesCache: { data: Vehicle[]; timestamp: number } | null = null

export function useVehiclesCache(params?: { limit?: number; groupId?: string }) {
  const limit = params?.limit ?? 500
  const groupId = params?.groupId

  const cacheValid =
    vehiclesCache !== null &&
    Date.now() - vehiclesCache.timestamp < CACHE_TTL &&
    !groupId

  const [vehicles, setVehicles] = useState<Vehicle[]>(cacheValid ? vehiclesCache!.data : [])
  const [loading, setLoading] = useState(!cacheValid)

  useEffect(() => {
    if (cacheValid) return

    let cancelled = false

    async function load() {
      setLoading(true)
      try {
        const data = await vehicleApi.listVehicles({ limit, groupId })
        if (cancelled) return

        // Only populate cache when fetching the full list (no groupId filter)
        if (!groupId) {
          vehiclesCache = { data, timestamp: Date.now() }
        }

        setVehicles(data)
      } catch {
        if (!cancelled) setVehicles([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, groupId])

  function invalidate() {
    vehiclesCache = null
  }

  return { vehicles, loading, invalidate }
}
