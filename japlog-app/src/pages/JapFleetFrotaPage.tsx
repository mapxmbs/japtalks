import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FleetKpiCards } from '@/components/fleet/FleetKpiCards';
import { FleetGrid } from '@/components/fleet/FleetGrid';
import { VehicleDetailModal } from '@/components/fleet/VehicleDetailModal';
import { VehicleForm } from '@/components/vehicles/VehicleForm';
import { MaintenanceForm } from '@/components/vehicles/MaintenanceForm';
import { Button } from '@/components/ui/Button';
import { ImportWizard } from '@/components/import/ImportWizard';
import { Plus, FileSpreadsheet, Download } from 'lucide-react';
import { SearchBar } from '@/components/ui/SearchBar';
import { PageTransition } from '@/components/ui/PageTransition';
import { StatsCardSkeletonGrid, TableSkeleton } from '@/components/ui/SkeletonLoader';
import { GroupSelector } from '@/components/ui/GroupSelector';
import { Vehicle, Maintenance, VehicleFormData, MaintenanceFormData } from '@/types/vehicle';
import toast from 'react-hot-toast';
import { vehicleApi } from '@/services/vehicleApi';

interface JapFleetFrotaPageProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export const JapFleetFrotaPage: React.FC<JapFleetFrotaPageProps> = ({ user }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [monthlyFuelCost, setMonthlyFuelCost] = useState<number>(0);
  const [fuelByVehicleMap, setFuelByVehicleMap] = useState<Map<string, number>>(new Map());
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [groupId, setGroupId] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | undefined>(undefined);
  const [detailVehicle, setDetailVehicle] = useState<Vehicle | null>(null);
  const [isMaintenanceFormOpen, setIsMaintenanceFormOpen] = useState(false);
  const [maintenanceFormVehicleId, setMaintenanceFormVehicleId] = useState<string | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isVeloeImporting, setIsVeloeImporting] = useState(false);

  // Debounce: atualiza debouncedSearch 400ms após o usuário parar de digitar
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchTerm]);

  const loadVehicles = useCallback(async () => {
    setIsLoading(true);
    try {
      // Mapear statusFilter para isActive do backend
      const isActiveParam: boolean | undefined =
        statusFilter === 'inactive' ? false :
        statusFilter === 'all' ? undefined : true;

      const vehiclesList = await vehicleApi.listVehicles({
        limit: 200,
        search: debouncedSearch || undefined,
        isActive: isActiveParam,
        groupId: groupId || undefined,
      });
      setVehicles(vehiclesList);
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao carregar veículos');
      setVehicles([]);
    } finally {
      setIsLoading(false);
    }
  }, [debouncedSearch, statusFilter, groupId]);

  const loadStats = useCallback(async () => {
    try {
      let groupVehicleIds: Set<string> | null = null;
      if (groupId) {
        const groupVehicles = await vehicleApi.listVehicles({ groupId, limit: 500 });
        groupVehicleIds = new Set(groupVehicles.map((v) => v.id));
      }
      const [maintenancesList, fuelStats, monthlyByVehicle] = await Promise.all([
        vehicleApi.listMaintenances({ limit: 200 }),
        vehicleApi.getFuelStats(),
        vehicleApi.getMonthlyFuelByVehicle(),
      ]);
      const fuelByVehicle = new Map(monthlyByVehicle.map((x) => [x.vehicleId, x.amount]));
      if (groupVehicleIds && groupVehicleIds.size > 0) {
        const filteredMaintenances = maintenancesList.filter((m) => groupVehicleIds!.has(m.vehicleId));
        const groupFuelSum = monthlyByVehicle
          .filter((x) => groupVehicleIds!.has(x.vehicleId))
          .reduce((s, x) => s + x.amount, 0);
        setMaintenances(filteredMaintenances);
        setMonthlyFuelCost(groupFuelSum);
      } else {
        setMaintenances(maintenancesList);
        setMonthlyFuelCost(fuelStats.totalSpentMonth ?? 0);
      }
      setFuelByVehicleMap(fuelByVehicle);
    } catch {
      // stats são secundários, não bloquear
    }
  }, [groupId]);

  const loadData = useCallback(async () => {
    await Promise.all([loadVehicles(), loadStats()]);
  }, [loadVehicles, loadStats]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const maintenanceMap = useMemo(() => {
    const map = new Map<string, Maintenance>();
    const sorted = [...maintenances].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    for (const m of sorted) {
      if (!map.has(m.vehicleId)) {
        map.set(m.vehicleId, m);
      }
    }
    return map;
  }, [maintenances]);

  const handleCreateVehicle = async (data: VehicleFormData, profilePhotoFile?: File) => {
    try {
      const created = await vehicleApi.createVehicle(data);
      if (profilePhotoFile) {
        try {
          await vehicleApi.uploadVehicleProfilePhoto(created.id, profilePhotoFile);
        } catch (photoErr: any) {
          toast.error(photoErr?.message || 'Veículo criado, mas a foto não foi enviada.');
        }
      }
      toast.success('Veículo cadastrado com sucesso!');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cadastrar veículo');
      throw err;
    }
  };

  const handleEditVehicle = async (data: VehicleFormData, profilePhotoFile?: File) => {
    if (!editingVehicle) return;
    try {
      await vehicleApi.updateVehicle(editingVehicle.id, data);
      if (profilePhotoFile) {
        try {
          await vehicleApi.uploadVehicleProfilePhoto(editingVehicle.id, profilePhotoFile);
        } catch (photoErr: any) {
          toast.error(photoErr?.message || 'Veículo atualizado, mas a foto não foi enviada.');
        }
      }
      toast.success('Veículo atualizado com sucesso!');
      setEditingVehicle(undefined);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao atualizar veículo');
      throw err;
    }
  };

  const openNewForm = () => {
    setEditingVehicle(undefined);
    setIsFormOpen(true);
  };

  const openEditForm = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingVehicle(undefined);
  };

  const handleSubmitMaintenance = async (data: MaintenanceFormData) => {
    const newMaintenance = await vehicleApi.createMaintenance(data);
    loadData();
    return newMaintenance;
  };

  const handleVeloeImport = async () => {
    setIsVeloeImporting(true);
    try {
      const result = await vehicleApi.veloeImportVehicles();
      const parts: string[] = [];
      if (result.linked > 0) parts.push(`${result.linked} vinculado${result.linked !== 1 ? 's' : ''}`);
      if (result.created > 0) parts.push(`${result.created} cadastrado${result.created !== 1 ? 's' : ''}`);
      if (parts.length > 0) {
        toast.success(`Veloe: ${parts.join(', ')}`);
        loadData();
      } else {
        toast.success('Nenhum veículo novo encontrado na Veloe');
      }
    } catch (err: any) {
      toast.error(err.message || 'Erro ao importar da Veloe');
    } finally {
      setIsVeloeImporting(false);
    }
  };

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
            <div className="h-10 w-64 bg-japhub-gray-light rounded-xl animate-pulse" />
            <div className="flex gap-2">
              <div className="h-9 w-24 bg-japhub-gray-light rounded-lg animate-pulse" />
              <div className="h-9 w-28 bg-japhub-gray-light rounded-lg animate-pulse" />
            </div>
          </div>
          <StatsCardSkeletonGrid count={4} />
          <TableSkeleton rows={6} cols={5} />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Search + Actions */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
        <SearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Buscar placa, marca ou modelo..."
          className="w-full lg:w-72"
        />
        <div className="flex flex-wrap lg:flex-nowrap gap-2 items-center">
          <GroupSelector value={groupId} onChange={setGroupId} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-gray-200 text-japhub-text py-1.5 pl-2.5 pr-7 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark/50 cursor-pointer"
          >
            <option value="all">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="maintenance">Em Manutenção</option>
            <option value="inactive">Inativos</option>
            <option value="pending">Dados pendentes</option>
          </select>
          <Button variant="outline" icon={Download} onClick={handleVeloeImport} disabled={isVeloeImporting}>
            {isVeloeImporting ? 'Importando...' : 'Veloe'}
          </Button>
          <Button variant="outline" icon={FileSpreadsheet} onClick={() => setIsImportOpen(true)}>
            Planilha
          </Button>
          <Button variant="primary" icon={Plus} onClick={openNewForm}>
            Novo Veículo
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <FleetKpiCards
        vehicles={vehicles}
        maintenances={maintenances}
        monthlyFuelCost={monthlyFuelCost}
      />

      {/* Fleet Grid */}
      <FleetGrid
        vehicles={vehicles}
        maintenanceMap={maintenanceMap}
        fuelByVehicleMap={fuelByVehicleMap}
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        onEditVehicle={openEditForm}
        onViewDetails={(v) => v?.id && setDetailVehicle(v)}
        onNewLog={(v) => {
          if (v?.id) {
            setMaintenanceFormVehicleId(v.id);
            setIsMaintenanceFormOpen(true);
          }
        }}
        onClearFilters={() => {
          setSearchTerm('');
          setStatusFilter('all');
        }}
        onOpenNewVehicle={openNewForm}
      />

      {/* Vehicle Form Modal - key força remontagem e defaultValues corretos ao editar */}
      <VehicleForm
        key={editingVehicle?.id ?? 'new'}
        isOpen={isFormOpen}
        onClose={closeForm}
        onSubmit={editingVehicle ? handleEditVehicle : handleCreateVehicle}
        vehicle={editingVehicle}
        onVehicleDeleted={() => {
          closeForm()
          loadData()
        }}
      />

      {/* Modal de detalhes do veículo */}
      <VehicleDetailModal
        vehicle={detailVehicle}
        lastMaintenance={detailVehicle ? maintenanceMap.get(detailVehicle.id) : undefined}
        isOpen={!!detailVehicle}
        onClose={() => setDetailVehicle(null)}
        onVehicleUpdated={(v) => {
          setVehicles((prev) => prev.map((u) => (u.id === v.id ? v : u)));
          setDetailVehicle((prev) => (prev?.id === v.id ? v : prev));
        }}
      />

      <ImportWizard
        type="vehicles"
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={loadData}
      />

      {/* Novo Log (registro de manutenção) - key força veículo selecionado ao abrir do card */}
      <MaintenanceForm
        key={maintenanceFormVehicleId ?? 'none'}
        isOpen={isMaintenanceFormOpen}
        onClose={() => {
          setMaintenanceFormVehicleId(null);
          setIsMaintenanceFormOpen(false);
        }}
        onSubmit={handleSubmitMaintenance}
        vehicles={vehicles}
        selectedVehicleId={maintenanceFormVehicleId ?? undefined}
      />
    </div>
    </PageTransition>
  );
};
