/**
 * Ícones da marca (pasta public/icons).
 */

const ICONS_BASE = '/icons';

function iconPath(filename: string): string {
  return `${ICONS_BASE}/${encodeURIComponent(filename)}`;
}

export const icons = {
  logoJaphub: iconPath('LOGO JAPHUB SVG.svg'),
} as const;

export default icons;
