/**
 * JAPHub Design System - Tailwind CSS preset
 * Use: preset: [require('@japhub/ui/tailwind.preset.js')]
 *
 * Nota: Os valores de design (cores, radius, spacing, motion, shadows) têm como
 * fonte de verdade os tokens em src/tokens/. Ao alterar o design system,
 * atualize os tokens e mantenha este preset em sincronia (ou gere o preset
 * a partir dos tokens no build).
 */
module.exports = {
  theme: {
    extend: {
      colors: {
        japhub: {
          black: '#000000',
          /** Cinza escuro oficial (sidebar, botões, texto primário) */
          'gray-dark': '#202121',
          /** Cinza escuro legado — evitar; preferir gray-dark */
          'gray-dark-legacy': '#3E3F40',
          'gray-medium': '#827F7F',
          'gray-light': '#F0EFEE',
          white: '#FFFFFF',
          /** Alias do gray-dark (sidebar e áreas escuras) */
          sidebar: '#202121',
        },
        success: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        error: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        info: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
        },
        neutral: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },
      },
      screens: {
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
        '2xl': '1536px',
      },
      spacing: {
        // 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80
        0: '0',
        1: '4px',
        2: '8px',
        3: '12px',
        4: '16px',
        5: '20px',
        6: '24px',
        8: '32px',
        10: '40px',
        12: '48px',
        16: '64px',
        20: '80px',
      },
      borderRadius: {
        'japhub-sm': '8px',
        'japhub-md': '12px',
        'japhub-lg': '16px',
        'japhub-xl': '20px',
        'japhub-2xl': '24px',
        'japhub-full': '999px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        /** Utilitário Tailwind `font-display` — só família; peso vem de !font-extrabold nos tokens */
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
        extrabold: '800',
      },
      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        'soft-lg': '0 15px 40px rgba(0, 0, 0, 0.08)',
        'japhub-card': '0 8px 30px rgba(130, 127, 127, 0.18)',
        /** Cards brancos: sombra mais marcada */
        'card': '0 8px 24px rgba(0, 0, 0, 0.1), 0 4px 10px rgba(0, 0, 0, 0.06)',
      },
      transitionDuration: {
        'motion-fast': '120ms',
        'motion-base': '200ms',
        'motion-slow': '300ms',
        'motion-page': '250ms',
      },
      keyframes: {
        'japhub-spin': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'japhub-fade-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'japhub-shimmer': {
          '0%': { backgroundPosition: '-450px 0' },
          '100%': { backgroundPosition: '450px 0' },
        },
      },
      animation: {
        'japhub-spin': 'japhub-spin 0.8s linear infinite',
        'japhub-fade-in': 'japhub-fade-in 0.25s ease-out',
        'japhub-shimmer': 'japhub-shimmer 2s infinite linear',
      },
    },
  },
  plugins: [],
};
