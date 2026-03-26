import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Save, Loader2, Check, MapPin } from 'lucide-react';
import clsx from 'clsx';
import { PageTransition } from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import toast from 'react-hot-toast';

interface StateEntry {
  id: string;
  name: string;
  isActive: boolean;
}

const API_BASE_URL = (() => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
})();

async function fetchStates(token: string): Promise<StateEntry[]> {
  const res = await fetch(`${API_BASE_URL}/states`, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.data;
}

async function saveStates(token: string, stateIds: string[]): Promise<StateEntry[]> {
  const res = await fetch(`${API_BASE_URL}/states`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ stateIds }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.data;
}

export const States: React.FC = () => {
  const { user } = useAuth();
  const [states, setStates] = useState<StateEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [originalIds, setOriginalIds] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');

  const token = localStorage.getItem('japhub_token') || '';

  const loadStates = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchStates(token);
      setStates(data);
      setOriginalIds(new Set(data.filter((s) => s.isActive).map((s) => s.id)));
      setHasChanges(false);
    } catch (error: any) {
      toast.error('Erro ao carregar estados');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadStates();
  }, [loadStates]);

  const toggleState = (id: string) => {
    setStates((prev) => {
      const updated = prev.map((s) =>
        s.id === id ? { ...s, isActive: !s.isActive } : s
      );
      const currentIds = new Set(updated.filter((s) => s.isActive).map((s) => s.id));
      const changed =
        currentIds.size !== originalIds.size ||
        [...currentIds].some((cid) => !originalIds.has(cid));
      setHasChanges(changed);
      return updated;
    });
  };

  const handleSave = async () => {
    const activeIds = states.filter((s) => s.isActive).map((s) => s.id);
    if (activeIds.length === 0) {
      toast.error('Selecione pelo menos um estado');
      return;
    }
    try {
      setIsSaving(true);
      const data = await saveStates(token, activeIds);
      setStates(data);
      setOriginalIds(new Set(data.filter((s) => s.isActive).map((s) => s.id)));
      setHasChanges(false);
      toast.success('Estados atualizados com sucesso');
    } catch (error: any) {
      toast.error('Erro ao salvar estados');
      console.error(error);
    } finally {
      setIsSaving(false);
    }
  };

  const activeCount = states.filter((s) => s.isActive).length;

  const filteredStates = states.filter((s) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return s.id.toLowerCase().includes(term) || s.name.toLowerCase().includes(term);
  });

  return (
    <PageTransition>
      <DashboardLayout
        user={user}
        header={
          <PageHeader
            variant="screen"
            title="Estados"
            description="Gerencie quais estados aparecem no app de formulários"
          />
        }
      >
        <PageToolbar
          customActions={
            <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1.5 whitespace-nowrap')}>
              <MapPin className="w-4 h-4 text-zinc-400" strokeWidth={2} />
              {activeCount} de {states.length} ativos
            </span>
          }
          searchPlaceholder="Buscar estado..."
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          rightActions={
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !hasChanges}
              className={clsx(
                hasChanges
                  ? DesignTokens.button.primary
                  : clsx(DesignTokens.button.secondary, 'cursor-not-allowed opacity-50'),
                'h-10 text-sm'
              )}
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" strokeWidth={2} />
              )}
              Salvar
            </button>
          }
        />

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-6 h-6 border-2 border-zinc-300 border-t-zinc-600 rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 mt-2">
            {filteredStates.map((state, index) => (
              <motion.button
                key={state.id}
                type="button"
                onClick={() => toggleState(state.id)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15, delay: index * 0.015, ease: [0.4, 0, 0.2, 1] }}
                className={clsx(
                  'relative flex flex-col items-center justify-center gap-1.5 rounded-xl py-5 px-3',
                  DesignTokens.animation.transition,
                  'focus:outline-none',
                  state.isActive
                    ? 'bg-zinc-900 text-white shadow-md hover:bg-zinc-800'
                    : 'bg-white shadow-card border-0 hover:shadow-card-hover hover:bg-zinc-50'
                )}
              >
                {state.isActive && (
                  <div className="absolute top-2.5 right-2.5">
                    <Check className="w-4 h-4 text-white" strokeWidth={2} />
                  </div>
                )}
                <span
                  className={clsx(
                    'text-2xl font-bold tracking-tight leading-none',
                    state.isActive ? 'text-white' : 'text-zinc-400'
                  )}
                >
                  {state.id}
                </span>
                <span
                  className={clsx(
                    'text-sm font-medium leading-tight',
                    state.isActive ? 'text-zinc-300' : 'text-zinc-400'
                  )}
                >
                  {state.name}
                </span>
              </motion.button>
            ))}
          </div>
        )}


      </DashboardLayout>
    </PageTransition>
  );
};
