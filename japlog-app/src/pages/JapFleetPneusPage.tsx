import React, { useState, useEffect, useCallback } from 'react';
import { Plus, AlertTriangle, Package, CheckCircle2, TrendingUp, RefreshCw, Loader2 } from 'lucide-react';
import type { Tyre, TyreFormData, TyreDashboardKpis, Vehicle } from '@/types/vehicle';
import { tyresApi } from '@/services/vehicleApi';
import { useVehiclesCache } from '../hooks/useVehiclesCache';
import { TyreFormModal } from '@/components/tyres/TyreFormModal';
import { TyreDetailPanel } from '@/components/tyres/TyreDetailPanel';
import { TyreDiagram } from '@/components/tyres/TyreDiagram';
import { TyrePositionBadge, POSITION_LABELS } from '@/components/tyres/TyrePositionBadge';
import type { TyrePosition } from '@/types/vehicle';

interface JapFleetPneusPageProps {
  user: { id: string; name: string; role: string };
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'text-emerald-600',
  WORN: 'text-amber-600',
  RETIRED: 'text-zinc-500',
  STOCK: 'text-blue-500',
};

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Ativo',
  WORN: 'Desgastado',
  RETIRED: 'Aposentado',
  STOCK: 'Em estoque',
};

export function JapFleetPneusPage({ user }: JapFleetPneusPageProps) {
  const [activeTab, setActiveTab] = useState<'vehicles' | 'inventory' | 'alerts'>('inventory');
  const [tyres, setTyres] = useState<Tyre[]>([]);
  const [alertTyres, setAlertTyres] = useState<Tyre[]>([]);
  const [kpis, setKpis] = useState<TyreDashboardKpis | null>(null);
  const { vehicles } = useVehiclesCache({ limit: 200 });
  const [loading, setLoading] = useState(true);
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editTyre, setEditTyre] = useState<Tyre | null>(null);

  const canManage = user.role === 'admin' || user.role === 'superadmin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tyresRes, alertsRes, kpisRes] = await Promise.all([
        tyresApi.list({ limit: 200 }),
        tyresApi.getNeedingReplacement(),
        tyresApi.getDashboard(),
      ]);
      setTyres(tyresRes.data);
      setAlertTyres(alertsRes);
      setKpis(kpisRes);
    } catch (err) {
      console.error('Erro ao carregar pneus:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (data: TyreFormData, id?: string) => {
    if (id) {
      const updated = await tyresApi.update(id, data);
      setTyres((prev) => prev.map((t) => (t.id === id ? updated : t)));
      if (selectedTyre?.id === id) setSelectedTyre(updated);
    } else {
      const created = await tyresApi.create(data);
      if (data.vehicleId && data.position) {
        const vehicle = vehicles.find((v) => v.id === data.vehicleId);
        const mileageNow = vehicle ? Number(vehicle.currentMileage) : 0;
        const installed = await tyresApi.install(created.id, {
          vehicleId: data.vehicleId,
          position: data.position as TyrePosition,
          mileageNow,
        });
        setTyres((prev) => [...prev, installed]);
      } else {
        setTyres((prev) => [...prev, created]);
      }
    }
    await load();
  };

  const handleTyreUpdate = (updated: Tyre) => {
    setTyres((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setSelectedTyre(updated);
  };

  const handleEdit = (tyre: Tyre) => {
    setEditTyre(tyre);
    setFormOpen(true);
  };

  const vehiclesWithTyres = vehicles
    .map((v) => ({ vehicle: v, tyres: tyres.filter((t) => t.vehicleId === v.id && t.status !== 'RETIRED') }))
    .filter((vt) => vt.tyres.length > 0);

  const tabs = [
    { key: 'inventory' as const, label: 'Inventário' },
    { key: 'vehicles' as const, label: 'Por Veículo' },
    { key: 'alerts' as const, label: `Precisam Trocar${alertTyres.length > 0 ? ` (${alertTyres.length})` : ''}` },
  ];

  return (
    <div className="p-6 min-h-screen bg-zinc-50">
      <div className="flex items-center justify-end mb-6 gap-2">
        <button onClick={load} className="px-3 py-2 border border-zinc-300 rounded-lg bg-white text-zinc-700 text-[13px] flex items-center gap-1.5 hover:bg-zinc-50 transition-colors">
          <RefreshCw size={14} /> Atualizar
        </button>
        {canManage && (
          <button
            onClick={() => { setEditTyre(null); setFormOpen(true); }}
            className="px-4 py-2 bg-zinc-900 text-white rounded-lg text-[13px] font-semibold flex items-center gap-1.5 hover:bg-zinc-800 transition-colors"
          >
            <Plus size={16} /> Novo Pneu
          </button>
        )}
      </div>

      {kpis && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <KpiCard icon={<CheckCircle2 size={18} className="text-emerald-600" />} label="Pneus ativos" value={kpis.totalActive} bgClass="bg-emerald-50" />
          <KpiCard icon={<Package size={18} className="text-blue-500" />} label="Em estoque" value={kpis.totalStock} bgClass="bg-blue-50" />
          <KpiCard icon={<AlertTriangle size={18} className="text-red-600" />} label="Precisam trocar" value={kpis.totalNeedingReplacement} bgClass="bg-red-50" />
          <KpiCard icon={<TrendingUp size={18} className="text-violet-600" />} label="Vida média" value={kpis.avgKmPerTyre > 0 ? `${kpis.avgKmPerTyre.toLocaleString('pt-BR')} km` : '—'} bgClass="bg-violet-50" />
        </div>
      )}

      {alertTyres.length > 0 && activeTab !== 'alerts' && (
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className="w-full mb-4 px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-[13px] text-left hover:bg-red-100/60 transition-colors"
        >
          <AlertTriangle size={16} className="text-red-600 shrink-0" />
          <span className="text-red-700 font-medium">
            {alertTyres.length} pneu{alertTyres.length > 1 ? 's precisam' : ' precisa'} de atenção
          </span>
          <span className="text-red-500 ml-auto text-xs">Ver →</span>
        </button>
      )}

      <div className="flex gap-0 border-b border-zinc-200 mb-5">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm border-b-2 -mb-px transition-colors ${
              activeTab === tab.key
                ? 'font-semibold text-zinc-900 border-zinc-900'
                : 'font-normal text-zinc-500 border-transparent hover:text-zinc-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 size={28} className="text-zinc-400 animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === 'inventory' && (
            <div className="overflow-x-auto">
              <table className="w-full bg-white rounded-xl overflow-hidden shadow-card border-0">
                <thead>
                  <tr className="bg-zinc-50 border-b border-zinc-200">
                    {['Marca / Modelo', 'Tamanho', 'Status', 'Veículo', 'Posição', 'Km instal.', 'Sulco', 'Ações'].map((h) => (
                      <th key={h} className="px-3.5 py-2.5 text-xs font-semibold text-zinc-500 text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tyres.length === 0 && (
                    <tr><td colSpan={8} className="py-10 text-center text-zinc-400">Nenhum pneu cadastrado</td></tr>
                  )}
                  {tyres.map((t) => (
                    <tr key={t.id} className="border-b border-zinc-100 cursor-pointer hover:bg-zinc-50 transition-colors" onClick={() => setSelectedTyre(t)}>
                      <td className="px-3.5 py-2.5">
                        <div className="font-semibold text-sm">{t.brand}</div>
                        <div className="text-xs text-zinc-500">{t.model}</div>
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] text-zinc-700">{t.size}</td>
                      <td className="px-3.5 py-2.5">
                        <span className={`text-xs font-medium ${STATUS_COLORS[t.status] ?? 'text-zinc-700'}`}>
                          {STATUS_LABELS[t.status] ?? t.status}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] text-zinc-700">
                        {t.vehicle?.plate ?? '—'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {t.position ? <TyrePositionBadge position={t.position} short /> : <span className="text-zinc-400">—</span>}
                      </td>
                      <td className="px-3.5 py-2.5 text-[13px] text-zinc-700">
                        {t.mileageAtInstall != null ? `${Number(t.mileageAtInstall).toLocaleString('pt-BR')} km` : '—'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        {t.treadDepthMm != null ? (
                          <span className={`text-[13px] ${Number(t.treadDepthMm) <= 1.6 ? 'text-red-600 font-semibold' : 'text-zinc-700'}`}>
                            {Number(t.treadDepthMm).toFixed(1)} mm
                          </span>
                        ) : '—'}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedTyre(t); }}
                          className="text-xs text-zinc-500 hover:text-zinc-900 transition-colors"
                        >
                          Detalhes
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'vehicles' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {vehiclesWithTyres.length === 0 && (
                <p className="text-zinc-400 col-span-full text-center py-10">
                  Nenhum veículo com pneus cadastrados
                </p>
              )}
              {vehiclesWithTyres.map(({ vehicle, tyres: vt }) => (
                <div key={vehicle.id} className="bg-white rounded-xl p-4 shadow-card border-0">
                  <div className="font-semibold text-sm mb-1">{vehicle.plate}</div>
                  <div className="text-xs text-zinc-500 mb-3">{vehicle.brand} {vehicle.model}</div>
                  <TyreDiagram
                    tyres={vt}
                    onPositionClick={(pos, tyre) => { if (tyre) setSelectedTyre(tyre); }}
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'alerts' && (
            <div className="flex flex-col gap-2.5">
              {alertTyres.length === 0 && (
                <div className="text-center py-10 text-emerald-600">
                  <CheckCircle2 size={40} className="mx-auto mb-3" />
                  <p className="font-semibold">Todos os pneus estão dentro do limite!</p>
                </div>
              )}
              {alertTyres.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTyre(t)}
                  className="w-full text-left bg-white border border-red-200 rounded-xl px-4 py-3 flex items-center gap-3 hover:bg-red-50/30 transition-colors"
                >
                  <AlertTriangle size={18} className="text-red-600 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{t.brand} {t.model} {t.size}</div>
                    <div className="text-xs text-zinc-500">
                      {t.vehicle?.plate ?? 'Sem veículo'}
                      {t.position ? ` · ${POSITION_LABELS[t.position] ?? t.position}` : ''}
                      {t.treadDepthMm != null && Number(t.treadDepthMm) <= 1.6 ? ' · ⚠️ Sulco crítico' : ''}
                    </div>
                  </div>
                  <span className="text-xs text-red-600 font-medium shrink-0">Ver →</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <TyreFormModal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditTyre(null); }}
        onSubmit={handleCreate}
        initialTyre={editTyre}
        vehicles={vehicles}
      />

      {selectedTyre && (
        <TyreDetailPanel
          tyre={selectedTyre}
          onClose={() => setSelectedTyre(null)}
          onTyreUpdate={handleTyreUpdate}
          onEdit={handleEdit}
          vehicles={vehicles}
          canManage={canManage}
        />
      )}
    </div>
  );
}

function KpiCard({ icon, label, value, bgClass }: { icon: React.ReactNode; label: string; value: string | number; bgClass: string }) {
  return (
    <div className={`${bgClass} rounded-xl border-0 p-3.5`}>
      <div className="flex items-center gap-2 mb-1.5">
        {icon}
        <span className="text-xs text-zinc-500 font-medium">{label}</span>
      </div>
      <div className="text-xl font-bold text-zinc-900">{value}</div>
    </div>
  );
}
