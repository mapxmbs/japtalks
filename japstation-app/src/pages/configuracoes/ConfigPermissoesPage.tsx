import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import type { MockRole, PermissionKey } from '@/data/mockConfiguracoes';
import { MOCK_ROLES as INITIAL_ROLES, PERMISSION_OPTIONS } from '@/data/mockConfiguracoes';
import clsx from 'clsx';

/** Apenas HEAD pode acessar e editar esta tela. Em produção, verificar role vindo do backend. */
function useCanEditPermissoes(): boolean {
  const { user } = useAuthGuard();
  return user?.email === 'admin@japura.com.br' || (user as any)?.role === 'HEAD';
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

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-zinc-200 p-6 shadow-card">
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/configuracoes"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors"
            title="Voltar"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {!canEdit && (
            <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Acesso e edição restritos ao perfil Head.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {roles.map((r) => {
          const draft = getDraft(r.id);
          const hasChange = hasDraftChange(r.id);
          return (
            <div
              key={r.id}
              className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card"
            >
              <div className="flex items-start justify-between gap-2 mb-4">
                <h3 className="font-semibold text-zinc-900">{r.name}</h3>
                <span className="rounded-lg bg-zinc-700 px-2.5 py-1 text-xs font-medium text-white">
                  {r.key}
                </span>
              </div>
              <div className="space-y-3">
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wide">Definir permissões</p>
                <ul className="space-y-2">
                  {PERMISSION_OPTIONS.map((opt) => {
                    const checked = draft.includes(opt.id);
                    return (
                      <li key={opt.id} className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id={`${r.id}-${opt.id}`}
                          checked={checked}
                          onChange={() => toggleDraft(r.id, opt.id)}
                          disabled={!canEdit}
                          className="mt-1 h-4 w-4 rounded border-zinc-300 text-zinc-700 focus:ring-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <label
                          htmlFor={`${r.id}-${opt.id}`}
                          className={clsx(
                            'text-sm text-zinc-700 select-none',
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
                  <div className="pt-3 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => saveRole(r.id)}
                      disabled={!hasDraftChange(r.id)}
                      className={clsx(
                        'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors',
                        hasDraftChange(r.id)
                          ? 'bg-zinc-800 text-white hover:bg-zinc-900'
                          : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                      )}
                    >
                      <Save className="h-4 w-4" />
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
