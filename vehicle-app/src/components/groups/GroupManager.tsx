import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import type { ChecklistGroup, Vehicle, Driver } from '../../types/vehicle';
import { vehicleApi } from '../../services/vehicleApi';

const GROUP_TYPES: { value: string; label: string }[] = [
  { value: 'CUSTOM', label: 'Customizado' },
  { value: 'DRIVER', label: 'Motoristas' },
  { value: 'REGION', label: 'Região' },
  { value: 'VEHICLE_TYPE', label: 'Tipo de veículo' },
];

export function GroupManager() {
  const [groups, setGroups] = useState<ChecklistGroup[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<ChecklistGroup | null>(null);
  const [groupDetail, setGroupDetail] = useState<{ vehicles: { vehicle: Vehicle }[]; drivers: { driver: Driver }[] } | null>(null);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('CUSTOM');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [g, v, d] = await Promise.all([
        vehicleApi.listGroups(),
        vehicleApi.listVehicles({ limit: 500 }),
        vehicleApi.listDrivers(),
      ]);
      setGroups(g);
      setVehicles(v);
      setDrivers(d);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedGroup) {
      setGroupDetail(null);
      return;
    }
    vehicleApi.getGroup(selectedGroup.id).then((data) => {
      if (data && 'vehicleGroups' in data && 'driverGroups' in data)
        setGroupDetail({
          vehicles: (data as { vehicleGroups: { vehicle: Vehicle }[] }).vehicleGroups,
          drivers: (data as { driverGroups: { driver: Driver }[] }).driverGroups,
        });
      else setGroupDetail(null);
    }).catch(() => setGroupDetail(null));
  }, [selectedGroup?.id]);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      await vehicleApi.createGroup({ name, type: newType as ChecklistGroup['type'] });
      setNewName('');
      load();
      toast.success('Grupo criado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao criar grupo');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este grupo?')) return;
    try {
      await vehicleApi.deleteGroup(id);
      if (selectedGroup?.id === id) setSelectedGroup(null);
      load();
      toast.success('Grupo excluído');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir');
    }
  };

  const handleAddVehicle = async (groupId: string, vehicleId: string) => {
    try {
      await vehicleApi.addVehicleToGroup(groupId, vehicleId);
      if (selectedGroup?.id === groupId) {
        const data = await vehicleApi.getGroup(groupId);
        if (data && 'vehicleGroups' in data)
          setGroupDetail((prev) => ({
            ...prev!,
            vehicles: (data as { vehicleGroups: { vehicle: Vehicle }[] }).vehicleGroups,
          }));
      }
      toast.success('Veículo adicionado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao adicionar');
    }
  };

  const handleRemoveVehicle = async (groupId: string, vehicleId: string) => {
    try {
      await vehicleApi.removeVehicleFromGroup(groupId, vehicleId);
      if (selectedGroup?.id === groupId) {
        const data = await vehicleApi.getGroup(groupId);
        if (data && 'vehicleGroups' in data)
          setGroupDetail((prev) => ({
            ...prev!,
            vehicles: (data as { vehicleGroups: { vehicle: Vehicle }[] }).vehicleGroups,
          }));
      }
      toast.success('Veículo removido');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao remover');
    }
  };

  const handleAddDriver = async (groupId: string, driverId: string) => {
    try {
      await vehicleApi.addDriverToGroup(groupId, driverId);
      if (selectedGroup?.id === groupId) {
        const data = await vehicleApi.getGroup(groupId);
        if (data && 'driverGroups' in data)
          setGroupDetail((prev) => ({
            ...prev!,
            drivers: (data as { driverGroups: { driver: Driver }[] }).driverGroups,
          }));
      }
      toast.success('Motorista adicionado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao adicionar');
    }
  };

  const handleRemoveDriver = async (groupId: string, driverId: string) => {
    try {
      await vehicleApi.removeDriverFromGroup(groupId, driverId);
      if (selectedGroup?.id === groupId) {
        const data = await vehicleApi.getGroup(groupId);
        if (data && 'driverGroups' in data)
          setGroupDetail((prev) => ({
            ...prev!,
            drivers: (data as { driverGroups: { driver: Driver }[] }).driverGroups,
          }));
      }
      toast.success('Motorista removido');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao remover');
    }
  };

  if (loading) return <p className="text-sm text-neutral-500">Carregando grupos...</p>;

  return (
    <div className="space-y-4">
      <Card title="Grupos" icon={Users}>
        <div className="p-4 space-y-3">
          <div className="flex gap-2 flex-wrap">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nome do grupo"
              className="flex-1 min-w-[120px] rounded-lg border border-neutral-200 px-3 py-2 text-sm"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="rounded-lg border border-neutral-200 px-3 py-2 text-sm"
            >
              {GROUP_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
            <Button onClick={handleCreate} disabled={creating || !newName.trim()}>
              <Plus className="h-4 w-4 mr-1 inline" /> Criar
            </Button>
          </div>
          <ul className="divide-y divide-neutral-100">
            {groups.map((g) => (
              <li key={g.id} className="flex items-center justify-between py-2">
                <button
                  type="button"
                  onClick={() => setSelectedGroup(selectedGroup?.id === g.id ? null : g)}
                  className="text-left font-medium text-neutral-900"
                >
                  {g.name}
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-neutral-500">
                    {g._count?.vehicleGroups ?? 0} veíc. · {g._count?.driverGroups ?? 0} mot.
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(g.id)} aria-label="Excluir">
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      {selectedGroup && groupDetail && (
        <Card title={`Membros: ${selectedGroup.name}`}>
          <div className="p-4 space-y-4">
            <div>
              <h4 className="text-sm font-medium text-neutral-700 mb-2">Veículos</h4>
              <ul className="space-y-1">
                {groupDetail.vehicles.map((vg) => (
                  <li key={vg.vehicle.id} className="flex justify-between items-center text-sm">
                    <span>{vg.vehicle.plate} – {vg.vehicle.brand} {vg.vehicle.model}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveVehicle(selectedGroup.id, vg.vehicle.id)}
                    >
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
              <select
                className="mt-2 w-full max-w-xs rounded border border-neutral-200 px-2 py-1 text-sm"
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) handleAddVehicle(selectedGroup.id, id);
                  e.target.value = '';
                }}
              >
                <option value="">Adicionar veículo...</option>
                {vehicles
                  .filter((v) => !groupDetail.vehicles.some((vg) => vg.vehicle.id === v.id))
                  .map((v) => (
                    <option key={v.id} value={v.id}>{v.plate} – {v.brand} {v.model}</option>
                  ))}
              </select>
            </div>
            <div>
              <h4 className="text-sm font-medium text-neutral-700 mb-2">Motoristas</h4>
              <ul className="space-y-1">
                {groupDetail.drivers.map((dg) => (
                  <li key={dg.driver.id} className="flex justify-between items-center text-sm">
                    <span>{dg.driver.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveDriver(selectedGroup.id, dg.driver.id)}
                    >
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
              <select
                className="mt-2 w-full max-w-xs rounded border border-neutral-200 px-2 py-1 text-sm"
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) handleAddDriver(selectedGroup.id, id);
                  e.target.value = '';
                }}
              >
                <option value="">Adicionar motorista...</option>
                {drivers
                  .filter((d) => !groupDetail.drivers.some((dg) => dg.driver.id === d.id))
                  .map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
              </select>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
