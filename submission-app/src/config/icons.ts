/**
 * Ícones SVG da marca (pasta public/icons).
 * Quando a URL está em /submission/, usa /submission/icons para bater no mesmo servidor.
 * Quando no gateway (5175), carrega da origem 5174. Caso contrário usa /icons.
 */
function getIconsBase(): string {
  if (typeof window === 'undefined') return '/submission/icons'
  if (window.location.port === '5175') {
    const origin5174 = `${window.location.protocol}//${window.location.hostname}:5174`
    return `${origin5174}/submission/icons`
  }
  // App na 5174 com base /submission/ → pedir ícones no mesmo path para o dev server servir
  if (window.location.pathname.startsWith('/submission')) return '/submission/icons'
  return '/icons'
}
const ICONS_BASE = getIconsBase();

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`
}

export const icons = {
  /** Logotipo Japurá branco horizontal — sidebar, hero */
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  /** Logotipo Japurá branco vertical */
  logoJapuraVertical: iconPath('LOGOTIPO JAPURÁ BRANCO VERTICAL SVG.svg'),
  /** Logo JAPHub (símbolo) */
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  /** Slogan horizontal */
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  /** Japurabilidade horizontal */
  japurabilidadeHorizontal: iconPath('JAPURABILIDADE HORIZONTAL SVG.svg'),
  /** Círculo Japurabilidade */
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  /** Repetição logo lateral — textura de fundo para cards */
  repeticaoLogoLateral: iconPath('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
  /** Mapa com ligações — seletor de estado */
  mapaComLigacoes: iconPath('MAPA COM LIGAÇÕES.svg'),
} as const

export default icons
