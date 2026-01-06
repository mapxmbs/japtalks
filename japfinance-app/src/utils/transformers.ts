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

/**
 * Formata data sem problemas de fuso horário
 * Extrai apenas a parte da data (YYYY-MM-DD) e cria uma data local
 * Garante que a data exibida seja exatamente a mesma do banco de dados
 * 
 * @param dateString - String de data no formato ISO (YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss)
 * @returns String formatada no padrão brasileiro (DD/MM/YYYY) ou 'N/A' se inválida
 */
export const formatDateLocal = (dateString: string | null | undefined): string => {
  if (!dateString) return 'N/A';
  
  try {
    // Extrair apenas a parte da data (YYYY-MM-DD)
    const dateOnly = dateString.split('T')[0];
    const [year, month, day] = dateOnly.split('-').map(Number);
    
    // Validar se os valores são números válidos
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      return 'N/A';
    }
    
    // Criar data local (sem conversão de fuso horário)
    const localDate = new Date(year, month - 1, day);
    
    return localDate.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch (error) {
    console.warn('Erro ao formatar data:', dateString, error);
    return 'N/A';
  }
};

