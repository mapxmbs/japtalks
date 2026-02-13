/**
 * Serviço de cotação USD/BRL.
 * Concentra chamadas a APIs externas (DolarApi, AwesomeAPI) no backend.
 * Usado pela Gestão de Assinaturas e por qualquer módulo que precise da cotação do dólar.
 */

import { logger } from '../utils/logger';

const DOLARAPI_URL = 'https://br.dolarapi.com/v1/cotacoes/usd';
const AWESOMEAPI_URL = 'https://economia.awesomeapi.com.br/json/last/USD-BRL';

/** Chave da AwesomeAPI (opcional). Com chave: até 100.000 req/mês. Definir em AWESOMEAPI_API_KEY no .env */
function getAwesomeApiHeaders(): Record<string, string> {
  const key = process.env['AWESOMEAPI_API_KEY'];
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (key && key.trim()) {
    headers['x-api-key'] = key.trim();
  }
  return headers;
}

export interface ExchangeRatePayload {
  /** Cotação principal (compra ou bid) para exibição e cálculos */
  rate: number;
  /** Valor de compra (BRL por 1 USD) */
  buy: number;
  /** Valor de venda (BRL por 1 USD) */
  sell: number;
  /** Data/hora da cotação (ISO) */
  date: string;
  /** Fonte: 'dolarapi' | 'awesomeapi' */
  source: string;
  /** Fechamento anterior (quando disponível) */
  previousClose?: number | undefined;
  /** Variação percentual (quando disponível) */
  variationPercent?: number | undefined;
}

/** Resposta esperada da DolarApi (Brasil) */
interface DolarApiResponse {
  compra?: number | string;
  venda?: number | string;
  fechoAnterior?: number | string;
  dataAtualizacao?: string;
}

/** Resposta esperada da AwesomeAPI (USD-BRL) */
interface AwesomeApiResponse {
  USDBRL?: {
    bid?: string | number;
    ask?: string | number;
    create_date?: string;
    pctChange?: string | number;
  };
}

/**
 * Busca cotação atual USD/BRL.
 * Tenta AwesomeAPI primeiro (com AWESOMEAPI_API_KEY se definida); em caso de falha usa DolarApi como fallback.
 */
export async function getCurrentUsdBrlRate(): Promise<ExchangeRatePayload> {
  try {
    const res = await fetch(AWESOMEAPI_URL, {
      headers: getAwesomeApiHeaders(),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`AwesomeAPI status ${res.status}`);
    const json = (await res.json()) as AwesomeApiResponse;
    const usdBrl = json.USDBRL;
    if (!usdBrl) throw new Error('AwesomeAPI: formato inesperado');
    const bid = Number(usdBrl.bid) || 0;
    const ask = Number(usdBrl.ask) || 0;
    const rate = bid > 0 ? bid : ask;
    if (rate <= 0) throw new Error('AwesomeAPI retornou cotação inválida');
    const date = usdBrl.create_date
      ? new Date(usdBrl.create_date).toISOString()
      : new Date().toISOString();
    logger.info('Cotação USD/BRL obtida via AwesomeAPI', { rate, date });
    const payload: ExchangeRatePayload = { rate, buy: bid, sell: ask, date, source: 'awesomeapi' };
    if (usdBrl.pctChange != null && usdBrl.pctChange !== '') {
      payload.variationPercent = Number(usdBrl.pctChange);
    }
    return payload;
  } catch (err) {
    logger.warn('AwesomeAPI falhou, usando DolarApi', { error: (err as Error).message });
  }

  try {
    const res = await fetch(DOLARAPI_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`DolarApi status ${res.status}`);
    const data = (await res.json()) as DolarApiResponse;
    const buy = Number(data.compra) || 0;
    const sell = Number(data.venda) || 0;
    const rate = buy > 0 ? buy : sell;
    if (rate <= 0) throw new Error('DolarApi retornou cotação inválida');
    const date = data.dataAtualizacao || new Date().toISOString();
    logger.info('Cotação USD/BRL obtida via DolarApi (fallback)', { rate, date });
    const payload: ExchangeRatePayload = { rate, buy, sell, date, source: 'dolarapi' };
    if (data.fechoAnterior != null && data.fechoAnterior !== '') {
      payload.previousClose = Number(data.fechoAnterior);
    }
    return payload;
  } catch (err) {
    logger.error('Falha ao obter cotação USD/BRL', { error: (err as Error).message });
    throw new Error('Não foi possível obter a cotação do dólar. Tente novamente em instantes.');
  }
}
