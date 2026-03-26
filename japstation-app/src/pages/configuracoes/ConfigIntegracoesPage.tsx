import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { DesignTokens } from '@/constants/designTokens';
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
    <div className={DesignTokens.spacing.section}>
      <div className={`${DesignTokens.card.base} ${DesignTokens.card.padding}`}>

        <div className={`grid grid-cols-1 md:grid-cols-2 ${DesignTokens.spacing.gap}`}>
        {integrations.map((i) => (
          <div
            key={i.id}
            className={`${DesignTokens.card.base} ${DesignTokens.card.paddingSmall} flex items-start justify-between ${DesignTokens.spacing.gap}`}
          >
            <div>
              <h3 className={`${DesignTokens.typography.cardTitle} ${DesignTokens.text.primary}`}>{i.name}</h3>
              <p className={`mt-1 ${DesignTokens.typography.body} ${DesignTokens.text.secondary}`}>{i.description}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={i.enabled}
              onClick={() => toggle(i.id)}
              className={clsx(
                'flex-shrink-0 relative inline-flex h-7 w-12 rounded-full border-2',
                DesignTokens.animation.transition,
                i.enabled ? `${DesignTokens.bg.dark} border-zinc-900` : `${DesignTokens.bg.tertiary} ${DesignTokens.border.default}`
              )}
            >
              <span
                className={clsx(
                  'inline-block h-6 w-6 rounded-full bg-white shadow',
                  DesignTokens.animation.transition,
                  i.enabled ? 'translate-x-5' : 'translate-x-0.5'
                )}
                style={{ marginTop: 2 }}
              />
            </button>
          </div>
        ))}
        </div>
        <p className={`${DesignTokens.typography.body} ${DesignTokens.text.tertiary} mt-6`}>Dados de demonstração. Ativar/desativar apenas atualiza o estado local.</p>
      </div>
    </div>
  );
}
