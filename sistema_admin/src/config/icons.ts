/**
 * Ícones da marca (pasta public/icons).
 * Design system JAPHub — sidebar, header, footer.
 * Usar REACT_APP_BASE_PATH no cliente (CRA só expõe REACT_APP_*) para funcionar atrás do proxy /admin.
 */
const BASE = (typeof process !== 'undefined' && (process.env?.REACT_APP_BASE_PATH || process.env?.PUBLIC_URL)) || '';
const ICONS_BASE = `${BASE.replace(/\/$/, '')}/icons`;

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  /** Repetição logo lateral — textura sutil em cards (padrão JAPHub) */
  repeticaoLogoLateral: iconPath('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
} as const;

export default icons;
