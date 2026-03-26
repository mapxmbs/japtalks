/**
 * Ícones da marca (pasta public/icons).
 * Design system JAPHub — sidebar, footer.
 */
const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '';
const ICONS_BASE = `${String(BASE).replace(/\/$/, '')}/icons`;

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  arosPlus1975: iconPath('AROS PLUS JAP 1975.svg'),
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  /** Logotipo Japurá branco horizontal — canto direito do header */
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
} as const;

export default icons;
