import React, { useState } from 'react';
import { FileStack, Plus } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';

const FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'projeto', label: 'Por projeto' },
  { id: 'categoria', label: 'Por categoria' },
] as const;

export const TemplatesPage = () => {
  const [activeFilter, setActiveFilter] = useState<string>('todos');
  const [search, setSearch] = useState('');

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchPlaceholder="Buscar por nome ou categoria..."
        searchValue={search}
        onSearchChange={setSearch}
        showPrimaryAction={true}
        primaryActionLabel="Novo template"
        onPrimaryAction={() => {
          // TODO: Implementar modal de novo template
          console.log('Novo template');
        }}
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
        <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-4')}>Templates de projeto</h2>
        <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-6')}>
          Ao criar um projeto a partir de um template, a estrutura (milestones, tarefas, campos customizados e dependências) é copiada.
          Ajuste apenas datas e responsáveis. Templates podem ser padrão por categoria.
        </p>

        <div className="mb-6">
          <h3 className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-2')}>Tipos de campos customizados</h3>
          <div className="flex flex-wrap gap-2">
            {[
              'Texto curto',
              'Texto longo',
              'Número',
              'Moeda (R$)',
              'Percentual',
              'Data',
              'Select',
              'Multi-select',
              'Checkbox',
              'URL',
              'User picker',
              'Fórmula simples',
            ].map((t) => (
              <span
                key={t}
                className={clsx(
                  'px-3 py-1.5 rounded-lg bg-japhub-gray-light text-japhub-gray-dark',
                  DesignTokens.typography.bodySmall,
                  'font-medium'
                )}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="min-h-[260px] rounded-xl border border-dashed border-gray-200 flex items-center justify-center bg-japhub-gray-light/50">
          <div className={clsx('text-center', DesignTokens.text.secondary)}>
            <FileStack className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium mb-1')}>Lista de templates</p>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>Criar template e campos globais ou por projeto.</p>
            <button
              type="button"
              className={clsx(
                'mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-gray-dark hover:bg-gray-50',
                DesignTokens.typography.label
              )}
            >
              <Plus className="w-4 h-4" />
              Novo template
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
