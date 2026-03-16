/**
 * JapHub Design System - Design Tokens
 * Alinhado ao Manual Rápido IDV 2025 (Japurá Pneus)
 * Tipografia: Old Sans Black (títulos) + Inter (textos). Cores: #000, #202121 (cinza escuro oficial), #827f7f, #F0EFEE, #FFF.
 * 
 * IMPORTANTE: Use estes valores em style={{}} quando classes Tailwind customizadas
 * não estiverem funcionando corretamente.
 */

// ========================================
// CORES - IDENTIDADE JAPHUB
// ========================================

export const colors = {
  // Base (95% do design)
  base: {
    black: '#000000',        // Texto principal, títulos
    grayDark: '#202121',     // Elementos ativos, botões, ícones
    grayMedium: '#827F7F',   // Texto secundário, bordas
    grayLight: '#F0EFEE',    // Background geral, cards neutros
    white: '#FFFFFF',        // Background de cards, texto em contraste
  },

  // Acentos Contextuais (5% do design)
  accent: {
    success: '#059669',      // Sucesso, aprovação
    error: '#DC2626',        // Erro, exclusão, rejeição
    info: '#2563EB',         // Informação, links
  },

  // Backgrounds
  background: {
    primary: '#F0EFEE',      // Fundo da página
    card: '#FFFFFF',         // Fundo dos cards
    hover: '#F8F8F8',        // Hover sutil em cards
    active: '#202121',       // Elementos ativos
  },

  // Textos
  text: {
    primary: '#000000',      // Títulos, texto principal
    secondary: '#827F7F',    // Descrições, labels
    contrast: '#FFFFFF',     // Texto em fundo escuro
    disabled: '#B0B0B0',     // Texto desabilitado
  },

  // Bordas
  border: {
    default: '#827F7F',      // Bordas de cards, divisores
    active: '#202121',       // Bordas de elementos ativos
    subtle: '#E5E7EB',       // Bordas muito sutis
    hover: '#D1D5DB',        // Bordas no hover
  },

  // Estados Contextuais
  state: {
    success: {
      bg: '#F0FDF4',
      border: '#059669',
      text: '#065F46',
    },
    error: {
      bg: '#FEF2F2',
      border: '#DC2626',
      text: '#991B1B',
    },
    info: {
      bg: '#EFF6FF',
      border: '#2563EB',
      text: '#1E40AF',
    },
    warning: {
      bg: '#FFFBEB',
      border: '#F59E0B',
      text: '#92400E',
    },
  },
} as const

// ========================================
// GRADIENTES
// ========================================

export const gradients = {
  subtle: {
    background: 'linear-gradient(135deg, #F0EFEE 0%, #FFFFFF 100%)',
    card: 'linear-gradient(135deg, #FFFFFF 0%, #F0EFEE 100%)',
  },
  highlight: {
    primary: 'linear-gradient(135deg, #202121 0%, #000000 100%)',
    secondary: 'linear-gradient(135deg, #827F7F 0%, #202121 100%)',
  },
  contextual: {
    success: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)',
    error: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
    info: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
  },
} as const

// ========================================
// ESPAÇAMENTO
// ========================================

export const spacing = {
  // Gap entre elementos
  gap: {
    xs: '0.5rem',    // 8px - elementos adjacentes
    sm: '0.75rem',   // 12px - elementos relacionados
    md: '1rem',      // 16px - grupos de elementos
    lg: '1.5rem',    // 24px - seções
    xl: '2rem',      // 32px - grandes seções
  },

  // Padding interno
  padding: {
    compact: '0.75rem',  // 12px
    normal: '1rem',      // 16px
    spacious: '1.5rem',  // 24px
    large: '2rem',       // 32px
  },

  // Margin entre seções
  margin: {
    small: '1rem',      // 16px
    medium: '1.5rem',   // 24px
    large: '2rem',      // 32px
  },
} as const

// ========================================
// TIPOGRAFIA
// ========================================

export const typography = {
  // Títulos de Página
  heading: {
    h1: {
      size: '1.5rem',      // 24px
      weight: '700',       // bold
      lineHeight: '2rem',
    },
    h2: {
      size: '1.25rem',     // 20px
      weight: '600',       // semibold
      lineHeight: '1.75rem',
    },
    h3: {
      size: '1.125rem',    // 18px
      weight: '600',       // semibold
      lineHeight: '1.75rem',
    },
  },

  // Corpo de Texto
  body: {
    label: {
      size: '0.875rem',    // 14px
      weight: '500',       // medium
    },
    normal: {
      size: '0.875rem',    // 14px
      weight: '400',       // normal
    },
    small: {
      size: '0.75rem',     // 12px
      weight: '400',       // normal
    },
  },

  // Números/Estatísticas
  stats: {
    large: {
      size: '1.875rem',    // 30px
      weight: '700',       // bold
    },
    medium: {
      size: '1.5rem',      // 24px
      weight: '600',       // semibold
    },
  },
} as const

// ========================================
// SOMBRAS
// ========================================

export const shadows = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
} as const

// ========================================
// BORDAS
// ========================================

export const borders = {
  radius: {
    sm: '0.375rem',    // 6px
    md: '0.5rem',      // 8px
    lg: '0.75rem',     // 12px
    xl: '1rem',        // 16px
    full: '9999px',    // círculo/pílula
  },
  width: {
    thin: '1px',
    medium: '2px',
    thick: '4px',
  },
} as const

// ========================================
// TRANSIÇÕES
// ========================================

export const transitions = {
  fast: {
    duration: '150ms',
    timing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
  normal: {
    duration: '200ms',
    timing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
  slow: {
    duration: '300ms',
    timing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
} as const

// ========================================
// Z-INDEX
// ========================================

export const zIndex = {
  base: 0,
  dropdown: 50,
  sticky: 100,
  modal: 1000,
  popover: 1100,
  tooltip: 1200,
} as const

// ========================================
// UTILITIES
// ========================================

/**
 * Gera classes Tailwind para cor de fundo baseada na variante
 */
export const getBackgroundColor = (variant: 'neutral' | 'success' | 'error' | 'info') => {
  const map = {
    neutral: 'bg-japhub-gray-dark',
    success: 'bg-japhub-gray-dark',
    error: 'bg-accent-error',
    info: 'bg-japhub-gray-dark',
  }
  return map[variant]
}

/**
 * Gera classes Tailwind para cor de texto baseada na variante
 */
export const getTextColor = (variant: 'neutral' | 'success' | 'error' | 'info') => {
  const map = {
    neutral: 'text-japhub-black',
    success: 'text-success-700',
    error: 'text-danger-700',
    info: 'text-primary-700',
  }
  return map[variant]
}

/**
 * Gera classes Tailwind para badge baseado na variante
 */
export const getBadgeClasses = (variant: 'neutral' | 'success' | 'error' | 'info') => {
  const map = {
    neutral: 'bg-japhub-gray-dark text-japhub-white',
    success: 'bg-japhub-gray-dark text-white',
    error: 'bg-accent-error text-white',
    info: 'bg-japhub-gray-dark text-white',
  }
  return map[variant]
}

export default {
  colors,
  gradients,
  spacing,
  typography,
  shadows,
  borders,
  transitions,
  zIndex,
  getBackgroundColor,
  getTextColor,
  getBadgeClasses,
}


