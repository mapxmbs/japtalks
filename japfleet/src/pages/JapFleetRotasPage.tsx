import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Plus, MapPin, Truck, User, ChevronRight, Zap, Route as RouteIcon, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FilterBar } from '@/components/ui/FilterBar';
import { RouteForm } from '@/components/routes/RouteForm';
import { RouteDetailPanel } from '@/components/routes/RouteDetailPanel';
import { AIRouteWizard } from '@/components/routes/AIRouteWizard';
import { Route, RouteFormData, RouteStatus } from '@/types/vehicle';
import { Vehicle, Driver } from '@/types/vehicle';
import { routesApi, vehicleApi } from '@/services/vehicleApi';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface JapFleetRotasPageProps {
  user: { id: string; name: string; email: string; role: string };
}

const ROUTE_STATUS_MAP: Record<RouteStatus, { label: string; bg: string; text: string }> = {
  planned: { label: 'Planejada', bg: 'bg-gray-100', text: 'text-gray-700' },
  in_progress: { label: 'Em andamento', bg: 'bg-blue-100', text: 'text-blue-700' },
  completed: { label: 'Concluída', bg: 'bg-green-100', text: 'text-green-700' },
  cancelled: { label: 'Cancelada', bg: 'bg-red-100', text: 'text-red-700' },
};

type StatusFilter = 'all' | RouteStatus;

const KpiCard: React.FC<{ label: string; value: number; color?: string }> = ({ label, value, color = 'text-gray-900' }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-card">
    <p className="text-xs font-medium text-gray-500">{label}</p>
    <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
  </div>
);

export const JapFleetRotasPage: React.FC<JapFleetRotasPageProps> = () => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [filterVehicleId, setFilterVehicleId] = useState('');
  const [filterDriverId, setFilterDriverId] = useState('');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [filterFrom, setFilterFrom] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
  });
  const [filterTo, setFilterTo] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10);
  });

  const [isTypePickerOpen, setIsTypePickerOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<Route | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  const hasActiveFilters =
    filterVehicleId !== '' ||
    filterDriverId !== '' ||
    filterStatus !== 'all' ||
    filterFrom !== '' ||
    filterTo !== '';

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Parameters<typeof routesApi.list>[0] = { limit: 100 };
      if (filterVehicleId) params.vehicleId = filterVehicleId;
      if (filterDriverId) params.driverId = filterDriverId;
      if (filterStatus !== 'all') params.status = filterStatus;
      if (filterFrom) params.from = filterFrom;
      if (filterTo) params.to = filterTo;

      const [result, vehicleList, driverList] = await Promise.all([
        routesApi.list(params),
        vehicles.length > 0 ? Promise.resolve(vehicles) : vehicleApi.listVehicles({ limit: 500 }),
        drivers.length > 0 ? Promise.resolve(drivers) : vehicleApi.listDrivers(),
      ]);
      setRoutes(result.data);
      if (vehicles.length === 0) setVehicles(vehicleList);
      if (drivers.length === 0) setDrivers(driverList);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao carregar rotas');
      setRoutes([]);
    } finally {
      setIsLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterVehicleId, filterDriverId, filterStatus, filterFrom, filterTo]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSubmit = async (data: RouteFormData, id?: string) => {
    if (id) {
      const updated = await routesApi.update(id, data);
      setRoutes((prev) => prev.map((r) => (r.id === id ? updated : r)));
      if (selectedRoute?.id === id) setSelectedRoute(updated);
      toast.success('Rota atualizada.');
    } else {
      const created = await routesApi.create(data);
      setRoutes((prev) => [created, ...prev]);
      toast.success('Rota criada com sucesso.');
    }
    setEditingRoute(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Excluir esta rota e todas as suas paradas?')) return;
    await routesApi.delete(id);
    setRoutes((prev) => prev.filter((r) => r.id !== id));
    if (selectedRoute?.id === id) setSelectedRoute(null);
    toast.success('Rota excluída.');
  };

  const selectClass =
    'border border-gray-300 rounded-lg bg-white text-gray-700 text-xs py-1.5 pl-2.5 pr-7 focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/30 cursor-pointer';

  // KPI counts
  const kpis = {
    total: routes.length,
    planned: routes.filter((r) => r.status === 'planned').length,
    in_progress: routes.filter((r) => r.status === 'in_progress').length,
    completed: routes.filter((r) => r.status === 'completed').length,
    cancelled: routes.filter((r) => r.status === 'cancelled').length,
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rotas e Atividades</h1>
          <p className="text-sm text-gray-500 mt-1">Planeje e monitore rotas de entrega e serviços.</p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => { setEditingRoute(null); setIsTypePickerOpen(true); }}>
          Criar rota
        </Button>
      </div>

      {/* Filter Bar */}
      <FilterBar
        period={{ from: filterFrom, to: filterTo }}
        onPeriodChange={(from, to) => { setFilterFrom(from); setFilterTo(to); }}
        defaultPreset="month"
        hasActiveFilters={hasActiveFilters}
        onClearFilters={() => {
          setFilterVehicleId('');
          setFilterDriverId('');
          setFilterStatus('all');
          const d = new Date();
          setFilterFrom(new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10));
          setFilterTo(new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().slice(0, 10));
        }}
        extraFilters={
          <>
            <select value={filterVehicleId} onChange={(e) => setFilterVehicleId(e.target.value)} className={selectClass}>
              <option value="">Todos os veículos</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</option>
              ))}
            </select>
            <select value={filterDriverId} onChange={(e) => setFilterDriverId(e.target.value)} className={selectClass}>
              <option value="">Todos os motoristas</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as StatusFilter)} className={selectClass}>
              <option value="all">Todos os status</option>
              <option value="planned">Planejada</option>
              <option value="in_progress">Em andamento</option>
              <option value="completed">Concluída</option>
              <option value="cancelled">Cancelada</option>
            </select>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard label="Total de Rotas" value={kpis.total} />
        <KpiCard label="Planejadas" value={kpis.planned} color="text-gray-700" />
        <KpiCard label="Em andamento" value={kpis.in_progress} color="text-blue-700" />
        <KpiCard label="Concluídas" value={kpis.completed} color="text-green-700" />
        <KpiCard label="Canceladas" value={kpis.cancelled} color="text-red-600" />
      </div>

      {/* Routes Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-600">Data planejada</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Rota</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Veículo</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600 hidden md:table-cell">Motorista</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Paradas</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-400">
                  <div className="inline-block w-6 h-6 border-2 border-gray-200 border-t-green-500 rounded-full animate-spin" />
                </td>
              </tr>
            ) : routes.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-400">
                  <MapPin className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>Nenhuma rota encontrada</p>
                </td>
              </tr>
            ) : (
              routes.map((route) => {
                const st = ROUTE_STATUS_MAP[route.status];
                const completedStops = route.stops.filter((s) => s.status === 'completed').length;
                return (
                  <tr
                    key={route.id}
                    className="border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                    onClick={() => setSelectedRoute(route)}
                  >
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {format(new Date(route.plannedDate), 'dd/MM/yyyy HH:mm')}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[160px] truncate">
                      {route.name}
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                      {route.vehicle ? (
                        <span className="flex items-center gap-1">
                          <Truck className="w-3.5 h-3.5 text-gray-400" />
                          {route.vehicle.plate}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 hidden md:table-cell">
                      {route.driver ? (
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-gray-400" />
                          {route.driver.name}
                        </span>
                      ) : <span className="text-gray-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {completedStops}/{route.stops.length}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${st.bg} ${st.text}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => { setEditingRoute(route); setIsFormOpen(true); }}
                          className="text-xs text-gray-500 hover:text-blue-600 px-2 py-1 rounded hover:bg-blue-50"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(route.id)}
                          className="text-xs text-gray-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50"
                        >
                          Excluir
                        </button>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Route Type Picker Modal */}
      {isTypePickerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40"
            onClick={() => setIsTypePickerOpen(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-1">Escolha um tipo</h2>
              <p className="text-sm text-gray-500 mb-6">Como você quer criar esta rota?</p>
              <div className="grid grid-cols-1 gap-3">
                {/* Atividades sem rota */}
                <button
                  type="button"
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors text-left group"
                  onClick={() => {
                    setIsTypePickerOpen(false);
                    toast('Em breve: vincular atividades sem rota.', { icon: '📋' });
                  }}
                >
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900 group-hover:text-blue-700">Atividades sem rota</p>
                    <p className="text-xs text-gray-500">Associe ordens de serviço e visitas a uma nova rota.</p>
                  </div>
                </button>

                {/* Rota manual */}
                <button
                  type="button"
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-green-400 hover:bg-green-50 transition-colors text-left group"
                  onClick={() => {
                    setIsTypePickerOpen(false);
                    setIsFormOpen(true);
                  }}
                >
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <RouteIcon className="w-5 h-5 text-green-600" />
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900 group-hover:text-green-700">Rota manual</p>
                    <p className="text-xs text-gray-500">Defina as paradas manualmente, na ordem que preferir.</p>
                  </div>
                </button>

                {/* Rota otimizada */}
                <button
                  type="button"
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-purple-400 hover:bg-purple-50 transition-colors text-left group"
                  onClick={() => {
                    setIsTypePickerOpen(false);
                    setIsWizardOpen(true);
                  }}
                >
                  <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-purple-600" />
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900 group-hover:text-purple-700">Rota otimizada</p>
                    <p className="text-xs text-gray-500">Use IA para ordenar paradas e minimizar distância.</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* AI Route Wizard */}
      {isWizardOpen && (
        <AIRouteWizard
          onClose={() => setIsWizardOpen(false)}
          onSaved={(route) => {
            setIsWizardOpen(false);
            setRoutes((prev) => [route, ...prev]);
            toast.success('Rota otimizada criada com sucesso.');
          }}
        />
      )}

      {/* Route Form */}
      <RouteForm
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingRoute(null); }}
        onSubmit={handleSubmit}
        vehicles={vehicles}
        drivers={drivers}
        initialRoute={editingRoute}
      />

      {/* Detail Panel */}
      {selectedRoute && createPortal(
        <>
          <div
            className="fixed inset-0 z-30 bg-black/10"
            onClick={() => setSelectedRoute(null)}
          />
          <RouteDetailPanel
            route={selectedRoute}
            onClose={() => setSelectedRoute(null)}
          />
        </>,
        document.body
      )}
    </div>
  );
};
