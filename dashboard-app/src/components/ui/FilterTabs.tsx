import React from 'react'
import { motion } from 'framer-motion'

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
 * - Aba ativa: fundo cinza escuro (#202121), texto branco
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
    /* Inativas: cinza escuro para contraste com o fundo claro da tela */
    if (!isActive) {
      return {
        bg: '#202121',
        text: '#FFFFFF',
        hoverBg: 'rgba(32, 33, 33, 0.85)',
      }
    }

    const variantMap = {
      neutral: { bg: '#202121', text: '#FFFFFF' },
      success: { bg: '#059669', text: '#FFFFFF' },
      info: { bg: '#2563EB', text: '#FFFFFF' },
      warning: { bg: '#F59E0B', text: '#FFFFFF' },
    }

    return { ...variantMap[variant], hoverBg: '' }
  }

  return (
    <motion.div 
      className={`flex space-x-1.5 p-1.5 rounded-2xl bg-white border border-gray-200 shadow-sm ${className}`}
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab
        const colors = getVariantColors(tab.variant, isActive)

        return (
          <motion.button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              relative flex-1 px-4 py-2.5 text-sm font-bold rounded-xl
              transition-colors duration-200
              ${!isActive ? 'hover:opacity-90' : ''}
            `}
            style={{
              background: colors.bg,
              color: colors.text,
            }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            whileHover={!isActive ? { scale: 1.02 } : {}}
            whileTap={{ scale: 0.98 }}
          >
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {tab.label}
              {typeof tab.count !== 'undefined' && (
                <motion.span 
                  className={`px-1.5 py-0.5 rounded-md font-bold text-xs ${isActive ? 'bg-white/20' : 'bg-white/20 text-white'}`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                >
                  {tab.count}
                </motion.span>
              )}
            </span>
          </motion.button>
        )
      })}
    </motion.div>
  )
}


