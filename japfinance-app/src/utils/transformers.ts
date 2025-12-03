export const formatCurrencyBRL = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatPercent = (value: number, fractionDigits = 1) =>
  `${value.toFixed(fractionDigits)}%`;

