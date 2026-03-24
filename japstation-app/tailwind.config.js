import { createRequire } from 'module';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const uiPresetPath = resolve(__dirname, '../packages/ui/tailwind.preset.js');

/** @type {import('tailwindcss').Config} */
/** Design system JAPHub (JapForm / dashboard): preset @japhub/ui + extensões JapStation */
export default {
  presets: [require(uiPresetPath)],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../shared/designTokens.ts',
    '../shared/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        japhub: {
          /** Título e texto principal (alias gray-dark) */
          text: '#202121',
          /** Labels de seção, subtítulos (cinza médio) */
          'section-label': '#6B7280',
          /** Área principal (alias gray-light) */
          bg: '#F0EFEE',
          /** Fundo de cards */
          'card-bg': '#FFFFFF',
          /** Item ativo na sidebar — cinza médio (JAPForm / Sistema Admin) */
          'sidebar-active': '#3A3A3A',
        },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      fontSize: {
        'display-xl': ['2.25rem', { lineHeight: '1.2', fontWeight: '700' }],
        'display-lg': ['1.875rem', { lineHeight: '1.25', fontWeight: '700' }],
        'display-md': ['1.5rem', { lineHeight: '1.3', fontWeight: '700' }],
        'display-sm': ['1.25rem', { lineHeight: '1.35', fontWeight: '700' }],
        /** Números em cards de indicadores (ref. JAPFinance / Sistema Admin) */
        'card-value': ['1.875rem', { lineHeight: '1.2', fontWeight: '700' }],
      },
      boxShadow: {
        /** Sombra em cards — contraste e profundidade (padrão JapStation) */
        card: '0 8px 24px -4px rgba(0, 0, 0, 0.12), 0 6px 12px -4px rgba(0, 0, 0, 0.08)',
        'card-hover': '0 14px 28px -4px rgba(0, 0, 0, 0.16), 0 8px 16px -4px rgba(0, 0, 0, 0.1)',
        /** Sombra mais marcada para cards de indicadores (dashboard) */
        'card-strong': '0 8px 24px -4px rgba(0, 0, 0, 0.14), 0 6px 12px -4px rgba(0, 0, 0, 0.1)',
        'card-strong-hover': '0 16px 32px -4px rgba(0, 0, 0, 0.18), 0 8px 16px -4px rgba(0, 0, 0, 0.12)',
        'japhub-card': '0 8px 24px -4px rgba(0, 0, 0, 0.12), 0 6px 12px -4px rgba(0, 0, 0, 0.08)',
        /** Container grande do dashboard — sombra bem marcada */
        'dashboard-container': '0 20px 48px -8px rgba(0, 0, 0, 0.18), 0 12px 24px -8px rgba(0, 0, 0, 0.12)',
        /** Cards do dashboard (dentro dos containers) — sombra bem marcada + pulinho no hover (japfinance) */
        'dashboard-card': '0 20px 40px -8px rgba(0, 0, 0, 0.22), 0 12px 24px -6px rgba(0, 0, 0, 0.16)',
        'dashboard-card-hover': '0 28px 56px -8px rgba(0, 0, 0, 0.28), 0 16px 32px -6px rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [],
};
