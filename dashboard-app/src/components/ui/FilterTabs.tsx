import React from 'react'
import clsx from 'clsx'
import { DesignTokens } from '@japhub/shared'

export interface FilterTab {
  /** Identificador único da tab */
  id: string
  /** Label exibido na tab */
  label: string
  /** Contador opcional exibido ao lado do label */
  count?: number
  /** Variante de cor quando ativa (reservado para uso futuro) */
  variant?: 'neutral' | 'success' | 'info' | 'warning'
}

interface FilterTabsProps {
  /** Array de tabs disponíveis */
  tabs: FilterTab[]
  /** ID da tab atualmente ativa */
  activeTab: string
  /** Callback chamado quando uma tab é clicada */
  onChange: (tabId: string) => void
  /** Classe CSS adicional */
  className?: string
}

/**
 * FilterTabs - Componente de abas de filtro do Design System JapHub
 *
 * Usa tokens padronizados de `DesignTokens.projectTab.pill*`.
 *
 * @example
 * ```tsx
 * <FilterTabs
 *   tabs={[
 *     { id: 'all', label: 'Todos', count: 10 },
 *     { id: 'active', label: 'Ativos', count: 7 }
 *   ]}
 *   activeTab={filter}
 *   onChange={setFilter}
 * />
 * ```
 */
export const FilterTabs: React.FC<FilterTabsProps> = ({
  tabs,
  activeTab,
  onChange,
  className = '',
}) => {
  return (
    <div className={clsx('flex gap-1.5 p-1.5 rounded-2xl bg-white border border-gray-200 shadow-sm', className)}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={clsx(
              DesignTokens.projectTab.pill,
              'flex-1 justify-center',
              isActive
                ? DesignTokens.projectTab.pillActive
                : DesignTokens.projectTab.pillInactive
            )}
          >
            <span className="flex items-center justify-center gap-1.5">
              {tab.label}
              {typeof tab.count !== 'undefined' && (
                <span
                  className={clsx(
                    'px-1.5 py-0.5 rounded-md font-bold text-xs',
                    isActive ? 'bg-white/20 text-white' : 'bg-zinc-900/10 text-zinc-900'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
