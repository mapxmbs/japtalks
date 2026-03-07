/**
 * Ícones SVG da marca (pasta public/icons).
 * Usar em img src ou como background-image.
 */

const ICONS_BASE = '/icons'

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
  /** Mapa com ligações — seletor de estado */
  mapaComLigacoes: iconPath('MAPA COM LIGAÇÕES.svg'),
} as const

export default icons
