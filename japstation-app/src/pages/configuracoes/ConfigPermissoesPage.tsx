import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Save, Plus, ArrowDownAZ, Shield, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import {
  permissionsService,
  PermissionKey,
  PermissionMatrix,
  JAP_ROLES,
  JAP_ROLE_LABELS,
  PERMISSION_OPTIONS,
} from '@/services/permissions.service';
import { invalidatePermissionsCache } from '@/hooks/useJapPermissions';
import clsx from 'clsx';

const PERM_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Permissão', icon: Shield },
] as const;

function useCanEditPermissoes(): boolean {
  const { user } = useAuthGuard();
  const email = (user?.email ?? '').toLowerCase();
  const role = String((user as { role?: string } | null)?.role ?? '').toUpperCase();
  return email === 'maira.dpi@japura.com.br' || email === 'admin@japura.com.br' || role === 'HEAD' || role === 'ADMIN';
}

type DraftMatrix = Record<string, Record<PermissionKey, boolean>>;

function buildEmptyMatrix(): DraftMatrix {
  const m: DraftMatrix = {};
  for (const role of JAP_ROLES) {
    m[role] = {} as Record<PermissionKey, boolean>;
    for (const opt of PERMISSION_OPTIONS) {
      m[role][opt.id] = false;
    }
  }
  return m;
}

export function ConfigPermissoesPage() {
  const canEdit = useCanEditPermissoes();

  const [savedMatrix, setSavedMatrix] = useState<DraftMatrix>(buildEmptyMatrix);
  const [draftMatrix, setDraftMatrix] = useState<DraftMatrix>(buildEmptyMatrix);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');

  const loadMatrix = useCallback(() => {
    setLoading(true);
    permissionsService
      .getMatrix()
      .then((res) => {
        const api = res.data.data as PermissionMatrix;
        const m = buildEmptyMatrix();
        for (const role of JAP_ROLES) {
          if (api[role]) {
            for (const opt of PERMISSION_OPTIONS) {
              m[role][opt.id] = Boolean(api[role][opt.id]);
            }
          }
        }
        setSavedMatrix(m);
        setDraftMatrix(JSON.parse(JSON.stringify(m)));
      })
      .catch(() => toast.error('Erro ao carregar permissões'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  const toggle = (role: string, key: PermissionKey) => {
    if (!canEdit) return;
    setDraftMatrix((prev) => ({
      ...prev,
      [role]: { ...prev[role], [key]: !prev[role][key] },
    }));
  };

  const saveRole = async (role: string) => {
    if (saving) return;
    setSaving(role);
    try {
      await permissionsService.saveRole(role, draftMatrix[role] as Record<PermissionKey, boolean>);
      setSavedMatrix((prev) => ({ ...prev, [role]: { ...draftMatrix[role] } }));
      invalidatePermissionsCache();
      toast.success(`Permissões do papel ${JAP_ROLE_LABELS[role as keyof typeof JAP_ROLE_LABELS] ?? role} salvas.`);
    } catch {
      toast.error('Erro ao salvar permissões.');
    } finally {
      setSaving(null);
    }
  };

  const hasDraftChange = (role: string) => {
    const saved = savedMatrix[role] ?? {};
    const draft = draftMatrix[role] ?? {};
    return PERMISSION_OPTIONS.some((opt) => Boolean(saved[opt.id]) !== Boolean(draft[opt.id]));
  };

  const permissionCountFor = (role: string) =>
    PERMISSION_OPTIONS.filter((o) => draftMatrix[role]?.[o.id]).length;

  const displayRoles = useMemo(() => {
    let list = [...JAP_ROLES] as string[];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.toLowerCase().includes(q) ||
          (JAP_ROLE_LABELS[r as keyof typeof JAP_ROLE_LABELS] ?? '').toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'az') {
      list.sort((a, b) =>
        (JAP_ROLE_LABELS[a as keyof typeof JAP_ROLE_LABELS] ?? a).localeCompare(
          JAP_ROLE_LABELS[b as keyof typeof JAP_ROLE_LABELS] ?? b,
          'pt-BR'
        )
      );
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => permissionCountFor(b) - permissionCountFor(a));
    }
    return list;
  }, [search, activeFilter, draftMatrix]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...PERM_FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter((prev) => (prev === id ? '' : id))}
        searchPlaceholder="Buscar papel ou permissão..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={false}
        primaryActionLabel="Novo papel"
        onPrimaryAction={() => toast('Funcionalidade em breve.')}
        primaryActionIcon={Plus}
        rightActions={
          <button
            type="button"
            onClick={loadMatrix}
            disabled={loading}
            className={DesignTokens.button.icon}
            title="Atualizar permissões"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      {!canEdit && (
        <p className={`${DesignTokens.typography.body} ${DesignTokens.text.warning} bg-amber-50 ${DesignTokens.border.default} border-amber-200 ${DesignTokens.border.radius} px-3 py-2`}>
          Acesso e edição restritos ao perfil Head.
        </p>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw className="h-6 w-6 animate-spin text-zinc-400" />
          <span className="ml-2 text-zinc-400">Carregando permissões...</span>
        </div>
      ) : (
        <div className={`${DesignTokens.card.base} ${DesignTokens.card.padding}`}>
          <div className={`grid grid-cols-1 lg:grid-cols-2 ${DesignTokens.spacing.gap}`}>
            {displayRoles.map((role) => {
              const label = JAP_ROLE_LABELS[role as keyof typeof JAP_ROLE_LABELS] ?? role;
              const hasChange = hasDraftChange(role);
              const isSaving = saving === role;

              return (
                <div key={role} className={`${DesignTokens.card.base} ${DesignTokens.card.paddingSmall}`}>
                  <div className={`flex items-start justify-between ${DesignTokens.spacing.gapSmall} mb-4`}>
                    <h3 className={`${DesignTokens.typography.cardTitle} ${DesignTokens.text.primary}`}>{label}</h3>
                    <span
                      className={clsx(
                        DesignTokens.border.radiusSmall,
                        DesignTokens.bg.dark,
                        'inline-flex px-2.5 py-1',
                        DesignTokens.typography.bodySmall,
                        'font-medium text-white'
                      )}
                    >
                      {role}
                    </span>
                  </div>
                  <div className={DesignTokens.spacing.gapSmall}>
                    <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>
                      Definir permissões
                    </p>
                    <ul className="space-y-2">
                      {PERMISSION_OPTIONS.map((opt) => {
                        const checked = Boolean(draftMatrix[role]?.[opt.id]);
                        return (
                          <li key={opt.id} className={`flex items-start ${DesignTokens.spacing.gapSmall}`}>
                            <input
                              type="checkbox"
                              id={`${role}-${opt.id}`}
                              checked={checked}
                              onChange={() => toggle(role, opt.id)}
                              disabled={!canEdit}
                              className={`mt-1 h-4 w-4 ${DesignTokens.border.radiusSmall} ${DesignTokens.border.default} ${DesignTokens.text.primary} focus:ring-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed`}
                            />
                            <label
                              htmlFor={`${role}-${opt.id}`}
                              className={clsx(
                                `${DesignTokens.typography.body} ${DesignTokens.text.secondary} select-none`,
                                canEdit ? 'cursor-pointer' : 'cursor-default'
                              )}
                            >
                              {opt.label}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                    {canEdit && (
                      <div className={`pt-3 ${DesignTokens.border.default} border-t`}>
                        <button
                          type="button"
                          onClick={() => saveRole(role)}
                          disabled={!hasChange || isSaving}
                          className={clsx(
                            DesignTokens.button.primary,
                            'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:!text-zinc-400 disabled:hover:bg-zinc-100 disabled:[&_svg]:!text-zinc-400'
                          )}
                        >
                          {isSaving ? (
                            <RefreshCw className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                          ) : (
                            <Save className="h-4 w-4 shrink-0" aria-hidden />
                          )}
                          {isSaving ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
