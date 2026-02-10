import React, { useState, useEffect } from 'react'
import { VehicleList } from '@/components/vehicles/VehicleList'
import { MaintenanceHistory } from '@/components/vehicles/MaintenanceHistory'
import { MaintenanceForm } from '@/components/vehicles/MaintenanceForm'
import { MaintenanceStats } from '@/components/vehicles/MaintenanceStats'
import { Button } from '@/components/ui/Button'
import { Plus, Search } from 'lucide-react'
import { Vehicle, Maintenance, MaintenanceFormData } from '@/types/vehicle'
import toast from 'react-hot-toast'
import { vehicleApi } from '@/services/vehicleApi'

interface VehicleMaintenanceProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export const VehicleMaintenance: React.FC<VehicleMaintenanceProps> = ({ user }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [maintenances, setMaintenances] = useState<Maintenance[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | undefined>()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const [vehiclesList, maintenancesList] = await Promise.all([
        vehicleApi.listVehicles({ limit: 500 }),
        vehicleApi.listMaintenances({ limit: 500 }),
      ])
      setVehicles(vehiclesList)
      setMaintenances(maintenancesList)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar dados')
      setVehicles([])
      setMaintenances([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSubmitMaintenance = async (data: MaintenanceFormData) => {
    try {
      const newMaintenance = await vehicleApi.createMaintenance(data)
      setMaintenances([newMaintenance, ...maintenances])
      setVehicles(
        vehicles.map((v) =>
          v.id === data.vehicleId
            ? { ...v, currentMileage: data.mileage, updatedAt: new Date().toISOString() }
            : v
        )
      )
      toast.success('Manutenção registrada com sucesso!')
      setIsFormOpen(false)
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar manutenção')
    }
  }

  const filteredVehicles = vehicles.filter((vehicle) => {
    if (!searchTerm) return true
    const search = searchTerm.toLowerCase()
    return (
      vehicle.plate.toLowerCase().includes(search) ||
      vehicle.brand.toLowerCase().includes(search) ||
      vehicle.model.toLowerCase().includes(search)
    )
  })

  const filteredMaintenances = selectedVehicleId
    ? maintenances.filter((m) => m.vehicleId === selectedVehicleId)
    : maintenances

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto"></div>
          <p className="mt-4 text-japhub-gray-medium">Carregando...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      <div className="max-w-7xl mx-auto w-full">
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                      Manutenção de Veículos
                    </h1>
                    <p className="text-gray-600 mt-1">
                      Controle e histórico de manutenção da frota
                    </p>
                  </div>
                  <Button
                    variant="success"
                    icon={Plus}
                    onClick={() => setIsFormOpen(true)}
                  >
                    Nova Manutenção
                  </Button>
                </div>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Buscar veículo por placa, marca ou modelo..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Stats */}
              <MaintenanceStats vehicles={vehicles} maintenances={maintenances} />

              {/* Content Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Vehicle List */}
                <div className="lg:col-span-1">
                  <VehicleList
                    vehicles={filteredVehicles}
                    selectedVehicleId={selectedVehicleId}
                    onSelectVehicle={(id) => {
                      setSelectedVehicleId(id === selectedVehicleId ? undefined : id)
                    }}
                  />
                </div>

                {/* Maintenance History */}
                <div className="lg:col-span-2">
                  <MaintenanceHistory
                    maintenances={filteredMaintenances}
                    vehiclePlate={selectedVehicle?.plate}
                  />
                </div>
              </div>
            </div>

      {/* Maintenance Form Modal */}
      <MaintenanceForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSubmitMaintenance}
        vehicles={vehicles}
        selectedVehicleId={selectedVehicleId}
      />
    </div>
  )
}


