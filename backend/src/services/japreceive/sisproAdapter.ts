/**
 * Adapter SISPRO (ERP) — títulos a vencer e vencidos para a régua de cobrança.
 * Contrato: docs/REGUA_COBRANCA.md §5.1.
 * Implementação real depende do contrato técnico com o SISPRO.
 */

export interface SisproContatoCliente {
  email?: string | null;
  telefone?: string | null;
  whatsapp?: string | null;
  consent_email?: boolean;
  consent_whatsapp?: boolean;
}

export interface SisproTitulo {
  titulo_id: string;
  cliente_id: string;
  cliente_nome: string;
  cliente_doc?: string | null;
  valor: number;
  vencimento: string; // ISO date
  status: string; // ABERTO | PAGO | CANCELADO | RENEGOCIADO | PARCIAL
  saldo: number;
  dias_atraso?: number;
  contato?: SisproContatoCliente;
}

export interface SisproPullFiltros {
  dataVencimentoDe?: string; // ISO date
  dataVencimentoAte?: string;
  status?: string[];
}

export interface ISisproAdapter {
  /** Buscar títulos abertos (a vencer e vencidos) no intervalo de vencimento. */
  pullTitulos(filtros: SisproPullFiltros): Promise<SisproTitulo[]>;
}

/**
 * Stub: retorna array vazio até que a API SISPRO esteja disponível.
 * Configurar SISPRO_BASE_URL e credenciais quando houver contrato.
 */
export class SisproAdapterStub implements ISisproAdapter {
  async pullTitulos(_filtros: SisproPullFiltros): Promise<SisproTitulo[]> {
    const baseUrl = process.env['SISPRO_BASE_URL'] ?? process.env['JAPRECEIVE_SISPRO_BASE_URL'];
    if (!baseUrl) {
      return [];
    }
    // TODO: quando o contrato SISPRO estiver definido, implementar chamada HTTP
    // ex.: GET /api/titulos-receber?vencimentoDe=...&vencimentoAte=...
    return [];
  }
}

let _instance: ISisproAdapter | null = null;

export function getSisproAdapter(): ISisproAdapter {
  if (!_instance) {
    _instance = new SisproAdapterStub();
  }
  return _instance;
}

export function setSisproAdapter(adapter: ISisproAdapter): void {
  _instance = adapter;
}
