import React from 'react'
import { Vehicle, Maintenance } from '../../types/vehicle'
import { Card } from '../ui/Card'
import { DollarSign, Wrench, Calendar, AlertTriangle } from 'lucide-react'
import { StatsCard } from '../ui/StatsCard'

interface MaintenanceStatsProps {
  vehicles: Vehicle[]
  maintenances: Maintenance[]
}

export const MaintenanceStats: React.FC<MaintenanceStatsProps> = ({
  vehicles,
  maintenances,
}) => {
  const totalCost = maintenances.reduce((sum, m) => sum + m.totalCost, 0)
  const totalMaintenances = maintenances.length
  const vehiclesInMaintenance = vehicles.filter((v) => v.status === 'maintenance').length
  const activeVehicles = vehicles.filter((v) => v.status === 'active').length

  // Calcular manutenções com garantia válida
  const maintenancesWithWarranty = maintenances.filter((m) => {
    if (!m.warrantyExpiry) return false
    return new Date(m.warrantyExpiry) > new Date()
  })

  // Calcular média de custo por manutenção
  const averageCost = totalMaintenances > 0 ? totalCost / totalMaintenances : 0

  // Calcular manutenções nos últimos 30 dias
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const recentMaintenances = maintenances.filter(
    (m) => new Date(m.date) >= thirtyDaysAgo
  ).length

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <StatsCard
        label="Total Gasto"
        value={totalCost.toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        })}
        icon={DollarSign}
        variant="error"
      />
      <StatsCard
        label="Manutenções"
        value={totalMaintenances.toString()}
        icon={Wrench}
        variant="info"
      />
      <StatsCard
        label="Veículos Ativos"
        value={activeVehicles.toString()}
        icon={Calendar}
        variant="success"
      />
      <StatsCard
        label="Em Garantia"
        value={maintenancesWithWarranty.length.toString()}
        icon={AlertTriangle}
        variant="neutral"
      />
    </div>
  )
}

