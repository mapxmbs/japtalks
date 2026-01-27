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
    <motion.div 
      className={`flex space-x-1.5 p-1.5 rounded-2xl bg-gradient-to-br from-white to-gray-50/50 shadow-lg border border-gray-200/50 backdrop-blur-sm ${className}`}
      initial={{ opacity: 0, y: -5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
      }}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeTab
        const colors = getVariantColors(tab.variant, isActive)

        return (
          <motion.button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`
              relative flex-1 px-5 py-3 text-sm font-bold rounded-xl
              transition-all duration-300
              overflow-hidden
              ${!isActive ? 'hover:bg-gradient-to-br hover:from-gray-50 hover:to-gray-100/50' : ''}
            `}
            style={{
              background: isActive ? `linear-gradient(135deg, ${colors.bg} 0%, ${colors.bg}dd 100%)` : colors.bg,
              color: colors.text,
              boxShadow: isActive ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none',
            }}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2, delay: index * 0.05, type: "spring" }}
            whileHover={!isActive ? { scale: 1.03, y: -1 } : { scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
          >
            {/* Shine effect for active tab */}
            {isActive && (
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5">
              {tab.label}
              {typeof tab.count !== 'undefined' && (
                <motion.span 
                  className="px-1.5 py-0.5 rounded-md font-bold text-xs bg-white/20 backdrop-blur-sm"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1 + index * 0.05, type: "spring" }}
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


