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
    // Se for Date, extrair componentes locais diretamente (evita problemas de timezone)
    else if (dateInput instanceof Date) {
      // IMPORTANTE: Usar métodos locais (getFullYear, getMonth, getDate) 
      // em vez de toISOString() para evitar problemas de timezone
      // Quando Zod converte "2026-01-15" para Date, pode interpretar como UTC
      // mas queremos usar os componentes locais do servidor
      year = dateInput.getFullYear();
      month = dateInput.getMonth() + 1; // getMonth retorna 0-11, precisamos 1-12
      day = dateInput.getDate();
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
 * Ajusta uma data para o início do dia (00:00:00.000) no timezone local, convertida para UTC
 * IMPORTANTE: Cria a data no timezone local e converte para UTC para comparar com PostgreSQL
 * Exemplo: Se servidor está em UTC-3 e usuário seleciona 15/01/2026:
 *   - Início do dia local: 15/01/2026 00:00:00 UTC-3
 *   - Convertido para UTC: 15/01/2026 03:00:00 UTC
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no início do dia convertido para UTC ou null se inválida
 */
export const adjustToStartOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  
  // Criar data no timezone local (00:00:00 do dia selecionado)
  const localStartOfDay = new Date(year, month, day, 0, 0, 0, 0);
  
  // Converter para UTC para comparar com banco PostgreSQL
  // O Date object já representa o momento correto, apenas precisamos garantir
  // que quando comparado com o banco (que armazena em UTC), funcione corretamente
  return localStartOfDay;
};

/**
 * Ajusta uma data para o fim do dia (23:59:59.999) no timezone local, convertida para UTC
 * IMPORTANTE: Cria a data no timezone local e converte para UTC para comparar com PostgreSQL
 * Exemplo: Se servidor está em UTC-3 e usuário seleciona 15/01/2026:
 *   - Fim do dia local: 15/01/2026 23:59:59 UTC-3
 *   - Convertido para UTC: 16/01/2026 02:59:59 UTC
 * @param dateInput - String de data no formato ISO ou objeto Date
 * @returns Date object no fim do dia convertido para UTC ou null se inválida
 */
export const adjustToEndOfDay = (dateInput: string | Date | null | undefined): Date | null => {
  const localDate = createLocalDate(dateInput);
  if (!localDate) return null;
  
  const year = localDate.getFullYear();
  const month = localDate.getMonth();
  const day = localDate.getDate();
  
  // Criar data no timezone local (23:59:59.999 do dia selecionado)
  const localEndOfDay = new Date(year, month, day, 23, 59, 59, 999);
  
  // O Date object já representa o momento correto no timezone local
  // Quando comparado com o banco (que armazena em UTC), o Prisma/PostgreSQL
  // faz a conversão automaticamente
  return localEndOfDay;
};
