import React from 'react'
import { Maintenance } from '@/types/vehicle'
import { Card } from '@/components/ui/Card'
import { History, Calendar, DollarSign, Wrench, Package } from 'lucide-react'
import { format } from 'date-fns'
import { Badge } from '@/components/ui/Badge'

interface MaintenanceHistoryProps {
  maintenances: Maintenance[]
  vehiclePlate?: string
}

export const MaintenanceHistory: React.FC<MaintenanceHistoryProps> = ({
  maintenances,
  vehiclePlate,
}) => {
  const getTypeLabel = (type: Maintenance['type']) => {
    switch (type) {
      case 'preventive':
        return 'Preventiva'
      case 'corrective':
        return 'Corretiva'
      case 'inspection':
        return 'Inspeção'
      case 'other':
        return 'Outra'
      default:
        return type
    }
  }

  const getTypeBadge = (type: Maintenance['type']) => {
    switch (type) {
      case 'preventive':
        return <Badge variant="success">{getTypeLabel(type)}</Badge>
      case 'corrective':
        return <Badge variant="error">{getTypeLabel(type)}</Badge>
      case 'inspection':
        return <Badge variant="info">{getTypeLabel(type)}</Badge>
      default:
        return <Badge variant="neutral">{getTypeLabel(type)}</Badge>
    }
  }

  const isWarrantyValid = (warrantyExpiry?: string) => {
    if (!warrantyExpiry) return false
    return new Date(warrantyExpiry) > new Date()
  }

  return (
    <Card 
      title={vehiclePlate ? `Histórico - ${vehiclePlate}` : 'Histórico de Manutenções'} 
      icon={History}
    >
      <div className="space-y-4">
        {maintenances.length === 0 ? (
          <div className="text-center py-8 text-zinc-500">
            <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Nenhuma manutenção registrada</p>
          </div>
        ) : (
          maintenances.map((maintenance) => (
            <div
              key={maintenance.id}
              className="p-4 rounded-lg border border-zinc-200 hover:shadow-card transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {getTypeBadge(maintenance.type)}
                    {isWarrantyValid(maintenance.warrantyExpiry) && (
                      <Badge variant="success">Em Garantia</Badge>
                    )}
                  </div>
                  <p className="text-sm text-zinc-700 mb-2">{maintenance.description}</p>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-lg font-bold text-japhub-text mb-1">
                    <DollarSign className="w-4 h-4" />
                    {maintenance.totalCost.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div className="flex items-center gap-2 text-zinc-600">
                  <Calendar className="w-4 h-4" />
                  <span>
                    {format(new Date(maintenance.date.slice(0, 10) + 'T12:00:00'), "dd/MM/yyyy")}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-zinc-600">
                  <Wrench className="w-4 h-4" />
                  <span>{maintenance.mileage.toLocaleString('pt-BR')} km</span>
                </div>
                <div className="text-zinc-600">
                  <span className="font-medium">Fornecedor:</span> {maintenance.serviceProvider}
                </div>
                {maintenance.warrantyExpiry && (
                  <div className="text-zinc-600">
                    <span className="font-medium">Garantia até:</span>{' '}
                    {format(new Date(maintenance.warrantyExpiry), "dd/MM/yyyy")}
                  </div>
                )}
              </div>

              {maintenance.parts && maintenance.parts.length > 0 && (
                <div className="mt-3 pt-3 border-t border-zinc-200">
                  <div className="flex items-center gap-2 mb-2 text-sm font-medium text-zinc-700">
                    <Package className="w-4 h-4" />
                    Peças Substituídas:
                  </div>
                  <div className="space-y-1">
                    {maintenance.parts.map((part) => (
                      <div
                        key={part.id}
                        className="text-sm text-zinc-600 flex justify-between"
                      >
                        <span>
                          {part.name} {part.partNumber && `(${part.partNumber})`} - Qtd: {part.quantity}
                        </span>
                        <span className="font-medium">
                          {part.totalPrice.toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </Card>
  )
}

