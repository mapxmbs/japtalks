/**
 * Utilitários para manipulação de datas evitando problemas de timezone
 * Segue a mesma lógica do utilitário createLocalDate do frontend
 */

/**
 * Extrai apenas a parte da data (YYYY-MM-DD) de uma string ISO
 * @param dateString - String de data no formato ISO (YYYY-MM-DD ou YYYY-MM-DDTHH:mm:ss)
 * @returns String no formato YYYY-MM-DD ou null se inválida
 */
export const extractDateOnly = (dateString: string | null | undefined): string | null => {
  if (!dateString || typeof dateString !== 'string') return null;
  
  try {
    // Extrair apenas a parte da data (YYYY-MM-DD)
    const splitResult = dateString.split('T');
    const dateOnly = splitResult[0];
    if (!dateOnly || typeof dateOnly !== 'string') return null;
    // Validar formato YYYY-MM-DD
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
      return null;
    }
    return dateOnly;
  } catch (error) {
    return null;
  }
};

/**
 * Cria uma data local a partir de uma string ISO ou Date, evitando problemas de timezone
 * Extrai apenas a parte da data (YYYY-MM-DD) e cria uma data local
 * Segue a mesma lógica do utilitário createLocalDate do frontend
 * 
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object criado no timezone local ou null se inválida
 */
export const createLocalDate = (dateInput: string | Date | null | undefined): Date | null => {
  if (!dateInput) return null;
  
  try {
    let year: number;
    let month: number;
    let day: number;
    
    // Se for string, extrair YYYY-MM-DD
    if (typeof dateInput === 'string') {
      const dateOnly = extractDateOnly(dateInput);
      if (!dateOnly) return null;
      const parts = dateOnly.split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return null;
      const [y, m, d] = parts;
      if (y === undefined || m === undefined || d === undefined) return null;
      year = y;
      month = m;
      day = d;
    } 
    // Se for Date, extrair a data usando toISOString() para garantir consistência
    else if (dateInput instanceof Date) {
      // Quando Zod converte "2026-01-15" para Date, ele cria como UTC meia-noite
      // Usar toISOString() e extrair YYYY-MM-DD garante que pegamos o dia correto
      const isoString = dateInput.toISOString();
      const dateOnly = extractDateOnly(isoString);
      if (!dateOnly) return null;
      const parts = dateOnly.split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return null;
      const [y, m, d] = parts;
      if (y === undefined || m === undefined || d === undefined) return null;
      year = y;
      month = m;
      day = d;
    } else {
      return null;
    }
    
    // Validar se os valores são números válidos
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      return null;
    }
    
    // Criar data local (sem conversão de fuso horário)
    // month - 1 porque Date usa índice baseado em 0 para meses
    return new Date(year, month - 1, day);
  } catch (error) {
    return null;
  }
};

/**
 * Ajusta uma data para o início do dia (00:00:00.000) em UTC
 * IMPORTANTE: Para capturar TODO o dia, precisamos considerar o timezone do servidor
 * Estratégia: Criar data em UTC para o dia completo, garantindo que capture todas as horas
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no início do dia em UTC ou null se inválida
 */
export const adjustToStartOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  
  // Criar data em UTC para o início do dia
  // Isso garante que capturamos desde 00:00:00 UTC do dia selecionado
  // até 23:59:59 UTC do mesmo dia, cobrindo todas as horas possíveis
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
};

/**
 * Ajusta uma data para o fim do dia (23:59:59.999) em UTC
 * IMPORTANTE: Para capturar TODO o dia, precisamos considerar o timezone do servidor
 * Estratégia: Criar data em UTC para o dia completo, garantindo que capture todas as horas
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no fim do dia em UTC ou null se inválida
 */
export const adjustToEndOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  
  // Criar data em UTC para o fim do dia
  // Isso garante que capturamos até 23:59:59.999 UTC do dia selecionado
  // Cobrindo todas as horas possíveis do dia
  return new Date(Date.UTC(year, month, day, 23, 59, 59, 999));
};
