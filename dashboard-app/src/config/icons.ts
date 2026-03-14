/**
 * Ícones da marca (pasta public/icons).
 * Design system JAPHub — sidebar, cards com textura.
 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || ''
const ICONS_BASE = `${BASE.replace(/\/$/, '')}/icons`

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`
}

export const icons = {
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  /** Logotipo Japurá branco horizontal — canto direito do header */
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  /** Repetição logo lateral — textura sutil em cards (padrão JAPHub) */
  repeticaoLogoLateral: iconPath('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
  /** Slogan horizontal — footer padronizado (igual sistema_admin e submission-app) */
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
} as const

export default icons
