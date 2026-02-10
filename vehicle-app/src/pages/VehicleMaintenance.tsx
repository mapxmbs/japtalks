import React, { useState, useEffect } from 'react';
import { MaintenanceKpiCards } from '@/components/maintenance/MaintenanceKpiCards';
import { MaintenanceTable } from '@/components/maintenance/MaintenanceTable';
import { MaintenanceAnalytics } from '@/components/maintenance/MaintenanceAnalytics';
import { MaintenanceForm } from '@/components/vehicles/MaintenanceForm';
import { Button } from '@/components/ui/Button';
import { Plus, Search } from 'lucide-react';
import { Vehicle, Maintenance, MaintenanceFormData } from '@/types/vehicle';
import toast from 'react-hot-toast';
import { vehicleApi } from '@/services/vehicleApi';

interface VehicleMaintenanceProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export const VehicleMaintenance: React.FC<VehicleMaintenanceProps> = ({ user }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [vehiclesList, maintenancesList] = await Promise.all([
        vehicleApi.listVehicles({ limit: 500 }),
        vehicleApi.listMaintenances({ limit: 500 }),
      ]);
      setVehicles(vehiclesList);
      setMaintenances(maintenancesList);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar dados');
      setVehicles([]);
      setMaintenances([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmitMaintenance = async (data: MaintenanceFormData) => {
    try {
      const newMaintenance = await vehicleApi.createMaintenance(data);
      setMaintenances([newMaintenance, ...maintenances]);
      setVehicles(
        vehicles.map((v) =>
          v.id === data.vehicleId
            ? { ...v, currentMileage: data.mileage, updatedAt: new Date().toISOString() }
            : v
        )
      );
      toast.success('Manutenção registrada com sucesso!');
      setIsFormOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao registrar manutenção');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-japhub-gray-dark mx-auto"></div>
          <p className="mt-4 text-japhub-gray-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manutenção de Veículos</h2>
          <p className="text-sm text-gray-500 mt-1">
            Gerencie os registros de serviço e custos operacionais.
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
        <Search className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar veículo por placa, marca ou modelo..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition outline-none shadow-sm"
        />
      </div>

      {/* KPI Cards */}
      <MaintenanceKpiCards vehicles={vehicles} maintenances={maintenances} />

      {/* Maintenance Table */}
      <MaintenanceTable
        maintenances={maintenances}
        vehicles={vehicles}
        searchTerm={searchTerm}
      />

      {/* Analytics Cards */}
      <MaintenanceAnalytics />

      {/* Maintenance Form Modal */}
      <MaintenanceForm
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSubmitMaintenance}
        vehicles={vehicles}
      />
    </div>
  );
};
