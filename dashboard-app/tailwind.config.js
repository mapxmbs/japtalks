import { createRequire } from 'module'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const require = createRequire(import.meta.url)

// Preset do @japhub/ui: caminho do monorepo (funciona com workspace file:../packages/ui)
const uiPresetPath = resolve(__dirname, '../packages/ui/tailwind.preset.js')

/** @type {import('tailwindcss').Config} */
export default {
  presets: [require(uiPresetPath)],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./node_modules/@japhub/ui/dist/**/*.js",
    "../shared/designTokens.ts",
    "../shared/components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Japurá IDV 2025 - Manual Rápido (paleta oficial)
        japhub: {
          black: '#000000',        // Preto - texto principal, títulos
          'gray-dark': '#202121',  // Cinza escuro oficial - elementos ativos, botões, sidebar
          'gray-medium': '#827f7f', // Cinza médio - texto secundário, bordas
          'gray-light': '#F0EFEE',  // Cinza suave - background geral
          white: '#FFFFFF',         // Branco - cards, contraste
          // Aliases semânticos JapStation (mesmos hex — classes text-japhub-text, bg-japhub-bg, etc.)
          text: '#202121',
          bg: '#F0EFEE',
          'section-label': '#6B7280',
          'card-bg': '#FFFFFF',
          'sidebar-active': '#3A3A3A',
        },
        // Contextual Accents (5% of design)
        accent: {
          success: '#059669',      // Sucesso, aprovação
          error: '#DC2626',        // Erro, exclusão, rejeição
          info: '#2563EB',         // Informação, links
        },
        // Semantic Colors (mapped to JapHub palette)
        primary: {
          50: '#F0EFEE',
          100: '#E5E4E3',
          200: '#CCCBCA',
          300: '#B3B2B1',
          400: '#9A9998',
          500: '#827F7F',  // JapHub gray-medium
          600: '#676565',
          700: '#4D4C4C',
          800: '#202121',  // JapHub gray-dark
          900: '#000000',  // JapHub black
        },
        success: {
          50: '#F0FDF4',
          100: '#DCFCE7',
          200: '#BBF7D0',
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#059669',  // Accent success
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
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
        danger: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          200: '#FECACA',
          300: '#FCA5A5',
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',  // Accent error
          700: '#B91C1C',
          800: '#991B1B',
          900: '#7F1D1D',
        },
        gray: {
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
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display-xl': ['2.25rem', { lineHeight: '1.2', fontWeight: '800' }],
        'display-lg': ['1.875rem', { lineHeight: '1.25', fontWeight: '800' }],
        'display-md': ['1.5rem', { lineHeight: '1.3', fontWeight: '700' }],
        'display-sm': ['1.25rem', { lineHeight: '1.35', fontWeight: '700' }],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'bounce-in': 'bounceIn 0.6s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0.3)', opacity: '0' },
          '50%': { transform: 'scale(1.05)' },
          '70%': { transform: 'scale(0.9)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
    },
  },
  plugins: [],
}
