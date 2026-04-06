import React from 'react'
import { Vehicle } from '@/types/vehicle'
import { Card } from '@/components/ui/Card'
import { Truck, AlertCircle, Wrench } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'

interface VehicleListProps {
  vehicles: Vehicle[]
  selectedVehicleId?: string
  onSelectVehicle: (vehicleId: string) => void
}

export const VehicleList: React.FC<VehicleListProps> = ({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
}) => {
  const getStatusBadge = (status: Vehicle['status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="success">Ativo</Badge>
      case 'inactive':
        return <Badge variant="neutral">Inativo</Badge>
      case 'maintenance':
        return <Badge variant="error">Em Manutenção</Badge>
      default:
        return null
    }
  }

  return (
    <Card title="Frota de Veículos" icon={Truck}>
      <div className="space-y-3">
        {vehicles.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <Truck className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Nenhum veículo cadastrado</p>
          </div>
        ) : (
          vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              onClick={() => onSelectVehicle(vehicle.id)}
              className={`
                p-4 rounded-lg border-2 cursor-pointer transition-all
                ${selectedVehicleId === vehicle.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-zinc-200 hover:border-zinc-300 hover:shadow-card'
                }
              `}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-japhub-text">
                      {vehicle.plate}
                    </h3>
                    {getStatusBadge(vehicle.status)}
                    {vehicle.year === 0 || vehicle.brand === 'A definir' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-600 border border-amber-200">
                        <span className="w-1.5 h-1.5 bg-amber-400 rounded-full" />
                        Pendente
                      </span>
                    ) : vehicle.veloeLinkedAt ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-orange-50 text-orange-600 border border-orange-200">
                        Veloe
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-zinc-600 mb-1">
                    {vehicle.brand} {vehicle.model} {vehicle.year}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-zinc-500">
                    <span>KM: {vehicle.currentMileage.toLocaleString('pt-BR')}</span>
                    {vehicle.color && <span>Cor: {vehicle.color}</span>}
                  </div>
                </div>
                {vehicle.status === 'maintenance' && (
                  <Wrench className="w-5 h-5 text-orange-500" />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}


