/**
 * Bordas e fundos da tabela de solicitações — contraste e grade legível.
 * japhub-gray-light (#F0EFEE) some no branco; usamos medium com opacidade nas linhas.
 */
export const tableChrome = {
  /** Cartão externo */
  card: 'rounded-2xl border border-japhub-gray-medium/35 bg-white shadow-[0_2px_8px_rgba(32,33,33,0.08)]',
  /** Cabeçalho escuro (marca) — z-index: use headZ ou pinned */
  headCell:
    'sticky top-0 border-b-2 border-japhub-black border-r border-white/15 bg-japhub-gray-dark px-2 py-3',
  headZ: 'z-20',
  headPinned: 'left-0 z-30',
  headCellLast: 'border-r-0',
  headText: 'text-[11px] font-semibold uppercase tracking-wider text-white/95',
  headTextMuted: 'text-white/75',
  /** Células do corpo — grade visível */
  bodyCell: 'align-middle border-r border-b border-japhub-gray-medium/40 bg-inherit px-2 py-2.5',
  bodyCellLast: 'border-r-0',
  /** Linha expandida sob a tabela */
  expandedRow: 'bg-japhub-gray-light',
  expandedCell: 'border-b-2 border-japhub-gray-medium/35 p-0',
} as const;
