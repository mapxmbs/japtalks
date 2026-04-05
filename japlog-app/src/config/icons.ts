/**
 * Ícones da marca (pasta public/icons).
 * Design system JAPHub — topbar, footer.
 */
const ICONS_BASE = '/icons';

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  /** Aros Plus JAP 1975 — footer padrão (igual auth e outros apps) */
  arosPlus1975: iconPath('AROS PLUS JAP 1975.svg'),
} as const;

export default icons;
