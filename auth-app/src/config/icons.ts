/**
 * Ícones da marca Japurá/JAPHub (pasta public/icons).
 */

const ICONS_BASE = '/icons';

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  /** Logo JAPHub (cubinho) */
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
  /** Aros Plus JAP 1975 — marca acima do login */
  arosPlus1975: iconPath('AROS PLUS JAP 1975.svg'),
  /** Logotipo Japurá branco horizontal */
  logoJapuraHorizontal: iconPath('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  /** Círculo Japurabilidade — textura de fundo */
  circuloJapurabilidade: iconPath('CIRCULO JAPURABILIDADE.svg'),
  /** Padrão de alinhamento — textura de fundo (tela inicial) */
  padraoAlinhamento: iconPath('PADRÃO DE ALINHAMENTO SVG.svg'),
  /** Repetição logo lateral — textura sutil em cards (padrão JAPHub) */
  repeticaoLogoLateral: iconPath('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
  /** ARO 1 — ícone para módulos bloqueados (ciclo 1) */
  aro1: iconPath('ARO 1 - SVG.svg'),
  /** ARO 2 — ícone para módulos bloqueados (ciclo 2) */
  aro2: iconPath('ARO 2 - SVG.svg'),
  /** ARO 3 — ícone para módulos bloqueados (ciclo 3) */
  aro3: iconPath('ARO 3 - SVG.svg'),
} as const;

export default icons;
