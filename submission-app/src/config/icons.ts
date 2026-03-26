/**
 * Ícones SVG da marca (pasta public/icons) — mesmo padrão do Dashboard e JapStation:
 * `import.meta.env.BASE_URL` + `icons/`.
 *
 * No gateway 5175 a URL fica `http://localhost:5175/submission/icons/...` (mesma origem
 * que a página), o que permite `mask-image` no footer (`HubArosFooter`) e alinha ao resto dos apps.
 * O bypass antigo para :5174 quebrava a máscara por CORS cross-origin.
 */
const BASE =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL + 'icons/'
    : '/submission/icons/'

function p(name: string): string {
  return BASE + encodeURIComponent(name)
}

export const icons = {
  logoJapuraHorizontal: p('LOGOTIPO JAPURÁ BRANCO HORIZONTAL SVG.svg'),
  logoJapuraVertical: p('LOGOTIPO JAPURÁ BRANCO VERTICAL SVG.svg'),
  logoJaphub: p('LOGO JAPHUB SVG.svg'),
  sloganHorizontal: p('SLOGAN REDE QUADRICULADO - HORIZONTAL SVG.svg'),
  arosPlus1975: p('AROS PLUS JAP 1975.svg'),
  japurabilidadeHorizontal: p('JAPURABILIDADE HORIZONTAL SVG.svg'),
  circuloJapurabilidade: p('CIRCULO JAPURABILIDADE.svg'),
  repeticaoLogoLateral: p('REPETIÇÃO DE LOGO LATERAL SVG.svg'),
  mapaComLigacoes: p('MAPA COM LIGAÇÕES.svg'),
} as const

export default icons
