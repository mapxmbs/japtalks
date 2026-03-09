import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { MaintenanceKpiCards } from '@/components/maintenance/MaintenanceKpiCards';
import { MaintenanceTable } from '@/components/maintenance/MaintenanceTable';
import { MaintenanceAnalytics } from '@/components/maintenance/MaintenanceAnalytics';
import { MaintenanceForm } from '@/components/vehicles/MaintenanceForm';
import { FilterBar } from '@/components/ui/FilterBar';
import { Button } from '@/components/ui/Button';
import { ImportWizard } from '@/components/import/ImportWizard';
import { InvoiceImportModal } from '@/components/import/InvoiceImportModal';
import { Plus, Search, FileSpreadsheet, FileText } from 'lucide-react';
import { GroupSelector } from '@/components/ui/GroupSelector';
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

type SourceTab = 'registered' | 'requested';
type MaintenanceTypeFilter = 'all' | 'preventive' | 'corrective' | 'inspection' | 'other';

export const VehicleMaintenance: React.FC<VehicleMaintenanceProps> = ({ user }) => {
  const location = useLocation();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [maintenances, setMaintenances] = useState<Maintenance[]>([]);
  const [sourceTab, setSourceTab] = useState<SourceTab>(() =>
    (location.state as { openTab?: SourceTab } | null)?.openTab === 'requested' ? 'requested' : 'registered'
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isInvoiceImportOpen, setIsInvoiceImportOpen] = useState(false);
  const [editingMaintenance, setEditingMaintenance] = useState<Maintenance | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filter state — inicializa já com "Este mês" para evitar flash de "Personalizado"
  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterFrom, setFilterFrom] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [filterTo, setFilterTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [filterType, setFilterType] = useState<MaintenanceTypeFilter>('all');
  const [groupId, setGroupId] = useState('');
  const [groupVehicleIds, setGroupVehicleIds] = useState<Set<string> | null>(null);

  useEffect(() => {
    const openTab = (location.state as { openTab?: SourceTab } | null)?.openTab;
    if (openTab === 'requested') setSourceTab('requested');
  }, [location.state]);

  // Debounce: 400ms após parar de digitar
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchTerm]);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const maintenanceParams: Parameters<typeof vehicleApi.listMaintenances>[0] = {
        limit: 100,
        sourceType: sourceTab,
      };
      if (filterVehicleId) maintenanceParams.vehicleId = filterVehicleId;
      if (filterType !== 'all') maintenanceParams.maintenanceType = filterType;
      if (filterFrom) maintenanceParams.startDate = filterFrom;
      if (filterTo) maintenanceParams.endDate = filterTo;
      if (debouncedSearch) maintenanceParams.search = debouncedSearch;

      const [vehiclesList, maintenancesList] = await Promise.all([
        vehicleApi.listVehicles({ limit: 500 }),
        vehicleApi.listMaintenances(maintenanceParams),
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
  }, [sourceTab, filterVehicleId, filterFrom, filterTo, filterType, debouncedSearch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!groupId) { setGroupVehicleIds(null); return; }
    vehicleApi.listVehicles({ groupId, limit: 500 }).then(vs => {
      setGroupVehicleIds(new Set(vs.map(v => v.id)));
    }).catch(() => setGroupVehicleIds(null));
  }, [groupId]);

  const defaultPeriod = useMemo(() => {
    const d = new Date();
    return {
      from: new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10),
      to: d.toISOString().slice(0, 10),
    };
  }, []);

  const hasActiveFilters =
    filterVehicleId !== '' ||
    filterType !== 'all' ||
    groupId !== '' ||
    filterFrom !== defaultPeriod.from ||
    filterTo !== defaultPeriod.to;

  const handleClearFilters = () => {
    setFilterVehicleId('');
    setFilterType('all');
    setGroupId('');
    setFilterFrom('');
    setFilterTo('');
  };

  const filteredMaintenances = groupVehicleIds
    ? maintenances.filter(m => groupVehicleIds.has(m.vehicleId))
    : maintenances;

  const handleSubmitMaintenance = async (data: MaintenanceFormData, existingId?: string) => {
    const maintenance = existingId
      ? await vehicleApi.updateMaintenance(existingId, {
          description: data.description,
          serviceProvider: data.serviceProvider,
          totalCost: data.totalCost,
          mileageAtService: data.mileage,
          completedDate: data.date,
        })
      : await vehicleApi.createMaintenance(data);
    setMaintenances((prev) => {
      const exists = prev.some((m) => m.id === maintenance.id);
      if (exists) return prev.map((m) => (m.id === maintenance.id ? maintenance : m));
      return [maintenance, ...prev];
    });
    setVehicles(
      vehicles.map((v) =>
        v.id === data.vehicleId
          ? { ...v, currentMileage: data.mileage, updatedAt: new Date().toISOString() }
          : v
      )
    );
    setEditingMaintenance(null);
    return maintenance;
  };

  const selectClass =
    'border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer';

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manutenções</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gerencie os registros de serviço e custos operacionais.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" icon={FileSpreadsheet} onClick={() => setIsImportOpen(true)}>
            Importar planilha
          </Button>
          <Button variant="outline" icon={FileText} onClick={() => setIsInvoiceImportOpen(true)}>
            Nota Fiscal
          </Button>
          <Button
            variant="success"
            icon={Plus}
            onClick={() => setIsFormOpen(true)}
          >
            Registrar Manutenção
          </Button>
        </div>
      </div>

      {/* Tabs: Registradas | Solicitadas */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1">
          <button
            type="button"
            onClick={() => setSourceTab('registered')}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              sourceTab === 'registered'
                ? 'border-green-500 text-green-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Registradas
          </button>
          <button
            type="button"
            onClick={() => setSourceTab('requested')}
            className={`px-4 py-2.5 text-sm font-medium rounded-t-lg border-b-2 transition-colors ${
              sourceTab === 'requested'
                ? 'border-green-500 text-green-600 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Solicitadas
          </button>
        </nav>
      </div>

      {/* Filter Bar: padrão "Este mês" em ambas as abas */}
      <FilterBar
        period={{ from: filterFrom, to: filterTo }}
        onPeriodChange={(from, to) => { setFilterFrom(from); setFilterTo(to); }}
        defaultPreset="month"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={handleClearFilters}
        extraFilters={
          <>
            <GroupSelector value={groupId} onChange={setGroupId} />
            <select
              value={filterVehicleId}
              onChange={(e) => setFilterVehicleId(e.target.value)}
              className={selectClass}
            >
              <option value="">Todos os veículos</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plate} — {v.brand} {v.model}
                </option>
              ))}
            </select>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as MaintenanceTypeFilter)}
              className={selectClass}
            >
              <option value="all">Todos os tipos</option>
              <option value="preventive">Preventiva</option>
              <option value="corrective">Corretiva</option>
              <option value="inspection">Inspeção</option>
              <option value="other">Outra</option>
            </select>
          </>
        }
      />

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
      <MaintenanceKpiCards vehicles={vehicles} maintenances={filteredMaintenances} />

      {/* Maintenance Table */}
      <MaintenanceTable
        maintenances={filteredMaintenances}
        vehicles={vehicles}
        searchTerm={searchTerm}
        loading={isLoading}
        showRequestedActions={sourceTab === 'requested'}
        allowEdit={sourceTab === 'registered'}
        onEdit={(m) => {
          setEditingMaintenance(m);
          setIsFormOpen(true);
        }}
        onApprove={async (id) => {
          try {
            await vehicleApi.approveMaintenance(id);
            toast.success('Manutenção aprovada. Agora está em Registradas e pode ser editada.');
            setSourceTab('registered');
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Erro ao aprovar manutenção');
          }
        }}
        onReject={async (id) => {
          try {
            await vehicleApi.rejectMaintenance(id);
            toast.success('Manutenção rejeitada.');
            loadData();
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Erro ao rejeitar manutenção');
          }
        }}
        onMaintenanceDeleted={loadData}
      />

      {/* Analytics Cards */}
      <MaintenanceAnalytics />

      <ImportWizard
        type="fleet"
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={loadData}
      />

      <InvoiceImportModal
        isOpen={isInvoiceImportOpen}
        onClose={() => setIsInvoiceImportOpen(false)}
        onSuccess={loadData}
        vehicles={vehicles}
      />

      {/* Maintenance Form Modal */}
      <MaintenanceForm
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingMaintenance(null); }}
        onSubmit={handleSubmitMaintenance}
        vehicles={vehicles}
        initialMaintenance={editingMaintenance}
      />
    </div>
  );
};
