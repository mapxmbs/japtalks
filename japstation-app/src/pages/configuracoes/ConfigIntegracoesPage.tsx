import React, { useState, useMemo } from 'react';
import { Plus, ArrowDownAZ, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import type { MockIntegration } from '@/data/mockConfiguracoes';
import { MOCK_INTEGRATIONS as INITIAL_INTEGRATIONS } from '@/data/mockConfiguracoes';
import clsx from 'clsx';

const INTEG_FILTERS = [
  { id: 'az', label: 'A-Z', icon: ArrowDownAZ },
  { id: 'permissao', label: 'Status', icon: Shield },
] as const;

export function ConfigIntegracoesPage() {
  const [integrations, setIntegrations] = useState<MockIntegration[]>(() =>
    INITIAL_INTEGRATIONS.map((i) => ({ ...i }))
  );
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('');

  const toggle = (id: string) => {
    setIntegrations((prev) =>
      prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i))
    );
    const item = integrations.find((i) => i.id === id);
    if (item) toast.success(item.enabled ? 'Integração desativada.' : 'Integração ativada.');
  };

  const displayIntegrations = useMemo(() => {
    let list = [...integrations];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (i) => i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)
      );
    }
    if (activeFilter === 'az') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    } else if (activeFilter === 'permissao') {
      list.sort((a, b) => Number(b.enabled) - Number(a.enabled));
    }
    return list;
  }, [integrations, search, activeFilter]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...INTEG_FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={(id) => setActiveFilter((prev) => (prev === id ? '' : id))}
        searchPlaceholder="Buscar integração..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={true}
        primaryActionLabel="Nova integração"
        onPrimaryAction={() => toast('Funcionalidade em breve.')}
        primaryActionIcon={Plus}
      />

      <div className={`${DesignTokens.card.base} ${DesignTokens.card.padding}`}>
        <div className={`grid grid-cols-1 md:grid-cols-2 ${DesignTokens.spacing.gap}`}>
        {displayIntegrations.map((i) => (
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
