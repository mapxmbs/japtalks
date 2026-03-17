/** Ícones da marca — design system JAPHub (igual japfleet/japfinance). */
const BASE = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL ? import.meta.env.BASE_URL + 'icons/' : '/icons/';

function p(name: string): string {
  return BASE + encodeURIComponent(name);
}

export const icons = {
  logoJaphub: p('LOGO JAPHUB SVG.svg'),
  circuloJapurabilidade: p('CIRCULO JAPURABILIDADE.svg'),
  arosPlus1975: p('AROS PLUS JAP 1975.svg'),
  /** Slogan horizontal — footer padronizado (igual dashboard-app) */
  sloganHorizontal: p('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
} as const;

export default icons;
