import React, { useState, useMemo } from 'react';
import { Save, Plus, ArrowDownAZ, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import type { MockRole, PermissionKey } from '@/data/mockConfiguracoes';
import { MOCK_ROLES as INITIAL_ROLES, PERMISSION_OPTIONS } from '@/data/mockConfiguracoes';
import clsx from 'clsx';

const PERM_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Permissão', icon: Shield },
] as const;

/** Permissões gerais do módulo: apenas admin da plataforma e Head (Maira). Em produção: JWT + claims Supabase. */
const HEAD_EMAILS = ['maira.dpi@japura.com.br', 'admin@japura.com.br'];

function useCanEditPermissoes(): boolean {
  const { user } = useAuthGuard();
  const email = (user?.email ?? '').toLowerCase();
  const role = String((user as { role?: string } | null)?.role ?? '').toUpperCase();
  return HEAD_EMAILS.some((e) => email === e.toLowerCase()) || role === 'HEAD' || role === 'ADMIN';
}

export function ConfigPermissoesPage() {
  const canEdit = useCanEditPermissoes();
  const [roles, setRoles] = useState<MockRole[]>(() => INITIAL_ROLES.map((r) => ({ ...r, permissions: [...r.permissions] })));
  const [draftPermissions, setDraftPermissions] = useState<Record<string, PermissionKey[]>>(() =>
    INITIAL_ROLES.reduce<Record<string, PermissionKey[]>>((acc, r) => {
      acc[r.id] = [...r.permissions];
      return acc;
    }, {})
  );
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');

  const getDraft = (roleId: string): PermissionKey[] => draftPermissions[roleId] ?? roles.find((r) => r.id === roleId)?.permissions ?? [];

  const toggleDraft = (roleId: string, permissionId: PermissionKey) => {
    if (!canEdit) return;
    const current = getDraft(roleId);
    const has = current.includes(permissionId);
    const next = has ? current.filter((p) => p !== permissionId) : [...current, permissionId];
    setDraftPermissions((prev) => ({ ...prev, [roleId]: next }));
  };

  const saveRole = (roleId: string) => {
    const perms = getDraft(roleId);
    setRoles((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, permissions: perms } : r))
    );
    setDraftPermissions((prev) => ({ ...prev, [roleId]: perms }));
    toast.success('Permissões salvas.');
  };

  const hasDraftChange = (roleId: string) => {
    const saved = roles.find((r) => r.id === roleId)?.permissions ?? [];
    const draft = getDraft(roleId);
    if (saved.length !== draft.length) return true;
    const setSaved = new Set(saved);
    return draft.some((p) => !setSaved.has(p)) || saved.some((p) => !draft.includes(p));
  };

  const displayRoles = useMemo(() => {
    let list = [...roles];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.key.toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => getDraft(b.id).length - getDraft(a.id).length);
    }
    return list;
  }, [roles, search, activeFilter, draftPermissions]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...PERM_FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter((prev) => (prev === id ? '' : id))}
        searchPlaceholder="Buscar papel ou permissão..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={canEdit}
        primaryActionLabel="Novo papel"
        onPrimaryAction={() => toast('Funcionalidade em breve.')}
        primaryActionIcon={Plus}
      />

      {!canEdit && (
        <p className={`${DesignTokens.typography.body} ${DesignTokens.text.warning} bg-amber-50 ${DesignTokens.border.default} border-amber-200 ${DesignTokens.border.radius} px-3 py-2`}>
          Acesso e edição restritos ao perfil Head.
        </p>
      )}

      <div className={`${DesignTokens.card.base} ${DesignTokens.card.padding}`}>
        <div className={`grid grid-cols-1 lg:grid-cols-2 ${DesignTokens.spacing.gap}`}>
        {displayRoles.map((r) => {
          const draft = getDraft(r.id);
          const hasChange = hasDraftChange(r.id);
          return (
            <div
              key={r.id}
              className={`${DesignTokens.card.base} ${DesignTokens.card.paddingSmall}`}
            >
              <div className={`flex items-start justify-between ${DesignTokens.spacing.gapSmall} mb-4`}>
                <h3 className={`${DesignTokens.typography.cardTitle} ${DesignTokens.text.primary}`}>{r.name}</h3>
                <span
                  className={clsx(
                    DesignTokens.border.radiusSmall,
                    DesignTokens.bg.dark,
                    'inline-flex px-2.5 py-1',
                    DesignTokens.typography.bodySmall,
                    'font-medium text-white'
                  )}
                >
                  {r.key}
                </span>
              </div>
              <div className={DesignTokens.spacing.gapSmall}>
                <p className={`${DesignTokens.typography.sectionSubtitle} ${DesignTokens.text.tertiary}`}>Definir permissões</p>
                <ul className="space-y-2">
                  {PERMISSION_OPTIONS.map((opt) => {
                    const checked = draft.includes(opt.id);
                    return (
                      <li key={opt.id} className={`flex items-start ${DesignTokens.spacing.gapSmall}`}>
                        <input
                          type="checkbox"
                          id={`${r.id}-${opt.id}`}
                          checked={checked}
                          onChange={() => toggleDraft(r.id, opt.id)}
                          disabled={!canEdit}
                          className={`mt-1 h-4 w-4 ${DesignTokens.border.radiusSmall} ${DesignTokens.border.default} ${DesignTokens.text.primary} focus:ring-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed`}
                        />
                        <label
                          htmlFor={`${r.id}-${opt.id}`}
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
                      onClick={() => saveRole(r.id)}
                      disabled={!hasChange}
                      className={clsx(
                        DesignTokens.button.primary,
                        'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:!text-zinc-400 disabled:hover:bg-zinc-100 disabled:[&_svg]:!text-zinc-400'
                      )}
                    >
                      <Save className="h-4 w-4 shrink-0" aria-hidden />
                      Salvar
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
