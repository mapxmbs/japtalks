/**
 * Estilos padronizados para containers do JAPStation
 * Garante consistência visual em todo o sistema
 */

// Container principal (cards grandes, seções)
export const CONTAINER_STYLES = {
  // Base: borda, fundo, sombra, bordas arredondadas
  base: 'rounded-2xl border border-zinc-200 bg-white shadow-xl',
  // Com animação de hover
  interactive: 'rounded-2xl border border-zinc-200 bg-white shadow-xl transition-all duration-200 hover:shadow-2xl',
  // Overflow hidden (para conteúdo com bordas internas)
  clipped: 'rounded-2xl border border-zinc-200 bg-white shadow-xl overflow-hidden',
};

// Padding padrão para containers
export const CONTAINER_PADDING = {
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

// Títulos de seção
export const SECTION_TITLE = {
  // H2 - títulos de seção principal
  h2: 'text-lg font-semibold text-zinc-900',
  // H3 - subtítulos
  h3: 'text-base font-semibold text-zinc-800',
  // H4 - títulos menores
  h4: 'text-sm font-semibold text-zinc-700',
};

// Texto corrido
export const TEXT_STYLES = {
  // Texto principal
  body: 'text-sm text-zinc-700 leading-relaxed',
  // Texto secundário/descrição
  muted: 'text-sm text-zinc-500',
  // Texto pequeno (labels, hints)
  small: 'text-xs text-zinc-500',
  // Labels de formulário
  label: 'text-sm font-medium text-zinc-600',
};

// Espaçamento entre elementos
export const SPACING = {
  // Entre título e conteúdo
  titleContent: 'mb-4',
  // Entre seções
  sections: 'space-y-6',
  // Entre itens de lista
  listItems: 'space-y-3',
};

// Cards internos (dentro de containers)
export const INNER_CARD_STYLES = {
  base: 'rounded-xl border border-zinc-200 bg-zinc-50 p-4',
  interactive: 'rounded-xl border border-zinc-200 bg-zinc-50 p-4 transition-all duration-200 hover:bg-zinc-100 hover:border-zinc-300 cursor-pointer',
  dashed: 'rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 p-4',
};

// Classes combinadas prontas para uso
export const PRESET = {
  // Section com título
  section: `${CONTAINER_STYLES.base} ${CONTAINER_PADDING.md}`,
  // Section interativa
  sectionInteractive: `${CONTAINER_STYLES.interactive} ${CONTAINER_PADDING.md}`,
  // Título de seção com espaçamento
  sectionTitle: `${SECTION_TITLE.h2} ${SPACING.titleContent}`,
};
