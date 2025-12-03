import React from 'react'

export interface FilterTab {
  /** Identificador único da tab */
  id: string
  /** Label exibido na tab */
  label: string
  /** Contador opcional exibido ao lado do label */
  count?: number
  /** Variante de cor quando ativa */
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
 * Abas de filtro com contadores opcionais
 * - Aba ativa: fundo cinza escuro (#3E3F40), texto branco
 * - Aba inativa: texto cinza médio, hover cinza claro
 * 
 * @example
 * ```tsx
 * <FilterTabs
 *   tabs={[
 *     { id: 'all', label: 'Todos', count: 10 },
 *     { id: 'active', label: 'Ativos', count: 7, variant: 'success' }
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
  const getVariantColors = (variant: FilterTab['variant'] = 'neutral', isActive: boolean) => {
    if (!isActive) {
      return {
        bg: 'transparent',
        text: '#827F7F',
        hoverBg: '#F0EFEE',
      }
    }

    const variantMap = {
      neutral: { bg: '#3E3F40', text: '#FFFFFF' },
      success: { bg: '#059669', text: '#FFFFFF' },
      info: { bg: '#2563EB', text: '#FFFFFF' },
      warning: { bg: '#F59E0B', text: '#FFFFFF' },
    }

    return { ...variantMap[variant], hoverBg: '' }
  }

  return (
    <div className={`flex space-x-2 p-1 rounded-lg bg-white shadow-sm ${className}`}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        const colors = getVariantColors(tab.variant, isActive)

        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              flex-1 px-4 py-2 text-sm font-medium rounded-md
              transition-colors duration-200
              ${!isActive ? 'hover:bg-gray-100' : ''}
            `}
            style={{
              backgroundColor: colors.bg,
              color: colors.text,
            }}
          >
            {tab.label}
            {typeof tab.count !== 'undefined' && (
              <span className="ml-1.5">({tab.count})</span>
            )}
          </button>
        )
      })}
    </div>
  )
}


