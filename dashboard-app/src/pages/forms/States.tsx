import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Save, Loader2, RefreshCw, Check } from 'lucide-react';
import { PageTransition } from '../../components/ui';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { PageHeader } from '../../components/layout/PageHeader';
import { useAuth } from '../../contexts/AuthContext';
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
        [...currentIds].some((id) => !originalIds.has(id));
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

  return (
    <PageTransition>
      <DashboardLayout user={user}>
        <PageHeader
          title="Estados"
          subtitle="Gerencie quais estados aparecem no app de formulários"
          icon={MapPin}
        />

        <div className="p-6 lg:p-8 xl:p-10">
          <div className="max-w-4xl mx-auto">
            {/* Stats */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <span className="text-sm text-japhub-gray-medium">
                  {activeCount} de {states.length} estados ativos
                </span>
                <button
                  onClick={loadStates}
                  disabled={isLoading}
                  className="p-2 rounded-lg text-japhub-gray-medium hover:text-japhub-text hover:bg-japhub-gray-light transition-colors"
                  title="Recarregar"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <button
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                  hasChanges
                    ? 'bg-japhub-gray-dark text-white hover:bg-black shadow-sm'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar
              </button>
            </div>

            {/* Grid */}
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-japhub-gray-medium" />
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {states.map((state) => (
                  <button
                    key={state.id}
                    type="button"
                    onClick={() => toggleState(state.id)}
                    className={`relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 py-5 px-3 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/30 ${
                      state.isActive
                        ? 'border-japhub-gray-dark bg-japhub-gray-dark/5 shadow-sm'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {state.isActive && (
                      <div className="absolute top-2 right-2">
                        <Check className="w-4 h-4 text-japhub-gray-dark" />
                      </div>
                    )}
                    <span
                      className={`text-2xl font-extrabold tracking-tight leading-none ${
                        state.isActive ? 'text-japhub-black' : 'text-gray-400'
                      }`}
                    >
                      {state.id}
                    </span>
                    <span
                      className={`text-xs font-semibold leading-tight ${
                        state.isActive ? 'text-japhub-gray-medium' : 'text-gray-300'
                      }`}
                    >
                      {state.name}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Info */}
            <div className="mt-8 p-4 bg-japhub-gray-light rounded-xl border border-gray-200">
              <p className="text-sm text-japhub-gray-medium">
                Os estados marcados ficam visíveis na tela de seleção do app de formulários (submission-app).
                Formulários que tiverem o estado em suas configurações aparecerão quando o usuário selecionar aquele estado.
              </p>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </PageTransition>
  );
};
