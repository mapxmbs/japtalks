/**
 * Parser para extrair dados de guias de ISS a partir do texto extraído de PDF
 * Baseado no formato da Prefeitura de São Paulo e similares
 */

export interface ISSGuiaExtractedData {
  competenciaMes: number | null;
  competenciaAno: number | null;
  valor: number | null;
  vencimento: string | null; // formato YYYY-MM-DD
  linhaDigitavel: string | null;
  codigoVerificacao: string | null;
  inscricaoMunicipal: string | null;
  razaoSocial: string | null;
  cnpj: string | null;
  tipoGuia: 'ISS_PROPRIO' | 'ISS_RETIDO' | 'DESCONHECIDO';
  rawText: string;
  confidence: number; // 0-100, indica confiança na extração
}

/**
 * Lista de meses para conversão
 */
const MESES_MAP: Record<string, number> = {
  'janeiro': 1, 'jan': 1, '01': 1,
  'fevereiro': 2, 'fev': 2, '02': 2,
  'março': 3, 'mar': 3, '03': 3,
  'abril': 4, 'abr': 4, '04': 4,
  'maio': 5, 'mai': 5, '05': 5,
  'junho': 6, 'jun': 6, '06': 6,
  'julho': 7, 'jul': 7, '07': 7,
  'agosto': 8, 'ago': 8, '08': 8,
  'setembro': 9, 'set': 9, '09': 9,
  'outubro': 10, 'out': 10, '10': 10,
  'novembro': 11, 'nov': 11, '11': 11,
  'dezembro': 12, 'dez': 12, '12': 12
};

/**
 * Extrai a linha digitável do texto.
 * Detecta tanto convênio (48 dígitos, começa com 8) quanto boleto bancário (47 dígitos).
 */
function extractLinhaDigitavel(text: string): string | null {
  // === CONVÊNIO (48 dígitos, ex: guias de ISS de SP) ===
  
  // Padrão para linha digitável de convênio (48 dígitos em 4 campos)
  const convenioPattern = /(\d{11,12}[\s.-]*){4}/g;
  const matches = text.match(convenioPattern);
  
  if (matches) {
    for (const match of matches) {
      const digits = match.replace(/[\s.-]/g, '');
      if (digits.length === 48 && digits.startsWith('8')) {
        return digits;
      }
    }
  }
  
  // Tentar padrão alternativo - números separados por espaços
  const altPattern = /8\d{10}[\s.-]?\d[\s.-]?\d{11}[\s.-]?\d[\s.-]?\d{11}[\s.-]?\d[\s.-]?\d{11}[\s.-]?\d/g;
  const altMatches = text.match(altPattern);
  
  if (altMatches) {
    for (const match of altMatches) {
      const digits = match.replace(/[\s.-]/g, '');
      if (digits.length === 48) {
        return digits;
      }
    }
  }
  
  // Procurar por qualquer sequência de 48 dígitos que começa com 8
  const simplePattern = /8\d{47}/g;
  const simpleMatches = text.replace(/[\s.-]/g, '').match(simplePattern);
  
  if (simpleMatches && simpleMatches.length > 0) {
    return simpleMatches[0];
  }
  
  // === BOLETO BANCÁRIO (47 dígitos, ex: guias de Santarém/Caixa) ===
  // Formato: BBBMC.CCCCD DDDDD.DDDDDY EEEEE.EEEEEY F GGGGVVVVVVVVVV
  // (5.5  5.6  5.6  1  14)
  
  // Padrão formatado com pontos e espaços (mais confiável)
  const boletoFormatted = /\d{5}\.?\d{5}\s+\d{5}\.?\d{5,6}\s+\d{5}\.?\d{5,6}\s+\d\s+\d{14}/g;
  const boletoMatches = text.match(boletoFormatted);
  
  if (boletoMatches) {
    for (const match of boletoMatches) {
      const digits = match.replace(/[\s.-]/g, '');
      if (digits.length === 47) {
        const bankCode = parseInt(digits.substring(0, 3), 10);
        const currency = digits[3];
        if (bankCode >= 1 && bankCode <= 999 && currency === '9') {
          return digits;
        }
      }
    }
  }
  
  // Padrão simples para boleto: 47 dígitos com banco válido + moeda BRL (9)
  const cleanedForBoleto = text.replace(/[\s.-]/g, '');
  const boleto47Pattern = /\d{47}/g;
  const boleto47Matches = [...cleanedForBoleto.matchAll(boleto47Pattern)];
  
  for (const m of boleto47Matches) {
    const digits = m[0];
    const bankCode = parseInt(digits.substring(0, 3), 10);
    const currency = digits[3];
    if (bankCode >= 1 && bankCode <= 999 && currency === '9' && !digits.startsWith('8')) {
      return digits;
    }
  }
  
  return null;
}

/**
 * Extrai a competência (mês e ano) do texto
 */
function extractCompetencia(text: string): { mes: number | null; ano: number | null } {
  const result = { mes: null as number | null, ano: null as number | null };
  
  // Padrão: "Competência: 12/2025" ou "Competência: Dezembro/2025" ou "Mês de Competência: 12/2025"
  const competenciaPattern = /compet[êe]ncia[:\s]*(\d{1,2}|\w+)[\/\s-](\d{4})/i;
  const match = text.match(competenciaPattern);
  
  if (match) {
    const mesStr = match[1].toLowerCase();
    const anoStr = match[2];
    
    // Verificar se é número ou texto
    if (/^\d+$/.test(mesStr)) {
      result.mes = parseInt(mesStr, 10);
    } else if (MESES_MAP[mesStr]) {
      result.mes = MESES_MAP[mesStr];
    }
    
    result.ano = parseInt(anoStr, 10);
  }
  
  // Padrão alternativo: "Período de Apuração: 12/2025"
  if (!result.mes || !result.ano) {
    const periodoPattern = /per[íi]odo[\s\w]*apura[çc][ãa]o[:\s]*(\d{1,2}|\w+)[\/\s-](\d{4})/i;
    const periodoMatch = text.match(periodoPattern);
    
    if (periodoMatch) {
      const mesStr = periodoMatch[1].toLowerCase();
      const anoStr = periodoMatch[2];
      
      if (/^\d+$/.test(mesStr)) {
        result.mes = parseInt(mesStr, 10);
      } else if (MESES_MAP[mesStr]) {
        result.mes = MESES_MAP[mesStr];
      }
      
      result.ano = parseInt(anoStr, 10);
    }
  }
  
  // Padrão: "Ref. a 12/2025" ou "Referência: 12/2025"
  if (!result.mes || !result.ano) {
    const refPattern = /ref(?:\.|er[êe]ncia)?[\s.:]*(?:a\s+)?(\d{1,2})[\/\s-](\d{4})/i;
    const refMatch = text.match(refPattern);
    if (refMatch) {
      const mes = parseInt(refMatch[1], 10);
      const ano = parseInt(refMatch[2], 10);
      if (mes >= 1 && mes <= 12 && ano >= 2020 && ano <= 2100) {
        result.mes = mes;
        result.ano = ano;
      }
    }
  }
  
  // Padrão: buscar mês/ano após palavras-chave
  if (!result.mes || !result.ano) {
    const genericPattern = /(\d{1,2})[\s\/.-](\d{4})/g;
    const genericMatches = [...text.matchAll(genericPattern)];
    
    for (const gMatch of genericMatches) {
      const mes = parseInt(gMatch[1], 10);
      const ano = parseInt(gMatch[2], 10);
      
      // Validar que é um mês/ano válido
      if (mes >= 1 && mes <= 12 && ano >= 2020 && ano <= 2100) {
        // Preferir datas que parecem ser competência (não vencimento)
        const beforeText = text.substring(0, gMatch.index).slice(-50).toLowerCase();
        if (beforeText.includes('compet') || beforeText.includes('apura') || beforeText.includes('refer') || beforeText.includes('ref.')) {
          result.mes = mes;
          result.ano = ano;
          break;
        }
      }
    }
  }
  
  return result;
}

/**
 * Valida e formata uma data DD/MM/YYYY para YYYY-MM-DD
 * Retorna null se a data for inválida
 */
function parseAndValidateDate(dia: string, mes: string, ano: string): string | null {
  const d = dia.padStart(2, '0');
  const m = mes.padStart(2, '0');
  const dataStr = `${ano}-${m}-${d}`;
  const data = new Date(dataStr + 'T12:00:00');
  if (isNaN(data.getTime())) return null;
  // Verificar que a data é razoável (não muito antiga)
  if (data.getFullYear() < 2020) return null;
  return dataStr;
}

/**
 * Extrai a data de vencimento do texto
 */
function extractVencimento(text: string): string | null {
  // 1. Padrão direto: "Vencimento: 12/01/2026" ou "Data de Vencimento: 12/01/2026"
  const vencimentoPattern = /vencimento[:\s]*(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/i;
  const match = text.match(vencimentoPattern);
  
  if (match) {
    const result = parseAndValidateDate(match[1], match[2], match[3]);
    if (result) return result;
  }
  
  // 2. Padrão alternativo: "Pagar até: 12/01/2026"
  const pagarAtePattern = /pagar\s*at[ée][:\s]*(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/i;
  const pagarMatch = text.match(pagarAtePattern);
  
  if (pagarMatch) {
    const result = parseAndValidateDate(pagarMatch[1], pagarMatch[2], pagarMatch[3]);
    if (result) return result;
  }
  
  // 3. Padrão: buscar "Data Limite" ou similar
  const dataLimitePattern = /data\s*(?:limite|pagamento|de\s*vencimento)[:\s]*(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/i;
  const limiteMatch = text.match(dataLimitePattern);
  
  if (limiteMatch) {
    const result = parseAndValidateDate(limiteMatch[1], limiteMatch[2], limiteMatch[3]);
    if (result) return result;
  }
  
  // 4. Busca tolerante: encontrar TODAS as ocorrências de "vencimento" e procurar a data DD/MM/YYYY
  //    mais próxima (até 400 caracteres depois), mesmo que haja texto entre eles.
  //    Isso cobre tabelas de boletos bancários onde cabeçalho e dados ficam separados no texto.
  //    Itera por TODAS as ocorrências porque a primeira pode ser "NÃO RECEBER APÓS O VENCIMENTO".
  const lowerText = text.toLowerCase();
  let searchIdx = 0;
  while (true) {
    const vencIdx = lowerText.indexOf('vencimento', searchIdx);
    if (vencIdx < 0) break;
    
    const searchRegion = text.substring(vencIdx, vencIdx + 400);
    const datePattern = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/g;
    const dateMatches = [...searchRegion.matchAll(datePattern)];
    
    for (const dm of dateMatches) {
      const dia = parseInt(dm[1], 10);
      const mes = parseInt(dm[2], 10);
      const ano = parseInt(dm[3], 10);
      if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12 && ano >= 2020) {
        const result = parseAndValidateDate(dm[1], dm[2], dm[3]);
        if (result) return result;
      }
    }
    
    searchIdx = vencIdx + 11;
  }
  
  // 5. Busca por "Valor Cobrado" — em boletos Caixa, o vencimento aparece
  //    na mesma linha/região que "Valor Cobrado" na tabela do recibo do pagador.
  const valorCobradoIdx = lowerText.indexOf('valor cobrado');
  if (valorCobradoIdx >= 0) {
    const regionStart = Math.max(0, valorCobradoIdx - 200);
    const searchRegion = text.substring(regionStart, valorCobradoIdx + 200);
    const datePattern = /(\d{1,2})[\/](\d{1,2})[\/](\d{4})/g;
    const dateMatches = [...searchRegion.matchAll(datePattern)];
    
    for (const dm of dateMatches) {
      const dia = parseInt(dm[1], 10);
      const mes = parseInt(dm[2], 10);
      const ano = parseInt(dm[3], 10);
      if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12 && ano >= 2020) {
        const result = parseAndValidateDate(dm[1], dm[2], dm[3]);
        if (result) return result;
      }
    }
  }
  
  return null;
}

/**
 * Extrai o valor da guia do texto
 */
function extractValor(text: string): number | null {
  /**
   * Converte string de valor brasileiro para número.
   * Retorna null se o valor não parecer monetário (ex: sequência sem vírgula decimal).
   */
  const parseValorBR = (str: string): number | null => {
    // Valor monetário brasileiro deve conter vírgula decimal (ex: 4.799,08 ou 25,88)
    // Números sem vírgula (ex: 98402939739) NÃO são valores monetários
    if (!str.includes(',')) return null;
    
    const valorStr = str
      .replace(/\./g, '') // Remove pontos de milhar
      .replace(',', '.'); // Troca vírgula decimal por ponto
    
    const valor = parseFloat(valorStr);
    if (!isNaN(valor) && valor > 0 && valor < 10_000_000) {
      return valor;
    }
    return null;
  };

  // Padrões específicos (mais confiáveis que busca genérica)
  const valorPatterns = [
    // "Valor total do documento(=) R$ 1.782,31" (guias de Belém e similares)
    /valor\s*total\s*(?:do\s*documento)?\s*\(?[=:]?\)?\s*R?\$?\s*([\d.,]+)/i,
    // "Valor: R$ 25,88" ou "Valor Total: 25,88" ou "Total a Pagar: R$ 25,88"
    /(?:valor\s*(?:total)?|total\s*(?:a\s*)?pagar|valor\s*do\s*documento)[:\s]*R?\$?\s*([\d.,]+)/i,
    /R\$\s*([\d.,]+)\s*(?:valor|total)/i,
    // "Valor Principal R$ 32,10" ou "Valor do imposto"
    /(?:valor\s*(?:do\s*)?(?:principal|imposto)|total\s*do\s*imposto)[:\s]*R?\$?\s*([\d.,]+)/i,
    // "ISSQN R$ 1.782,31" ou "ISS R$ 444,50" (guias ISSQN de municípios)
    /iss(?:qn)?\s*R\$\s*([\d.,]+)/i,
    // "Valor a Pagar R$ 32,10" (boletos bancários)
    /valor\s*a\s*pagar\s*R?\$?\s*([\d.,]+)/i,
    // "Valor Cobrado R$ 444,50"  
    /valor\s*cobrado\s*R?\$?\s*([\d.,]+)/i,
  ];
  
  for (const pattern of valorPatterns) {
    const match = text.match(pattern);
    if (match) {
      const valor = parseValorBR(match[1]);
      if (valor !== null) {
        return valor;
      }
    }
  }
  
  // Buscar por valores em formato brasileiro (obrigatoriamente com vírgula decimal)
  const genericPattern = /([\d]{1,3}(?:\.\d{3})*,\d{2})/g;
  const matches = [...text.matchAll(genericPattern)];
  
  // Pegar o maior valor encontrado (geralmente o total)
  let maxValor = 0;
  for (const m of matches) {
    const valor = parseValorBR(m[1]);
    if (valor !== null && valor > maxValor) {
      maxValor = valor;
    }
  }
  
  return maxValor > 0 ? maxValor : null;
}

/**
 * Extrai o CNPJ do texto
 */
function extractCNPJ(text: string): string | null {
  // Padrão: "CNPJ: 12.345.678/0001-90" ou "CPF/CNPJ: 12345678000190"
  const cnpjPattern = /(?:cnpj|cpf\s*\/?\s*cnpj)[:\s]*(\d{2}[.\s]?\d{3}[.\s]?\d{3}[\/\s]?\d{4}[-.\s]?\d{2})/i;
  const match = text.match(cnpjPattern);
  
  if (match) {
    return match[1].replace(/[\s.-]/g, '').replace(/\//g, '');
  }
  
  // Buscar CNPJ sem label
  const genericCnpjPattern = /(\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2})/g;
  const genericMatch = text.match(genericCnpjPattern);
  
  if (genericMatch && genericMatch.length > 0) {
    return genericMatch[0].replace(/[\s.-]/g, '').replace(/\//g, '');
  }
  
  return null;
}

/**
 * Extrai a inscrição municipal do texto
 */
function extractInscricaoMunicipal(text: string): string | null {
  const pattern = /inscri[çc][ãa]o\s*(?:municipal|ccm)[:\s]*([\d.-]+)/i;
  const match = text.match(pattern);
  
  if (match) {
    return match[1].replace(/[\s.-]/g, '');
  }
  
  return null;
}

/**
 * Extrai a razão social do texto
 */
function extractRazaoSocial(text: string): string | null {
  const patterns = [
    /raz[ãa]o\s*social[:\s]*([^\n\r]+)/i,
    /nome[:\s]*([^\n\r]+)/i,
    /contribuinte[:\s]*([^\n\r]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const razao = match[1].trim();
      // Verificar se não é muito curto ou parece ser outro campo
      if (razao.length > 5 && !razao.match(/^\d+$/)) {
        return razao.substring(0, 100); // Limitar tamanho
      }
    }
  }
  
  return null;
}

/**
 * Determina o tipo de guia (ISS Próprio ou Retido)
 */
function extractTipoGuia(text: string): 'ISS_PROPRIO' | 'ISS_RETIDO' | 'DESCONHECIDO' {
  const textLower = text.toLowerCase();
  
  if (textLower.includes('iss retido') || textLower.includes('issqn retido') || 
      textLower.includes('retido na fonte') || textLower.includes('retenção')) {
    return 'ISS_RETIDO';
  }
  
  if (textLower.includes('iss próprio') || textLower.includes('iss proprio') ||
      textLower.includes('issqn próprio') || textLower.includes('issqn proprio') ||
      textLower.includes('a recolher') || textLower.includes('issqn a recolher')) {
    return 'ISS_PROPRIO';
  }
  
  // Se tem linha digitável começando com 8 (tributos), provavelmente é guia de ISS
  if (textLower.includes('guia') && textLower.includes('iss')) {
    return 'ISS_PROPRIO'; // Default para próprio se não especificado
  }
  
  return 'DESCONHECIDO';
}

/**
 * Calcula a confiança da extração baseado em quantos campos foram encontrados
 */
function calculateConfidence(data: Partial<ISSGuiaExtractedData>): number {
  let score = 0;
  const weights = {
    competenciaMes: 15,
    competenciaAno: 15,
    valor: 25,
    vencimento: 20,
    linhaDigitavel: 15,
    cnpj: 5,
    inscricaoMunicipal: 5
  };
  
  if (data.competenciaMes) score += weights.competenciaMes;
  if (data.competenciaAno) score += weights.competenciaAno;
  if (data.valor) score += weights.valor;
  if (data.vencimento) score += weights.vencimento;
  if (data.linhaDigitavel) score += weights.linhaDigitavel;
  if (data.cnpj) score += weights.cnpj;
  if (data.inscricaoMunicipal) score += weights.inscricaoMunicipal;
  
  return score;
}

/**
 * Função principal para extrair dados de uma guia de ISS a partir do texto do PDF
 * @param text Texto extraído do PDF
 * @returns Dados extraídos da guia
 */
export function parseISSGuiaFromText(text: string): ISSGuiaExtractedData {
  const competencia = extractCompetencia(text);
  const vencimento = extractVencimento(text);
  const valor = extractValor(text);
  const linhaDigitavel = extractLinhaDigitavel(text);
  const cnpj = extractCNPJ(text);
  const inscricaoMunicipal = extractInscricaoMunicipal(text);
  const razaoSocial = extractRazaoSocial(text);
  const tipoGuia = extractTipoGuia(text);
  
  // Debug log para ajudar a identificar problemas de parsing
  console.log('[ISS Parser] Resultado da extração de texto:', {
    competencia,
    vencimento,
    valor,
    linhaDigitavel: linhaDigitavel ? `${linhaDigitavel.substring(0, 12)}...` : null,
    cnpj,
    tipoGuia,
    textLength: text.length,
    primeiros200chars: text.substring(0, 200),
  });
  
  const result: ISSGuiaExtractedData = {
    competenciaMes: competencia.mes,
    competenciaAno: competencia.ano,
    valor,
    vencimento,
    linhaDigitavel,
    codigoVerificacao: null, // Pode ser implementado se necessário
    inscricaoMunicipal,
    razaoSocial,
    cnpj,
    tipoGuia,
    rawText: text,
    confidence: 0
  };
  
  result.confidence = calculateConfidence(result);
  
  return result;
}

/**
 * Tenta extrair/corrigir dados usando a linha digitável (mais confiável que texto OCR)
 * O código de barras é a fonte mais confiável de valor e vencimento.
 */
export function enhanceWithBarcodeData(
  guiaData: ISSGuiaExtractedData, 
  parseBarcode: (linha: string) => { valor: number | null; vencimento: string | null }
): ISSGuiaExtractedData {
  if (guiaData.linhaDigitavel) {
    const barcodeData = parseBarcode(guiaData.linhaDigitavel);
    
    console.log('[ISS Parser] Dados do barcode:', {
      barcodeValor: barcodeData.valor,
      barcodeVencimento: barcodeData.vencimento,
      textoValor: guiaData.valor,
      textoVencimento: guiaData.vencimento,
    });
    
    // VALOR: O barcode é a fonte mais confiável. Sempre preferir quando disponível.
    // O parser de texto pode capturar números errados (ex: inscrição municipal em vez de valor)
    if (barcodeData.valor && barcodeData.valor > 0) {
      guiaData.valor = barcodeData.valor;
    }
    
    // VENCIMENTO: O barcode é a fonte mais confiável (assim como o valor).
    // O texto pode capturar datas erradas ou não encontrar a data de vencimento.
    if (barcodeData.vencimento) {
      guiaData.vencimento = barcodeData.vencimento;
    }
  }
  
  // Validação de sanidade: valores acima de R$ 10.000.000 são provavelmente parsing incorreto
  if (guiaData.valor && guiaData.valor > 10_000_000) {
    console.warn(`[ISS Parser] Valor extraído muito alto (R$ ${guiaData.valor.toLocaleString('pt-BR')}), descartando.`);
    guiaData.valor = null;
  }
  
  return guiaData;
}
