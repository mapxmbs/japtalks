import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import type { MockIntegration } from '@/data/mockConfiguracoes';
import { MOCK_INTEGRATIONS as INITIAL_INTEGRATIONS } from '@/data/mockConfiguracoes';
import clsx from 'clsx';

export function ConfigIntegracoesPage() {
  const [integrations, setIntegrations] = useState<MockIntegration[]>(() =>
    INITIAL_INTEGRATIONS.map((i) => ({ ...i }))
  );

  const toggle = (id: string) => {
    setIntegrations((prev) =>
      prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i))
    );
    const item = integrations.find((i) => i.id === id);
    if (item) toast.success(item.enabled ? 'Integração desativada.' : 'Integração ativada.');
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
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {integrations.map((i) => (
          <div
            key={i.id}
            className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-card flex items-start justify-between gap-4"
          >
            <div>
              <h3 className="font-semibold text-zinc-900">{i.name}</h3>
              <p className="mt-1 text-sm text-zinc-600">{i.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={i.enabled}
              onClick={() => toggle(i.id)}
              className={clsx(
                'flex-shrink-0 relative inline-flex h-7 w-12 rounded-full border-2 transition-colors',
                i.enabled ? 'bg-japhub-text border-japhub-text' : 'bg-zinc-200 border-zinc-300'
              )}
            >
              <span
                className={clsx(
                  'inline-block h-6 w-6 rounded-full bg-white shadow transition-transform',
                  i.enabled ? 'translate-x-5' : 'translate-x-0.5'
                )}
                style={{ marginTop: 2 }}
              />
            </button>
          </div>
        ))}
        </div>
        <p className="text-sm text-zinc-500 mt-6">Dados de demonstração. Ativar/desativar apenas atualiza o estado local.</p>
      </div>
    </div>
  );
}
