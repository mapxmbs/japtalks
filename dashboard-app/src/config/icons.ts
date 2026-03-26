/**
 * Ícones da marca — mesmo padrão de URL do JapStation (`BASE_URL` + `icons/`),
 * para funcionar com `base: '/dashboard/'` atrás do proxy.
 */
const BASE =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL + 'icons/'
    : '/icons/'

function p(name: string): string {
  return BASE + encodeURIComponent(name)
}

export const icons = {
  arosPlus1975: p('AROS PLUS JAP 1975.svg'),
  logoJaphub: p('LOGO JAPHUB SVG.svg'),
  /** Logotipo Japurá branco horizontal — canto direito do header */
  logoJapuraHorizontal: p('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  circuloJapurabilidade: p('CIRCULO JAPURABILIDADE.svg'),
  /** Repetição logo lateral — textura sutil em cards */
  repeticaoLogoLateral: p('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
  /** Slogan horizontal — footer padronizado */
  sloganHorizontal: p('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
} as const

export default icons
