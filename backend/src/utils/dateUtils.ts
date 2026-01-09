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
  if (!dateString) return null;
  
  try {
    // Extrair apenas a parte da data (YYYY-MM-DD)
    const dateOnly = dateString.split('T')[0];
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
    let dateOnly: string | null = null;
    
    // Se for string, extrair YYYY-MM-DD
    if (typeof dateInput === 'string') {
      dateOnly = extractDateOnly(dateInput);
    } 
    // Se for Date, converter para string ISO e extrair YYYY-MM-DD
    else if (dateInput instanceof Date) {
      // Usar toISOString() para garantir formato consistente
      dateOnly = extractDateOnly(dateInput.toISOString());
    }
    
    if (!dateOnly) return null;
    
    const [year, month, day] = dateOnly.split('-').map(Number);
    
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
 * Ajusta uma data para o início do dia (00:00:00.000) no timezone local
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no início do dia ou null se inválida
 */
export const adjustToStartOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  return new Date(year, month, day, 0, 0, 0, 0);
};

/**
 * Ajusta uma data para o fim do dia (23:59:59.999) no timezone local
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no fim do dia ou null se inválida
 */
export const adjustToEndOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  return new Date(year, month, day, 23, 59, 59, 999);
};
