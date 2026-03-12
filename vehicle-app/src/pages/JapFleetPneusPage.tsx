import React, { useState, useEffect, useCallback } from 'react';
import { Plus, AlertTriangle, Package, CheckCircle2, TrendingUp, RefreshCw, Loader2 } from 'lucide-react';
import type { Tyre, TyreFormData, TyreDashboardKpis, Vehicle } from '@/types/vehicle';
import { tyresApi, vehicleApi } from '@/services/vehicleApi';
import { TyreFormModal } from '@/components/tyres/TyreFormModal';
import { TyreDetailPanel } from '@/components/tyres/TyreDetailPanel';
import { TyreDiagram } from '@/components/tyres/TyreDiagram';
import { TyrePositionBadge } from '@/components/tyres/TyrePositionBadge';
import type { TyrePosition } from '@/types/vehicle';

interface JapFleetPneusPageProps {
  user: { id: string; name: string; role: string };
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: '#16a34a',
  WORN: '#d97706',
  RETIRED: '#6b7280',
  STOCK: '#3b82f6',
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
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTyre, setSelectedTyre] = useState<Tyre | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editTyre, setEditTyre] = useState<Tyre | null>(null);

  const canManage = user.role === 'admin' || user.role === 'superadmin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tyresRes, alertsRes, kpisRes, vehiclesRes] = await Promise.all([
        tyresApi.list({ limit: 200 }),
        tyresApi.getNeedingReplacement(),
        tyresApi.getDashboard(),
        vehicleApi.listVehicles({ limit: 200 }),
      ]);
      setTyres(tyresRes.data);
      setAlertTyres(alertsRes);
      setKpis(kpisRes);
      setVehicles(vehiclesRes);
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
      // If install now was requested, install after creation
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

  // Group tyres by vehicle for "Por Veículo" tab
  const vehiclesWithTyres = vehicles
    .map((v) => ({ vehicle: v, tyres: tyres.filter((t) => t.vehicleId === v.id && t.status !== 'RETIRED') }))
    .filter((vt) => vt.tyres.length > 0);

  return (
    <div style={{ padding: '24px', minHeight: '100vh', background: '#f9fafb' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>Controle de Pneus</h1>
          <p style={{ fontSize: 14, color: '#6b7280', margin: '4px 0 0' }}>Gestão do ciclo de vida dos pneus da frota</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={load} style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 8, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#374151' }}>
            <RefreshCw size={14} /> Atualizar
          </button>
          {canManage && (
            <button
              onClick={() => { setEditTyre(null); setFormOpen(true); }}
              style={{ padding: '8px 16px', background: '#1d4ed8', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600 }}
            >
              <Plus size={16} /> Novo Pneu
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      {kpis && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          <KpiCard icon={<CheckCircle2 size={18} color="#16a34a" />} label="Pneus ativos" value={kpis.totalActive} color="#f0fdf4" />
          <KpiCard icon={<Package size={18} color="#3b82f6" />} label="Em estoque" value={kpis.totalStock} color="#eff6ff" />
          <KpiCard icon={<AlertTriangle size={18} color="#dc2626" />} label="Precisam trocar" value={kpis.totalNeedingReplacement} color="#fef2f2" />
          <KpiCard icon={<TrendingUp size={18} color="#7c3aed" />} label="Vida média" value={kpis.avgKmPerTyre > 0 ? `${kpis.avgKmPerTyre.toLocaleString('pt-BR')} km` : '—'} color="#faf5ff" />
        </div>
      )}

      {/* Alert banner */}
      {alertTyres.length > 0 && activeTab !== 'alerts' && (
        <div
          onClick={() => setActiveTab('alerts')}
          style={{
            padding: '10px 14px', marginBottom: 16,
            background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10,
            display: 'flex', alignItems: 'center', gap: 8,
            cursor: 'pointer', fontSize: 13,
          }}
        >
          <AlertTriangle size={16} color="#dc2626" />
          <span style={{ color: '#b91c1c', fontWeight: 500 }}>
            {alertTyres.length} pneu{alertTyres.length > 1 ? 's precisam' : ' precisa'} de atenção
          </span>
          <span style={{ color: '#ef4444', marginLeft: 'auto', fontSize: 12 }}>Ver →</span>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20 }}>
        {(['inventory', 'vehicles', 'alerts'] as const).map((tab) => {
          const labels = { inventory: 'Inventário', vehicles: 'Por Veículo', alerts: `Precisam Trocar${alertTyres.length > 0 ? ` (${alertTyres.length})` : ''}` };
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '10px 16px', border: 'none', background: 'none',
                fontSize: 14, fontWeight: activeTab === tab ? 600 : 400,
                color: activeTab === tab ? '#1d4ed8' : '#6b7280',
                borderBottom: activeTab === tab ? '2px solid #1d4ed8' : '2px solid transparent',
                cursor: 'pointer', marginBottom: -1,
              }}
            >
              {labels[tab]}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <Loader2 size={28} color="#3b82f6" style={{ animation: 'spin 1s linear infinite' }} />
        </div>
      ) : (
        <>
          {/* Inventory tab */}
          {activeTab === 'inventory' && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: 10, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                <thead>
                  <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                    {['Marca / Modelo', 'Tamanho', 'Status', 'Veículo', 'Posição', 'Km instal.', 'Sulco', 'Ações'].map((h) => (
                      <th key={h} style={{ padding: '10px 14px', fontSize: 12, fontWeight: 600, color: '#374151', textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tyres.length === 0 && (
                    <tr><td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>Nenhum pneu cadastrado</td></tr>
                  )}
                  {tyres.map((t) => (
                    <tr key={t.id} style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer' }} onClick={() => setSelectedTyre(t)}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{t.brand}</div>
                        <div style={{ fontSize: 12, color: '#6b7280' }}>{t.model}</div>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>{t.size}</td>
                      <td style={{ padding: '10px 14px' }}>
                        <span style={{ fontSize: 12, fontWeight: 500, color: STATUS_COLORS[t.status] ?? '#374151' }}>
                          {STATUS_LABELS[t.status] ?? t.status}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>
                        {t.vehicle?.plate ?? '—'}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {t.position ? <TyrePositionBadge position={t.position} short /> : <span style={{ color: '#9ca3af' }}>—</span>}
                      </td>
                      <td style={{ padding: '10px 14px', fontSize: 13, color: '#374151' }}>
                        {t.mileageAtInstall != null ? `${Number(t.mileageAtInstall).toLocaleString('pt-BR')} km` : '—'}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        {t.treadDepthMm != null ? (
                          <span style={{ fontSize: 13, color: Number(t.treadDepthMm) <= 1.6 ? '#dc2626' : '#374151', fontWeight: Number(t.treadDepthMm) <= 1.6 ? 600 : 400 }}>
                            {Number(t.treadDepthMm).toFixed(1)} mm
                          </span>
                        ) : '—'}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedTyre(t); }}
                          style={{ fontSize: 12, color: '#3b82f6', border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}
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

          {/* Per vehicle tab */}
          {activeTab === 'vehicles' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
              {vehiclesWithTyres.length === 0 && (
                <p style={{ color: '#9ca3af', gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
                  Nenhum veículo com pneus cadastrados
                </p>
              )}
              {vehiclesWithTyres.map(({ vehicle, tyres: vt }) => (
                <div key={vehicle.id} style={{ background: 'white', borderRadius: 12, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{vehicle.plate}</div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 12 }}>{vehicle.brand} {vehicle.model}</div>
                  <TyreDiagram
                    tyres={vt}
                    onPositionClick={(pos, tyre) => { if (tyre) setSelectedTyre(tyre); }}
                  />
                </div>
              ))}
            </div>
          )}

          {/* Needs replacement tab */}
          {activeTab === 'alerts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alertTyres.length === 0 && (
                <div style={{ textAlign: 'center', padding: 40, color: '#16a34a' }}>
                  <CheckCircle2 size={40} style={{ margin: '0 auto 12px' }} />
                  <p style={{ fontWeight: 600 }}>Todos os pneus estão dentro do limite!</p>
                </div>
              )}
              {alertTyres.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setSelectedTyre(t)}
                  style={{ background: 'white', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}
                >
                  <AlertTriangle size={18} color="#dc2626" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{t.brand} {t.model} {t.size}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {t.vehicle?.plate ?? 'Sem veículo'}
                      {t.position ? ` · ${t.position}` : ''}
                      {t.treadDepthMm != null && Number(t.treadDepthMm) <= 1.6 ? ' · ⚠️ Sulco crítico' : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: 12, color: '#dc2626', fontWeight: 500 }}>Ver →</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals */}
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
          hasDualRear={selectedTyre.vehicleId != null && tyres.some(
            (t) => t.vehicleId === selectedTyre.vehicleId && (
              t.position === 'REAR_LEFT_OUTER' || t.position === 'REAR_LEFT_INNER' ||
              t.position === 'REAR_RIGHT_OUTER' || t.position === 'REAR_RIGHT_INNER'
            )
          )}
        />
      )}
    </div>
  );
}

// Small KPI card helper
function KpiCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  return (
    <div style={{ background: color, border: '1px solid #e5e7eb', borderRadius: 10, padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        {icon}
        <span style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{value}</div>
    </div>
  );
}
