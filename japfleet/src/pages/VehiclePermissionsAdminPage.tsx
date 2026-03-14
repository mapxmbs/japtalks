import React, { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, User, Check, X, Loader2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiUrl, getToken } from '@japhub/shared';
import type { VehiclePermissionData } from '../hooks/useVehiclePermissions';
import { PERMISSION_KEY_TO_FLAG } from '../utils/permissionKeysToFlags';
import { startImpersonation, isImpersonating } from '../components/layout/ImpersonationBanner';

type VehicleProfile = 'motorista' | 'mecanico' | 'gestor' | 'admin' | 'personalizado';

interface PermissionDefinition {
  key: string;
  module: string;
  section: string;
  action: string;
  description?: string;
}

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
  { value: 'personalizado', label: 'Personalizado', description: 'Defina cada permissão manualmente (sem perfil base)' },
];

const authHeaders = () => ({ Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

function groupDefinitionsBySection(defs: PermissionDefinition[]): Map<string, PermissionDefinition[]> {
  const map = new Map<string, PermissionDefinition[]>();
  for (const d of defs) {
    const list = map.get(d.section) ?? [];
    list.push(d);
    map.set(d.section, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.action.localeCompare(b.action));
  }
  return map;
}

export const VehiclePermissionsAdminPage: React.FC = () => {
  const [definitions, setDefinitions] = useState<PermissionDefinition[]>([]);
  const [users, setUsers] = useState<UserWithPerms[]>([]);
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState<UserWithPerms | null>(null);
  const [editUserPerms, setEditUserPerms] = useState<VehiclePermissionData & { effectiveByKey?: Record<string, boolean> } | null>(null);
  const [saving, setSaving] = useState(false);
  const [overrides, setOverrides] = useState<Partial<Record<keyof VehiclePermissionData, boolean>>>({});
  const [overridesByKey, setOverridesByKey] = useState<Record<string, boolean>>({});
  const [selectedProfile, setSelectedProfile] = useState<VehicleProfile>('gestor');

  const loadDefinitions = useCallback(async () => {
    try {
      const res = await fetch(apiUrl.build('/api/vehicle-permissions/definitions'), { headers: authHeaders() });
      const json = await res.json() as { success: boolean; data: PermissionDefinition[] };
      setDefinitions(json.data ?? []);
    } catch {
      toast.error('Erro ao carregar catálogo de permissões');
    }
  }, []);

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

  useEffect(() => {
    loadDefinitions();
  }, [loadDefinitions]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openEdit = (user: UserWithPerms) => {
    setEditUser(user);
    const profile = (user.vehiclePermission?.vehicleProfile ?? 'gestor') as VehicleProfile;
    setSelectedProfile(profile);
    setOverrides({});
    setOverridesByKey({});
    setEditUserPerms(null);
  };

  useEffect(() => {
    if (!editUser) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl.build(`/api/vehicle-permissions/${editUser.id}`), { headers: authHeaders() });
        const json = await res.json() as { success: boolean; data: VehiclePermissionData & { effectiveByKey?: Record<string, boolean> } };
        if (!cancelled && json.data) {
          setEditUserPerms(json.data);
          const isPersonalizado = editUser.vehiclePermission?.vehicleProfile === 'personalizado';
          if (isPersonalizado) {
            if (json.data.effectiveByKey) {
              setOverridesByKey(json.data.effectiveByKey);
            } else {
              // Fallback: derivar effectiveByKey das flags usando PERMISSION_KEY_TO_FLAG
              const derived: Record<string, boolean> = {};
              for (const [key, flag] of Object.entries(PERMISSION_KEY_TO_FLAG)) {
                derived[key] = Boolean(json.data[flag]);
              }
              setOverridesByKey(derived);
            }
          }
        }
      } catch {
        if (!cancelled) toast.error('Erro ao carregar permissões do usuário');
      }
    })();
    return () => { cancelled = true; };
  }, [editUser?.id]);

  const profileFlagPreview = (profile: VehicleProfile): Record<string, boolean> => {
    const base: Record<string, boolean> = {
      canViewFleet: false, canEditFleet: false, canViewMaintenance: false, canManageMaintenance: false,
      canViewFuel: false, canManageFuel: false, canViewReports: false, canAccessChecklist: true,
      canPerformChecklist: false, canViewChecklistHistory: false,
      canViewAllChecklists: false, canManageChecklist: false, canAccessMap: false, canManageSettings: false,
      canViewDashboard: true, canViewAlerts: false, canManageAlerts: false, canViewAudit: false,
      canViewRoutes: false, canManageRoutes: false,
    };
    if (profile === 'motorista') {
      base['canAccessMap'] = true;
      base['canPerformChecklist'] = true;
      base['canViewChecklistHistory'] = true;
    } else if (profile === 'mecanico') {
      base['canViewFleet'] = true; base['canViewMaintenance'] = true; base['canManageMaintenance'] = true;
      base['canViewAlerts'] = true;
      base['canPerformChecklist'] = true;
      base['canViewChecklistHistory'] = true;
    } else if (profile === 'gestor') {
      Object.keys(base).forEach((k) => {
        base[k] = k !== 'canManageSettings' && k !== 'canViewAudit';
      });
      base['canManageSettings'] = false;
      base['canViewAudit'] = false;
    } else if (profile === 'admin') {
      Object.keys(base).forEach((k) => { base[k] = true; });
    }
    // personalizado: base toda false; só a matriz (overrides) define
    return base;
  };

  const getEffectiveForFlag = (flag: keyof VehiclePermissionData): boolean => {
    const profileBase = profileFlagPreview(selectedProfile)[flag];
    return overrides[flag] !== undefined ? overrides[flag]! : profileBase;
  };

  const toggleOverrideForFlag = (flag: keyof VehiclePermissionData) => {
    const current = getEffectiveForFlag(flag);
    setOverrides((prev) => {
      const next = { ...prev };
      if (next[flag] === undefined) next[flag] = !current;
      else delete next[flag];
      return next;
    });
  };

  const getEffectiveForKey = (key: string): boolean => {
    if (overridesByKey[key] !== undefined) return overridesByKey[key];
    // Só usar effectiveByKey da API quando o perfil salvo já é personalizado; senão matriz "nova" = tudo false
    const savedIsPersonalizado = editUser?.vehiclePermission?.vehicleProfile === 'personalizado';
    if (savedIsPersonalizado && editUserPerms?.effectiveByKey?.[key] !== undefined) {
      return editUserPerms.effectiveByKey[key];
    }
    return false;
  };

  const toggleOverrideForKey = (key: string) => {
    setOverridesByKey((prev) => ({ ...prev, [key]: !getEffectiveForKey(key) }));
  };

  const applyProfile = async () => {
    if (!editUser) return;
    setSaving(true);
    try {
      const payload =
        selectedProfile === 'personalizado'
          ? {
              profile: 'personalizado' as const,
              overridesByKey: definitions.reduce(
                (acc, def) => {
                  acc[def.key] = getEffectiveForKey(def.key);
                  return acc;
                },
                {} as Record<string, boolean>,
              ),
            }
          : { profile: selectedProfile, overrides };
      const res = await fetch(apiUrl.build(`/api/vehicle-permissions/${editUser.id}/profile`), {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Erro ao aplicar perfil');
      toast.success('Perfil aplicado com sucesso');
      setEditUser(null);
      setEditUserPerms(null);
      loadUsers();
    } catch (e: unknown) {
      toast.error((e as Error).message ?? 'Erro');
    } finally {
      setSaving(false);
    }
  };

  const handleImpersonate = async (user: UserWithPerms) => {
    if (isImpersonating()) {
      toast.error('Já está em modo impersonation. Encerre antes de visualizar como outro usuário.');
      return;
    }
    try {
      const res = await fetch(apiUrl.build(`/api/vehicle-permissions/impersonate/${user.id}`), {
        method: 'POST',
        headers: authHeaders(),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({ message: 'Erro ao impersonar' }));
        throw new Error(json.message || 'Erro ao impersonar');
      }
      const json = await res.json() as { success: boolean; data: { token: string; user: { id: string; name: string; email: string; role: string } } };
      startImpersonation(json.data.token, json.data.user);
    } catch (e: unknown) {
      toast.error((e as Error).message ?? 'Erro ao impersonar usuário');
    }
  };

  const sectionsMap = groupDefinitionsBySection(definitions);
  const sectionLabels: Record<string, string> = {
    dashboard: 'Resumo',
    fleet: 'Frota',
    maintenance: 'Manutenções',
    alerts: 'Alertas',
    fuel: 'Combustível',
    audit: 'Auditoria',
    checklist: 'Checklist',
    reports: 'Relatórios',
    map: 'Mapa',
    routes: 'Rotas',
    settings: 'Permissões',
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
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => {
                const profile = (u.vehiclePermission?.vehicleProfile ?? 'gestor') as VehicleProfile;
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
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => handleImpersonate(u)}
                          className="text-xs font-medium text-amber-600 hover:underline inline-flex items-center gap-1"
                          title="Visualizar a plataforma como este usuário"
                        >
                          <Eye className="h-3 w-3" />
                          Visualizar como
                        </button>
                        <button
                          onClick={() => openEdit(u)}
                          className="text-xs font-medium text-japhub-gray-dark hover:underline"
                        >
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editUser && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="w-full flex-shrink-0 h-1 min-h-[4px] bg-neutral-200" aria-hidden="true" />
            <div className="flex items-center justify-between p-5 border-b border-neutral-200 flex-shrink-0">
              <div>
                <h2 className="font-semibold text-japhub-black">{editUser.name}</h2>
                <p className="text-xs text-japhub-gray-medium">{editUser.email}</p>
              </div>
              <button onClick={() => setEditUser(null)} className="p-1.5 rounded-lg hover:bg-neutral-100">
                <X className="h-4 w-4 text-japhub-gray-medium" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-5">
              <div>
                <p className="text-sm font-medium text-japhub-black mb-2">Perfil base</p>
                <div className="grid grid-cols-2 gap-2">
                  {PROFILES.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => {
                        setSelectedProfile(p.value);
                        setOverrides({});
                        if (p.value === 'personalizado') {
                          // Só preencher da API se o usuário já estava em personalizado; senão começar vazio (nada marcado)
                          const alreadyPersonalizado = editUser?.vehiclePermission?.vehicleProfile === 'personalizado';
                          if (alreadyPersonalizado && editUserPerms?.effectiveByKey) {
                            setOverridesByKey(editUserPerms.effectiveByKey);
                          } else {
                            setOverridesByKey({});
                          }
                        } else {
                          setOverridesByKey({});
                        }
                      }}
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

              <div>
                <p className="text-sm font-medium text-japhub-black mb-2">
                  Permissões por seção e ação
                  {selectedProfile !== 'personalizado' && (
                    <span className="text-xs font-normal text-japhub-gray-medium ml-2">(clique para sobrescrever o perfil)</span>
                  )}
                  {selectedProfile === 'personalizado' && (
                    <span className="text-xs font-normal text-japhub-gray-medium ml-2">(cada permissão é independente)</span>
                  )}
                </p>
                <div className="space-y-4">
                  {Array.from(sectionsMap.entries()).map(([section, defs]) => (
                    <div key={section} className="border border-neutral-200 rounded-lg p-3">
                      <div className="text-xs font-medium text-japhub-gray-dark mb-2">
                        {sectionLabels[section] ?? section}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {defs.map((def) => {
                          if (selectedProfile === 'personalizado') {
                            const effective = getEffectiveForKey(def.key);
                            const isOverridden = overridesByKey[def.key] !== undefined;
                            // Âmbar só quando explicitamente marcado (override para permitir); desmarcado = neutro
                            const useAmber = isOverridden && effective;
                            return (
                              <button
                                key={def.key}
                                onClick={() => toggleOverrideForKey(def.key)}
                                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                                  useAmber
                                    ? 'border-amber-400 bg-amber-50'
                                    : effective
                                    ? 'border-green-200 bg-green-50'
                                    : 'border-neutral-200 bg-neutral-50'
                                }`}
                                title={def.description}
                              >
                                <span className={effective ? 'text-japhub-black' : 'text-neutral-400'}>
                                  {def.description ?? def.action}
                                </span>
                                {effective ? <Check className="h-3 w-3 text-green-600 shrink-0" /> : <X className="h-3 w-3 text-neutral-400 shrink-0" />}
                              </button>
                            );
                          }
                          const flag = PERMISSION_KEY_TO_FLAG[def.key] as keyof VehiclePermissionData | undefined;
                          if (!flag) return null;
                          const effective = getEffectiveForFlag(flag);
                          const isOverridden = overrides[flag] !== undefined;
                          return (
                            <button
                              key={def.key}
                              onClick={() => toggleOverrideForFlag(flag)}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${
                                isOverridden
                                  ? 'border-amber-400 bg-amber-50'
                                  : effective
                                  ? 'border-green-200 bg-green-50'
                                  : 'border-neutral-200 bg-neutral-50'
                              }`}
                              title={def.description}
                            >
                              <span className={effective ? 'text-japhub-black' : 'text-neutral-400'}>
                                {def.description ?? def.action}
                              </span>
                              {effective ? <Check className="h-3 w-3 text-green-600 shrink-0" /> : <X className="h-3 w-3 text-neutral-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-neutral-200 flex gap-3 justify-end flex-shrink-0">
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
        </div>,
        document.body
      )}
    </div>
  );
};
