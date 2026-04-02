export const formatCurrencyBRL = (value: number | null | undefined) => {
  if (value === null || value === undefined) return '—';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatPercent = (value: number, fractionDigits = 1) =>
  `${value.toFixed(fractionDigits)}%`;

export const formatCurrencyCompact = (value: number | null | undefined): string => {
  if (value === null || value === undefined) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const truncate = (n: number, decimals: number) => {
    const factor = 10 ** decimals;
    return (Math.floor(n * factor) / factor).toFixed(decimals).replace('.', ',');
  };
  if (abs >= 1_000_000_000) return `${sign}R$ ${truncate(abs / 1_000_000_000, 1)}B`;
  if (abs >= 1_000_000) return `${sign}R$ ${truncate(abs / 1_000_000, 1)}M`;
  if (abs >= 10_000) return `${sign}R$ ${truncate(abs / 1_000, 0)}k`;
  return formatCurrencyBRL(value);
};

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
 * Formata CPF para o padrão brasileiro: 000.000.000-00
 */
export const formatCPF = (cpf: string | null | undefined): string => {
  if (!cpf) return '—';
  
  // Remove tudo que não é dígito
  const digits = cpf.replace(/\D/g, '');
  
  // Limita a 11 dígitos
  const limitedDigits = digits.slice(0, 11);
  
  // Se não tiver dígitos suficientes, retorna sem formatação
  if (limitedDigits.length < 3) return cpf;
  
  // Aplica a máscara: 000.000.000-00
  if (limitedDigits.length <= 3) {
    return limitedDigits;
  } else if (limitedDigits.length <= 6) {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3)}`;
  } else if (limitedDigits.length <= 9) {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3, 6)}.${limitedDigits.slice(6)}`;
  } else {
    return `${limitedDigits.slice(0, 3)}.${limitedDigits.slice(3, 6)}.${limitedDigits.slice(6, 9)}-${limitedDigits.slice(9, 11)}`;
  }
};

/**
 * Retorna o label apropriado para data de vencimento baseado no método de pagamento
 */
export const getDueDateLabel = (paymentMethod?: 'PIX' | 'BOLETO' | 'CARD' | 'TED' | 'TRANSFER' | 'TEF' | 'ENCONTRO_DE_CONTAS' | 'ARQUIVO_BANCARIO' | 'DINHEIRO' | 'DINHEIRO_LOGISTICA' | 'DEBITO_AUTOMATICO' | null): string => {
  switch (paymentMethod) {
    case 'BOLETO':
      return 'Vencimento do boleto';
    case 'CARD':
      return 'Data de pagamento';
    case 'DINHEIRO':
      return 'Data de pagamento';
    case 'DINHEIRO_LOGISTICA':
      return 'Data de pagamento';
    case 'PIX':
      return 'Data limite (PIX)';
    case 'TRANSFER':
      return 'Data limite (TRANSFERÊNCIA)';
    case 'ENCONTRO_DE_CONTAS':
      return 'Data limite (ENCONTRO DE CONTAS)';
    case 'ARQUIVO_BANCARIO':
      return 'Data (ARQUIVO BANCÁRIO)';
    case 'DEBITO_AUTOMATICO':
      return 'Data de vencimento';
    default:
      return 'Data limite';
  }
};

/**
 * Cria uma data local a partir de uma string ISO, evitando problemas de timezone
 * Extrai apenas a parte da data (YYYY-MM-DD) e cria uma data local
 * 
 * @param dateString - String de data no formato ISO (YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss)
 * @returns Date object criado no timezone local ou null se inválida
 */
export const createLocalDate = (dateString: string | null | undefined): Date | null => {
  if (!dateString) return null;
  
  try {
    // Extrair apenas a parte da data (YYYY-MM-DD)
    const dateOnly = dateString.split('T')[0];
    const [year, month, day] = dateOnly.split('-').map(Number);
    
    // Validar se os valores são números válidos
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      return null;
    }
    
    // Criar data local (sem conversão de fuso horário)
    return new Date(year, month - 1, day);
  } catch (error) {
    console.warn('Erro ao criar data local:', dateString, error);
    return null;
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
  const localDate = createLocalDate(dateString);
  if (!localDate) return 'N/A';
  
  return localDate.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

