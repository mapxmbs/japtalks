/**
 * Parser de linha digitável de guias de arrecadação (convênio)
 * Padrão FEBRABAN - 48 dígitos
 */

export interface ParsedBarcodeData {
  valor: number | null;
  vencimento: string | null; // formato YYYY-MM-DD
  segmento: string;
  codigoConvenio: string;
  linhaOriginal: string;
  isValid: boolean;
  tipo: 'convenio' | 'boleto' | 'desconhecido';
}

// Segmentos de arrecadação (FEBRABAN)
const SEGMENTOS: Record<string, string> = {
  '1': 'Prefeituras',
  '2': 'Saneamento',
  '3': 'Energia/Gás',
  '4': 'Telecomunicações',
  '5': 'Órgãos governamentais',
  '6': 'Carnes e assemelhados',
  '7': 'Multas de trânsito',
  '9': 'Uso exclusivo do banco',
};

/**
 * Remove caracteres não numéricos da linha digitável
 */
function sanitizeBarcode(linha: string): string {
  return linha.replace(/[\s.\-]/g, '');
}

/**
 * Calcula módulo 10 para validação de dígitos verificadores
 */
function calcMod10(bloco: string): number {
  let soma = 0;
  let multiplicador = 2;
  
  for (let i = bloco.length - 1; i >= 0; i--) {
    let resultado = parseInt(bloco[i]) * multiplicador;
    if (resultado > 9) {
      resultado = Math.floor(resultado / 10) + (resultado % 10);
    }
    soma += resultado;
    multiplicador = multiplicador === 2 ? 1 : 2;
  }
  
  const resto = soma % 10;
  return resto === 0 ? 0 : 10 - resto;
}

/**
 * Calcula módulo 11 para validação de dígitos verificadores
 */
function calcMod11(bloco: string): number {
  let soma = 0;
  let multiplicador = 2;
  
  for (let i = bloco.length - 1; i >= 0; i--) {
    soma += parseInt(bloco[i]) * multiplicador;
    multiplicador = multiplicador === 9 ? 2 : multiplicador + 1;
  }
  
  const resto = soma % 11;
  if (resto === 0 || resto === 1) return 0;
  if (resto === 10) return 1;
  return 11 - resto;
}

/**
 * Converte linha digitável de convênio (48 dígitos) para código de barras (44 dígitos)
 * A linha digitável tem 4 campos de 12 dígitos (11 dados + 1 DV)
 * O código de barras tem 44 dígitos (concatenação dos 11 dígitos de cada campo)
 */
function linhaDigitavelToCodigoBarras(linhaDigitavel: string): string {
  // Cada campo tem 12 dígitos: 11 de dados + 1 DV (último dígito)
  const campo1 = linhaDigitavel.substring(0, 11);  // Remove DV (posição 11)
  const campo2 = linhaDigitavel.substring(12, 23); // Remove DV (posição 23)
  const campo3 = linhaDigitavel.substring(24, 35); // Remove DV (posição 35)
  const campo4 = linhaDigitavel.substring(36, 47); // Remove DV (posição 47)
  
  return campo1 + campo2 + campo3 + campo4;
}

/**
 * Parseia linha digitável de convênio (48 dígitos)
 * 
 * Estrutura do CÓDIGO DE BARRAS (44 dígitos):
 * - Posição 1: Identificador do produto (8 = arrecadação)
 * - Posição 2: Identificador do segmento (1-9)
 * - Posição 3: Identificador de valor (6 = valor efetivo, 7 = quantidade, 8/9 = referência)
 * - Posição 4: Dígito verificador geral
 * - Posições 5-15: Valor (11 dígitos, últimos 2 são centavos)
 * - Posições 16-44: Campo livre (identificação da empresa, vencimento, etc.)
 * 
 * A LINHA DIGITÁVEL (48 dígitos) é o código de barras dividido em 4 campos de 11 dígitos,
 * cada um com um DV adicional no final (totalizando 48 dígitos).
 */
function parseConvenio(digitos: string): ParsedBarcodeData {
  const result: ParsedBarcodeData = {
    valor: null,
    vencimento: null,
    segmento: 'Desconhecido',
    codigoConvenio: '',
    linhaOriginal: digitos,
    isValid: false,
    tipo: 'convenio',
  };

  // Verificar identificador de produto (deve ser 8)
  if (digitos[0] !== '8') {
    return result;
  }

  // Reconstruir código de barras (44 dígitos) a partir da linha digitável (48 dígitos)
  const codigoBarras = linhaDigitavelToCodigoBarras(digitos);
  
  // Extrair segmento (posição 2 do código de barras, índice 1)
  const segmentoCode = codigoBarras[1];
  result.segmento = SEGMENTOS[segmentoCode] || 'Outros';

  // Identificador de valor real/referência (posição 3 do código de barras, índice 2)
  const identificadorValor = codigoBarras[2];

  // Extrair valor (posições 5-15 do código de barras, índices 4-14)
  // 11 dígitos, onde os 2 últimos são centavos
  // Identificadores: 6/7 = valor efetivo, 8/9 = valor referência (mesma posição no barcode)
  if (['6', '7', '8', '9'].includes(identificadorValor)) {
    try {
      const valorStr = codigoBarras.substring(4, 15);
      const valorCentavos = parseInt(valorStr, 10);
      if (!isNaN(valorCentavos) && valorCentavos > 0) {
        result.valor = valorCentavos / 100;
      }
    } catch {
      // Ignorar erro de parsing
    }
  }

  // Código do convênio (campo livre, posições 16-44 do código de barras)
  // Os primeiros 8 dígitos do campo livre geralmente identificam o órgão
  result.codigoConvenio = codigoBarras.substring(15, 23);

  // Tentar extrair data de vencimento do campo livre
  // Formatos possíveis: AAAAMMDD, DDMMAAAA, AAMMDD
  // IMPORTANTE: Validar que a data é recente (guias não vencem há mais de 1 ano atrás nem daqui a 2+ anos)
  try {
    const now = new Date();
    const minDate = new Date(now.getFullYear() - 1, now.getMonth(), 1); // 1 ano atrás
    const maxDate = new Date(now.getFullYear() + 2, 11, 31); // 2 anos no futuro

    const isDateReasonable = (ano: number, mes: number, dia: number): string | null => {
      if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
      const dataStr = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
      const dataTest = new Date(dataStr + 'T12:00:00');
      if (isNaN(dataTest.getTime())) return null;
      // Verificar se a data é razoável para um vencimento de guia
      if (dataTest < minDate || dataTest > maxDate) return null;
      return dataStr;
    };

    // Campo livre começa na posição 16 (índice 15) do código de barras
    const campoLivre = codigoBarras.substring(15);
    
    // Primeiro, tentar formato AAMMDD (6 dígitos) - comum em guias de ISS
    const possibleAAMMDDPositions = [
      campoLivre.substring(8, 14),  // Posição comum em guias de ISS (ex: 260112 = 12/01/2026)
      campoLivre.substring(0, 6),   // Início do campo livre
      campoLivre.substring(6, 12),  // Posição alternativa
      campoLivre.substring(10, 16), // Outra posição
    ];

    for (const possibleDate of possibleAAMMDDPositions) {
      if (/^\d{6}$/.test(possibleDate)) {
        const anoShort = parseInt(possibleDate.substring(0, 2), 10);
        const mes = parseInt(possibleDate.substring(2, 4), 10);
        const dia = parseInt(possibleDate.substring(4, 6), 10);
        const ano = 2000 + anoShort;
        
        const dataStr = isDateReasonable(ano, mes, dia);
        if (dataStr) {
          result.vencimento = dataStr;
          break;
        }
      }
    }
    
    // Se não encontrou no formato AAMMDD, tentar AAAAMMDD (8 dígitos)
    if (!result.vencimento) {
      const possibleAAAAMMDDPositions = [
        campoLivre.substring(0, 8),
        campoLivre.substring(8, 16),
        campoLivre.substring(4, 12),
        campoLivre.substring(12, 20),
      ];

      for (const possibleDate of possibleAAAAMMDDPositions) {
        if (/^\d{8}$/.test(possibleDate)) {
          // Tentar formato AAAAMMDD
          let ano = parseInt(possibleDate.substring(0, 4), 10);
          let mes = parseInt(possibleDate.substring(4, 6), 10);
          let dia = parseInt(possibleDate.substring(6, 8), 10);

          let dataStr = isDateReasonable(ano, mes, dia);
          if (dataStr) {
            result.vencimento = dataStr;
            break;
          }
          
          // Tentar formato DDMMAAAA
          dia = parseInt(possibleDate.substring(0, 2), 10);
          mes = parseInt(possibleDate.substring(2, 4), 10);
          ano = parseInt(possibleDate.substring(4, 8), 10);
          
          dataStr = isDateReasonable(ano, mes, dia);
          if (dataStr) {
            result.vencimento = dataStr;
            break;
          }
        }
      }
    }
  } catch {
    // Ignorar erro de parsing de data
  }

  result.isValid = true;
  return result;
}

/**
 * Parseia linha digitável de boleto bancário (47 dígitos)
 * Estrutura diferente do convênio
 */
function parseBoleto(digitos: string): ParsedBarcodeData {
  const result: ParsedBarcodeData = {
    valor: null,
    vencimento: null,
    segmento: 'Boleto bancário',
    codigoConvenio: '',
    linhaOriginal: digitos,
    isValid: false,
    tipo: 'boleto',
  };

  try {
    // Código do banco (primeiros 3 dígitos)
    const codigoBanco = digitos.substring(0, 3);
    result.codigoConvenio = codigoBanco;

    // Fator de vencimento (posições 33-36 na linha digitável)
    const fatorVencimento = parseInt(digitos.substring(33, 37), 10);
    
    if (fatorVencimento > 0) {
      const dataBase = new Date(1997, 9, 7); // 07/10/1997
      let dataVencimento = new Date(dataBase.getTime() + fatorVencimento * 24 * 60 * 60 * 1000);
      
      // FEBRABAN: fator de vencimento resetou após 9999 (21/02/2025).
      // Novo ciclo: fator 1000 = 22/02/2025, equivale a somar 9000 dias ao fator.
      const limiteReset = new Date(2025, 1, 22); // 22/02/2025
      if (dataVencimento < limiteReset) {
        dataVencimento = new Date(dataBase.getTime() + (fatorVencimento + 9000) * 24 * 60 * 60 * 1000);
      }
      
      result.vencimento = dataVencimento.toISOString().split('T')[0];
    }

    // Valor (posições 37-46 no código de barras)
    // Na linha digitável: últimos 10 dígitos
    const valorStr = digitos.substring(37, 47);
    const valorCentavos = parseInt(valorStr, 10);
    if (!isNaN(valorCentavos) && valorCentavos > 0) {
      result.valor = valorCentavos / 100;
    }

    result.isValid = true;
  } catch {
    // Ignorar erros
  }

  return result;
}

/**
 * Função principal para parsear linha digitável
 * Detecta automaticamente se é convênio (48 dígitos) ou boleto (47 dígitos)
 */
export function parseLinhaDigitavel(linha: string): ParsedBarcodeData {
  const digitos = sanitizeBarcode(linha);

  // Resultado padrão para linha inválida
  const invalidResult: ParsedBarcodeData = {
    valor: null,
    vencimento: null,
    segmento: 'Desconhecido',
    codigoConvenio: '',
    linhaOriginal: linha,
    isValid: false,
    tipo: 'desconhecido',
  };

  // Verificar comprimento
  if (digitos.length === 48) {
    // Guia de arrecadação (convênio)
    return parseConvenio(digitos);
  } else if (digitos.length === 47) {
    // Boleto bancário
    return parseBoleto(digitos);
  }

  return invalidResult;
}

/**
 * Valida se uma string é uma linha digitável válida
 */
export function isLinhaDigitavelValida(linha: string): boolean {
  const digitos = sanitizeBarcode(linha);
  return digitos.length === 48 || digitos.length === 47;
}

/**
 * Formata uma linha digitável para exibição
 */
export function formatLinhaDigitavel(linha: string): string {
  const digitos = sanitizeBarcode(linha);
  
  if (digitos.length === 48) {
    // Formato convênio: XXXXXXXXXXXX XXXXXXXXXXXX XXXXXXXXXXXX XXXXXXXXXXXX
    return `${digitos.substring(0, 12)} ${digitos.substring(12, 24)} ${digitos.substring(24, 36)} ${digitos.substring(36, 48)}`;
  } else if (digitos.length === 47) {
    // Formato boleto: XXXXX.XXXXX XXXXX.XXXXXX XXXXX.XXXXXX X XXXXXXXXXXXXXX
    return `${digitos.substring(0, 5)}.${digitos.substring(5, 10)} ${digitos.substring(10, 15)}.${digitos.substring(15, 21)} ${digitos.substring(21, 26)}.${digitos.substring(26, 32)} ${digitos.substring(32, 33)} ${digitos.substring(33, 47)}`;
  }
  
  return linha;
}
