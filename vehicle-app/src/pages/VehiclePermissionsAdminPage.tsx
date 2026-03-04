import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, User, Check, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiUrl, getToken } from '@japhub/shared';
import type { VehiclePermissionData } from '../hooks/useVehiclePermissions';

type VehicleProfile = 'motorista' | 'mecanico' | 'gestor' | 'admin';

interface UserWithPerms {
  id: string;
  name: string;
  email: string;
  role: string;
  vehiclePermission: VehiclePermissionData | null;
}

const PROFILES: { value: VehicleProfile; label: string; description: string }[] = [
  { value: 'motorista', label: 'Motorista', description: 'Checklist próprio + Mapa' },
  { value: 'mecanico', label: 'Mecânico', description: 'Manutenções + Frota (leitura)' },
  { value: 'gestor', label: 'Gestor de Frota', description: 'Frota, manutenção, combustível, relatórios, checklist' },
  { value: 'admin', label: 'Admin JapFleet', description: 'Acesso total + Permissões' },
];

const FLAG_LABELS: { key: keyof VehiclePermissionData; label: string }[] = [
  { key: 'canViewFleet', label: 'Ver frota' },
  { key: 'canEditFleet', label: 'Editar frota' },
  { key: 'canViewMaintenance', label: 'Ver manutenções' },
  { key: 'canManageMaintenance', label: 'Gerenciar manutenções' },
  { key: 'canViewFuel', label: 'Ver combustível' },
  { key: 'canManageFuel', label: 'Gerenciar combustível' },
  { key: 'canViewReports', label: 'Ver relatórios' },
  { key: 'canAccessChecklist', label: 'Acessar checklist' },
  { key: 'canViewAllChecklists', label: 'Ver todos os checklists' },
  { key: 'canManageChecklist', label: 'Gerenciar checklist' },
  { key: 'canAccessMap', label: 'Acessar mapa' },
  { key: 'canManageSettings', label: 'Gerenciar permissões' },
];

const authHeaders = () => ({ Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

export const VehiclePermissionsAdminPage: React.FC = () => {
  const [users, setUsers] = useState<UserWithPerms[]>([]);
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState<UserWithPerms | null>(null);
  const [saving, setSaving] = useState(false);
  const [overrides, setOverrides] = useState<Partial<Record<keyof VehiclePermissionData, boolean>>>({});
  const [selectedProfile, setSelectedProfile] = useState<VehicleProfile>('gestor');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl.build('/api/vehicle-permissions'), { headers: authHeaders() });
      const json = await res.json() as { success: boolean; data: UserWithPerms[] };
      setUsers(json.data ?? []);
    } catch {
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const openEdit = (user: UserWithPerms) => {
    setEditUser(user);
    setSelectedProfile((user.vehiclePermission?.vehicleProfile as VehicleProfile) ?? 'gestor');
    setOverrides({});
  };

  const applyProfile = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const res = await fetch(apiUrl.build(`/api/vehicle-permissions/${editUser.id}/profile`), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ profile: selectedProfile, overrides }),
      });
      if (!res.ok) throw new Error('Erro ao aplicar perfil');
      toast.success('Perfil aplicado com sucesso');
      setEditUser(null);
      loadUsers();
    } catch (e: any) {
      toast.error(e.message ?? 'Erro');
    } finally {
      setSaving(false);
    }
  };

  const toggleOverride = (key: keyof VehiclePermissionData, currentValue: boolean) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (next[key] === undefined) {
        // Start override with opposite of current profile value
        next[key] = !currentValue;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const profileFlagPreview = (profile: VehicleProfile): Record<string, boolean> => {
    const base: Record<string, boolean> = {
      canViewFleet: false, canEditFleet: false, canViewMaintenance: false, canManageMaintenance: false,
      canViewFuel: false, canManageFuel: false, canViewReports: false, canAccessChecklist: true,
      canViewAllChecklists: false, canManageChecklist: false, canAccessMap: false, canManageSettings: false,
    };
    if (profile === 'motorista') {
      base['canAccessMap'] = true;
    } else if (profile === 'mecanico') {
      base['canViewFleet'] = true; base['canViewMaintenance'] = true; base['canManageMaintenance'] = true;
    } else if (profile === 'gestor') {
      Object.keys(base).forEach((k) => { base[k] = k !== 'canManageSettings'; });
      base['canManageSettings'] = false;
    } else if (profile === 'admin') {
      Object.keys(base).forEach((k) => { base[k] = true; });
    }
    return base;
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-6 w-6 text-japhub-gray-dark" />
        <div>
          <h1 className="text-xl font-semibold text-japhub-black">Permissões JapFleet</h1>
          <p className="text-sm text-japhub-gray-medium">Gerencie o nível de acesso de cada usuário ao módulo</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-japhub-gray-medium" />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-japhub-gray-medium">Usuário</th>
                <th className="text-left px-4 py-3 font-medium text-japhub-gray-medium">Perfil</th>
                <th className="text-left px-4 py-3 font-medium text-japhub-gray-medium hidden md:table-cell">Acesso chave</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => {
                const profile = u.vehiclePermission?.vehicleProfile ?? 'gestor';
                const profileInfo = PROFILES.find((p) => p.value === profile);
                return (
                  <tr key={u.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-japhub-gray-dark text-white flex items-center justify-center text-xs font-medium">
                          <User className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <div className="font-medium text-japhub-black">{u.name}</div>
                          <div className="text-xs text-japhub-gray-medium">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-japhub-gray-dark">
                        {profileInfo?.label ?? profile}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {FLAG_LABELS.slice(0, 4).map(({ key, label }) => {
                          const hasAccess = u.vehiclePermission ? Boolean((u.vehiclePermission as any)[key]) : true;
                          return (
                            <span
                              key={key}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs ${
                                hasAccess ? 'bg-green-50 text-green-700' : 'bg-neutral-100 text-neutral-400'
                              }`}
                            >
                              {hasAccess ? <Check className="h-2.5 w-2.5" /> : <X className="h-2.5 w-2.5" />}
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => openEdit(u)}
                        className="text-xs font-medium text-japhub-gray-dark hover:underline"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-neutral-200">
              <div>
                <h2 className="font-semibold text-japhub-black">{editUser.name}</h2>
                <p className="text-xs text-japhub-gray-medium">{editUser.email}</p>
              </div>
              <button onClick={() => setEditUser(null)} className="p-1.5 rounded-lg hover:bg-neutral-100">
                <X className="h-4 w-4 text-japhub-gray-medium" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* Profile selector */}
              <div>
                <p className="text-sm font-medium text-japhub-black mb-2">Perfil</p>
                <div className="grid grid-cols-2 gap-2">
                  {PROFILES.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => { setSelectedProfile(p.value); setOverrides({}); }}
                      className={`text-left p-3 rounded-xl border-2 transition-colors ${
                        selectedProfile === p.value
                          ? 'border-japhub-gray-dark bg-neutral-50'
                          : 'border-neutral-200 hover:border-neutral-300'
                      }`}
                    >
                      <div className="font-medium text-sm text-japhub-black">{p.label}</div>
                      <div className="text-xs text-japhub-gray-medium mt-0.5">{p.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Permission overrides */}
              <div>
                <p className="text-sm font-medium text-japhub-black mb-2 flex items-center gap-2">
                  Overrides
                  <span className="text-xs font-normal text-japhub-gray-medium">(clique para sobrescrever o perfil)</span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {FLAG_LABELS.map(({ key, label }) => {
                    const profileValue = Boolean(profileFlagPreview(selectedProfile)[key]);
                    const overrideValue = overrides[key];
                    const effective = overrideValue !== undefined ? overrideValue : profileValue;
                    const isOverridden = overrideValue !== undefined;
                    return (
                      <button
                        key={key}
                        onClick={() => toggleOverride(key, profileValue)}
                        className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                          isOverridden
                            ? 'border-amber-400 bg-amber-50'
                            : effective
                            ? 'border-green-200 bg-green-50'
                            : 'border-neutral-200 bg-neutral-50'
                        }`}
                      >
                        <span className={effective ? 'text-japhub-black' : 'text-neutral-400'}>{label}</span>
                        {effective ? (
                          <Check className="h-3 w-3 text-green-600" />
                        ) : (
                          <X className="h-3 w-3 text-neutral-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-neutral-200 flex gap-3 justify-end">
              <button
                onClick={() => setEditUser(null)}
                className="px-4 py-2 text-sm rounded-xl border border-neutral-200 hover:bg-neutral-50"
              >
                Cancelar
              </button>
              <button
                onClick={applyProfile}
                disabled={saving}
                className="px-4 py-2 text-sm rounded-xl bg-japhub-gray-dark text-white hover:bg-japhub-black disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
