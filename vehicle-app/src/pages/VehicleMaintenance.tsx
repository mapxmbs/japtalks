import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Sidebar } from '../components/dashboard/Sidebar'
import { VehicleList } from '../components/vehicles/VehicleList'
import { MaintenanceHistory } from '../components/vehicles/MaintenanceHistory'
import { MaintenanceForm } from '../components/vehicles/MaintenanceForm'
import { MaintenanceStats } from '../components/vehicles/MaintenanceStats'
import { Button } from '../components/ui/Button'
import { Plus, Search } from 'lucide-react'
import { Vehicle, Maintenance, MaintenanceFormData } from '../types/vehicle'
import toast from 'react-hot-toast'

export const VehicleMaintenance: React.FC = () => {
  const { user } = useAuth()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [maintenances, setMaintenances] = useState<Maintenance[]>([])
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | undefined>()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  // Dados mockados para demonstração (MVP sem backend)
  useEffect(() => {
    // Simular carregamento
    setTimeout(() => {
      const mockVehicles: Vehicle[] = [
        {
          id: '1',
          plate: 'ABC-1234',
          brand: 'Volkswagen',
          model: 'Amarok',
          year: 2020,
          color: 'Branco',
          currentMileage: 45000,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '2',
          plate: 'XYZ-5678',
          brand: 'Ford',
          model: 'Ranger',
          year: 2019,
          color: 'Preto',
          currentMileage: 62000,
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '3',
          plate: 'DEF-9012',
          brand: 'Toyota',
          model: 'Hilux',
          year: 2021,
          color: 'Prata',
          currentMileage: 28000,
          status: 'maintenance',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]

      const mockMaintenances: Maintenance[] = [
        {
          id: '1',
          vehicleId: '1',
          vehicle: mockVehicles[0],
          date: new Date(2024, 0, 15).toISOString(),
          mileage: 40000,
          type: 'preventive',
          description: 'Troca de óleo, filtros e revisão geral',
          serviceProvider: 'Oficina Central',
          totalCost: 850.00,
          warrantyExpiry: new Date(2024, 6, 15).toISOString(),
          warrantyMonths: 6,
          parts: [
            {
              id: '1',
              maintenanceId: '1',
              name: 'Óleo Motor',
              partNumber: 'VW-12345',
              quantity: 1,
              unitPrice: 120.00,
              totalPrice: 120.00,
              warrantyMonths: 6,
            },
            {
              id: '2',
              maintenanceId: '1',
              name: 'Filtro de Óleo',
              partNumber: 'VW-67890',
              quantity: 1,
              unitPrice: 45.00,
              totalPrice: 45.00,
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '2',
          vehicleId: '2',
          vehicle: mockVehicles[1],
          date: new Date(2024, 1, 20).toISOString(),
          mileage: 60000,
          type: 'corrective',
          description: 'Substituição de pastilhas de freio dianteiras',
          serviceProvider: 'Auto Peças Silva',
          totalCost: 450.00,
          warrantyExpiry: new Date(2024, 7, 20).toISOString(),
          warrantyMonths: 6,
          parts: [
            {
              id: '3',
              maintenanceId: '2',
              name: 'Pastilhas de Freio',
              partNumber: 'FP-98765',
              quantity: 2,
              unitPrice: 180.00,
              totalPrice: 360.00,
              warrantyMonths: 6,
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: '3',
          vehicleId: '1',
          vehicle: mockVehicles[0],
          date: new Date(2024, 2, 10).toISOString(),
          mileage: 42000,
          type: 'inspection',
          description: 'Inspeção veicular anual',
          serviceProvider: 'DETRAN',
          totalCost: 150.00,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]

      setVehicles(mockVehicles)
      setMaintenances(mockMaintenances)
      setIsLoading(false)
    }, 500)
  }, [])

  const handleSubmitMaintenance = (data: MaintenanceFormData) => {
    // Simular criação de manutenção (sem backend)
    const newMaintenance: Maintenance = {
      id: Date.now().toString(),
      vehicleId: data.vehicleId,
      vehicle: vehicles.find((v) => v.id === data.vehicleId),
      date: data.date,
      mileage: data.mileage,
      type: data.type,
      description: data.description,
      serviceProvider: data.serviceProvider,
      totalCost: data.totalCost,
      warrantyExpiry: data.warrantyExpiry,
      warrantyMonths: data.warrantyMonths,
      parts: data.parts.map((part, index) => ({
        id: `${Date.now()}-${index}`,
        maintenanceId: Date.now().toString(),
        ...part,
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    setMaintenances([newMaintenance, ...maintenances])

    // Atualizar quilometragem do veículo
    setVehicles(
      vehicles.map((v) =>
        v.id === data.vehicleId
          ? { ...v, currentMileage: data.mileage, updatedAt: new Date().toISOString() }
          : v
      )
    )

    toast.success('Manutenção registrada com sucesso!')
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
      <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
        <div className="flex">
          <Sidebar user={user} />
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
              <p className="mt-4 text-gray-600">Carregando...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F0EFEE' }}>
      <div className="flex">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <main className="flex-1 p-4 md:p-6">
            <div className="max-w-7xl mx-auto">
              {/* Header */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h1 className="text-2xl font-bold text-japhub-text">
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
          </main>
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


