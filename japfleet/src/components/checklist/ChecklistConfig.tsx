import React, { useState, useEffect, useCallback } from 'react';
import { FileText, Users, ClipboardList, User, Plus, Pencil, Trash2, Car } from 'lucide-react';
import { ChecklistTemplateEditor } from './ChecklistTemplateEditor';
import { GroupManager } from '../groups/GroupManager';
import { ChecklistAssignmentPanel } from './ChecklistAssignmentPanel';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import { vehicleApi } from '../../services/vehicleApi';
import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import type { Driver, Vehicle, VehicleDriver } from '../../types/vehicle';

interface JapHubUser { id: string; name: string; email: string; }

type ConfigTab = 'templates' | 'grupos' | 'designacoes' | 'motoristas';

const TABS: { id: ConfigTab; label: string; icon: React.ElementType }[] = [
  { id: 'templates', label: 'Templates', icon: FileText },
  { id: 'grupos', label: 'Grupos', icon: Users },
  { id: 'designacoes', label: 'Designações', icon: ClipboardList },
  { id: 'motoristas', label: 'Motoristas', icon: User },
];

export const ChecklistConfig: React.FC = () => {
  const [tab, setTab] = useState<ConfigTab>('templates');

  return (
    <div className="space-y-4">
      <div className="border-b border-neutral-200">
        <div className="flex gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-zinc-900 text-zinc-900'
                    : 'border-transparent text-zinc-500 hover:text-zinc-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
      {tab === 'templates' && <ChecklistTemplateEditor />}
      {tab === 'grupos' && <GroupManager />}
      {tab === 'designacoes' && <ChecklistAssignmentPanel />}
      {tab === 'motoristas' && <MotoristasTab />}
    </div>
  );
};

const DRIVER_FORM_DEFAULT = {
  name: '',
  phone: '',
  document: '',
  state: '',
  city: '',
  userId: '',
};

function MotoristasTab() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleDrivers, setVehicleDrivers] = useState<VehicleDriver[]>([]);
  const [users, setUsers] = useState<JapHubUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [form, setForm] = useState(DRIVER_FORM_DEFAULT);
  const [submitting, setSubmitting] = useState(false);
  const [linkModalDriver, setLinkModalDriver] = useState<Driver | null>(null);
  const [linkVehicleId, setLinkVehicleId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const token = getToken();
      const headers: HeadersInit | undefined = token
        ? { Authorization: `Bearer ${token}` }
        : undefined;
      const [d, v, vd, usersRes] = await Promise.all([
        vehicleApi.listDrivers(),
        vehicleApi.listVehicles({ limit: 500 }).then((list) => list ?? []),
        vehicleApi.listVehicleDrivers().then((list) => list ?? []),
        fetch(apiUrl.build('/api/users'), { headers })
          .then((r) => r.json())
          .then((j: { success: boolean; data?: JapHubUser[] }) => j.data ?? [])
          .catch(() => [] as JapHubUser[]),
      ]);
      setDrivers(d);
      setVehicles(Array.isArray(v) ? v : []);
      setVehicleDrivers(Array.isArray(vd) ? vd : []);
      setUsers(Array.isArray(usersRes) ? usersRes : []);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingDriver(null);
    setForm(DRIVER_FORM_DEFAULT);
    setModalOpen(true);
  };

  const openEdit = (d: Driver) => {
    setEditingDriver(d);
    setForm({
      name: d.name,
      phone: d.phone ?? '',
      document: d.document ?? '',
      state: d.state ?? '',
      city: d.city ?? '',
      userId: d.userId ?? '',
    });
    setModalOpen(true);
  };

  const handleSaveDriver = async () => {
    const name = form.name.trim();
    if (!name) {
      toast.error('Nome é obrigatório');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name,
        phone: form.phone.trim() || null,
        document: form.document.trim() || null,
        state: form.state.trim() || null,
        city: form.city.trim() || null,
        userId: form.userId || null,
      };
      if (editingDriver) {
        await vehicleApi.updateDriver(editingDriver.id, payload);
        toast.success('Motorista atualizado');
      } else {
        await vehicleApi.createDriver(payload);
        toast.success('Motorista criado');
      }
      setModalOpen(false);
      load();
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao salvar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDriver = async (d: Driver) => {
    if (!window.confirm(`Excluir motorista "${d.name}"?`)) return;
    try {
      await vehicleApi.deleteDriver(d.id);
      toast.success('Motorista excluído');
      load();
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir');
    }
  };

  const handleLinkVehicle = async () => {
    if (!linkModalDriver || !linkVehicleId) return;
    try {
      await vehicleApi.createVehicleDriver(linkVehicleId, linkModalDriver.id);
      toast.success('Veículo vinculado');
      setLinkModalDriver(null);
      setLinkVehicleId('');
      load();
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao vincular');
    }
  };

  const handleUnlinkVehicle = async (vd: VehicleDriver) => {
    if (!window.confirm('Remover vínculo deste veículo?')) return;
    try {
      await vehicleApi.deleteVehicleDriver(vd.id);
      toast.success('Vínculo removido');
      load();
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao remover');
    }
  };

  const getDriversVehicles = (driverId: string) =>
    vehicleDrivers.filter((vd) => vd.driverId === driverId);

  if (loading) return <p className="text-sm text-neutral-500">Carregando motoristas...</p>;

  return (
    <div className="space-y-4">
      <Card
        title="Motoristas"
        headerAction={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1 inline" /> Novo motorista
          </Button>
        }
      >
        <div className="p-4">
          {drivers.length === 0 ? (
            <p className="text-sm text-neutral-500">Nenhum motorista. Crie um para vincular a veículos e designações.</p>
          ) : (
            <ul className="divide-y divide-neutral-100 space-y-0">
              {drivers.map((d) => {
                const linked = getDriversVehicles(d.id);
                return (
                  <li key={d.id} className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{d.name}</span>
                      <span className="text-xs text-neutral-500">
                        {[d.phone, d.document, d.city ? `${d.city}${d.state ? `/${d.state}` : ''}` : ''].filter(Boolean).join(' · ')}
                      </span>
                      {d.userId && (
                        <span className="text-xs bg-green-50 text-green-700 px-1.5 py-0.5 rounded">
                          {users.find((u) => u.id === d.userId)?.name ?? 'JapHub vinculado'}
                        </span>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        <Button variant="outline" size="sm" onClick={() => openEdit(d)}>
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setLinkModalDriver(d)} title="Vincular a veículo">
                          <Car className="h-3 w-3" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleDeleteDriver(d)} className="text-red-600">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    {linked.length > 0 && (
                      <div className="mt-2 pl-2 border-l-2 border-neutral-100 text-sm">
                        <span className="text-neutral-500">Veículos: </span>
                        {linked.map((vd) => (
                          <span key={vd.id} className="inline-flex items-center gap-1 mr-2">
                            {vd.vehicle?.plate ?? vd.vehicleId}
                            <button
                              type="button"
                              onClick={() => handleUnlinkVehicle(vd)}
                              className="text-red-500 hover:underline"
                            >
                              remover
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md mx-4">
            <h3 className="font-semibold text-lg mb-4">{editingDriver ? 'Editar motorista' : 'Novo motorista'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                  placeholder="Nome completo"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Telefone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Documento</label>
                <input
                  type="text"
                  value={form.document}
                  onChange={(e) => setForm((f) => ({ ...f, document: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Estado</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Cidade</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Conta JapHub</label>
                <select
                  value={form.userId}
                  onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))}
                  className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
                >
                  <option value="">— Sem vínculo —</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))}
                </select>
                <p className="text-xs text-neutral-400 mt-1">Vincula o motorista a uma conta para receber notificações</p>
              </div>
            </div>
            <div className="flex gap-2 mt-6 justify-end">
              <Button variant="outline" onClick={() => setModalOpen(false)}>Cancelar</Button>
              <Button onClick={handleSaveDriver} disabled={submitting || !form.name.trim()}>Salvar</Button>
            </div>
          </div>
        </div>
      )}

      {linkModalDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-md mx-4">
            <h3 className="font-semibold text-lg mb-4">Vincular veículo a {linkModalDriver.name}</h3>
            <div className="space-y-3">
              <label className="block text-sm font-medium text-neutral-700">Veículo</label>
              <select
                value={linkVehicleId}
                onChange={(e) => setLinkVehicleId(e.target.value)}
                className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
              >
                <option value="">Selecione...</option>
                {vehicles
                  .filter((v) => !vehicleDrivers.some((vd) => vd.driverId === linkModalDriver.id && vd.vehicleId === v.id))
                  .map((v) => (
                    <option key={v.id} value={v.id}>{v.plate} – {v.brand} {v.model}</option>
                  ))}
              </select>
              {vehicles.filter((v) => !vehicleDrivers.some((vd) => vd.driverId === linkModalDriver.id && vd.vehicleId === v.id)).length === 0 && (
                <p className="text-sm text-neutral-500">Todos os veículos já estão vinculados a este motorista.</p>
              )}
            </div>
            <div className="flex gap-2 mt-6 justify-end">
              <Button variant="outline" onClick={() => { setLinkModalDriver(null); setLinkVehicleId(''); }}>Cancelar</Button>
              <Button onClick={handleLinkVehicle} disabled={!linkVehicleId}>Vincular</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
