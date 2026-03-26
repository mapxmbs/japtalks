/**
 * Ícones da marca (pasta public/icons).
 * Design system JAPHub — sidebar, header, footer.
 * Caminho absoluto a partir da raiz para carregar mesmo com base path /admin.
 */
const BASE = (typeof process !== 'undefined' && (process.env?.REACT_APP_BASE_PATH || process.env?.PUBLIC_URL)) || '';
const ICONS_BASE = BASE ? `${BASE.replace(/\/$/, '')}/icons` : '/icons';

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  /** Logotipo Japurá branco horizontal — canto direito do header */
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  /** ARO 1 — ícone alternativo (painel Usuários, etc.) */
  aro1: iconPath('ARO 1 - SVG.svg'),
  /** ARO 2 — ícone alternativo (título Permissões, etc.) */
  aro2: iconPath('ARO 2 - SVG.svg'),
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  sloganHorizontal: iconPath('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  /** Aros Plus JAP 1975 — footer padrão JapStation (máscara) */
  arosPlus1975: iconPath('AROS PLUS JAP 1975.svg'),
  /** Repetição logo lateral — textura sutil em cards (padrão JAPHub) */
  repeticaoLogoLateral: iconPath('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
} as const;

export default icons;
