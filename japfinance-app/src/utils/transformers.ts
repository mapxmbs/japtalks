export const formatCurrencyBRL = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatPercent = (value: number, fractionDigits = 1) =>
  `${value.toFixed(fractionDigits)}%`;

/**
 * Formata CNPJ para o padrão brasileiro: 00.000.000/0000-00
 */
export const formatCNPJ = (cnpj: string | null | undefined): string => {
  if (!cnpj) return '—';
  
  // Remove tudo que não é dígito
  const digits = cnpj.replace(/\D/g, '');
  
  // Limita a 14 dígitos
  const limitedDigits = digits.slice(0, 14);
  
  // Se não tiver dígitos suficientes, retorna sem formatação
  if (limitedDigits.length < 2) return cnpj;
  
  // Aplica a máscara: 00.000.000/0000-00
  if (limitedDigits.length <= 2) {
    return limitedDigits;
  } else if (limitedDigits.length <= 5) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2)}`;
  } else if (limitedDigits.length <= 8) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5)}`;
  } else if (limitedDigits.length <= 12) {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8)}`;
  } else {
    return `${limitedDigits.slice(0, 2)}.${limitedDigits.slice(2, 5)}.${limitedDigits.slice(5, 8)}/${limitedDigits.slice(8, 12)}-${limitedDigits.slice(12, 14)}`;
  }
};

/**
 * Retorna o label apropriado para data de vencimento baseado no método de pagamento
 */
export const getDueDateLabel = (paymentMethod?: 'PIX' | 'BOLETO' | 'CARD' | 'TED' | 'TRANSFER' | 'TEF' | null): string => {
  switch (paymentMethod) {
    case 'BOLETO':
      return 'Vencimento do boleto';
    case 'CARD':
      return 'Data de pagamento';
    case 'PIX':
      return 'Data limite (PIX)';
    case 'TED':
      return 'Data limite (TED)';
    case 'TRANSFER':
      return 'Data limite (Transferência)';
    case 'TEF':
      return 'Data limite (TEF)';
    default:
      return 'Data limite';
  }
};

