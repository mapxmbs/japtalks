import crypto from 'crypto';
import XLSX from 'xlsx';

type Empresa = 'JAPURA' | 'MSM';
type StatusAuto = 'AUTO_CONFIRMADO' | 'PENDENTE' | 'DIVERGENTE_SUGERIDO';
type StatusUsuario = 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' | null;

export interface ConciliacaoLancamento {
  id: string;
  bancoNomeAba: string;
  bancoCodigoSistema: string;
  statusAuto: StatusAuto;
  statusUsuario: StatusUsuario;
  dataBanco: string;
  historicoBanco: string;
  documentoBanco: string | null;
  entradaBancoCentavos: number;
  saidaBancoCentavos: number;
  dataSistema: string | null;
  historicoSistema: string | null;
  entradaSistemaCentavos: number | null;
  saidaSistemaCentavos: number | null;
  tipoMatch: 'EXATO' | 'SOMA' | 'FUZZY' | 'NENHUM';
  scoreFuzzy: number | null;
  sugestao: string | null;
  classificacaoAuto: string | null;
  observacao?: string | null;
  n8nStatus?: 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';
}

export interface ConciliacaoResumo {
  totalLancamentos: number;
  confirmados: number;
  estornos: number;
  divergentes: number;
  pendentes: number;
}

export interface ConciliacaoRegistro {
  id: string;
  empresa: Empresa;
  semanaInicio: string;
  semanaFim: string;
  status: 'PROCESSANDO' | 'EM_VALIDACAO' | 'FINALIZADO';
  arquivoBancarioNome: string;
  arquivoBancarioHash: string;
  arquivoSistemaNome: string;
  arquivoSistemaHash: string;
  criadoEm: string;
  finalizadoEm: string | null;
  pdfUrl: string | null;
  lancamentos: ConciliacaoLancamento[];
  resumo: ConciliacaoResumo;
}

const DB = new Map<string, ConciliacaoRegistro>();
const REGRAS: Array<{ id: string; empresa?: Empresa; padrao: string; classificacao: string; ativa: boolean }> = [
  { id: 'r1', padrao: 'TAR', classificacao: 'TAXA_BANCARIA', ativa: true },
  { id: 'r2', padrao: 'ESTORNO', classificacao: 'ESTORNO', ativa: true },
  { id: 'r3', padrao: 'IOF', classificacao: 'JUROS_IOF', ativa: true },
];
const BANKS: Record<Empresa, Array<{ nomeAba: string; codigo: string }>> = {
  JAPURA: [
    { nomeAba: 'BB 2761-8', codigo: '001/2761-8' },
    { nomeAba: 'BB 6520-x', codigo: '001/6520-x' },
    { nomeAba: 'BB 6555-2', codigo: '001/6555-2' },
    { nomeAba: 'BASA', codigo: '003/076189-9' },
    { nomeAba: 'CEF 577507717-9', codigo: '104/904371-7' },
    { nomeAba: 'BOCOM 603535-9', codigo: '107/603536-7' },
    { nomeAba: 'BOCOM 703535-2', codigo: '107/703536-0' },
    { nomeAba: 'Itaú 1790-5', codigo: '341/60716-3' },
    { nomeAba: 'San 478-6', codigo: '033/13001131-8' },
    { nomeAba: 'Sant 290013185', codigo: '033/13001131-8' },
  ],
  MSM: [
    { nomeAba: 'BB 6818-7', codigo: '001/6818-7' },
    { nomeAba: 'Itaú 60716-3', codigo: '341/60716-3' },
    { nomeAba: 'San belem', codigo: '033/13001131-8' },
  ],
};

const SCHEMA_BY_BANK_NAME: Array<{ contains: string; schema: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' }> = [
  { contains: 'BB', schema: 'A' },
  { contains: 'DAY', schema: 'B' },
  { contains: 'BASA', schema: 'C' },
  { contains: 'CEF', schema: 'D' },
  { contains: 'ITA', schema: 'E' },
  { contains: 'SAN', schema: 'F' },
  { contains: 'BRA', schema: 'G' },
];

function id(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function hashBuffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function parseDateCell(input: unknown): string | null {
  if (!input) return null;
  if (input instanceof Date) {
    // Usa data local para evitar deslocamento de dia por timezone (UTC)
    const y = input.getFullYear();
    const m = String(input.getMonth() + 1).padStart(2, '0');
    const d = String(input.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const raw = String(input).trim();
  if (!raw) return null;
  const m = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function getCellPrimitive(input: unknown): string | number | Date | null {
  if (input == null) return null;
  if (typeof input === 'string' || typeof input === 'number' || input instanceof Date) return input;
  if (typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    if (typeof obj['result'] === 'string' || typeof obj['result'] === 'number' || obj['result'] instanceof Date) return obj['result'] as string | number | Date;
    if (typeof obj['text'] === 'string' || typeof obj['text'] === 'number') return obj['text'] as string | number;
    if (typeof obj['hyperlink'] === 'string') return obj['hyperlink'];
    if (Array.isArray(obj['richText'])) {
      return (obj['richText'] as any[]).map((x: any) => String(x?.text ?? '')).join('');
    }
  }
  return String(input);
}

function parseMoneyCentavos(input: unknown): number {
  const normalizedInput = getCellPrimitive(input);
  if (normalizedInput == null) return 0;
  if (typeof normalizedInput === 'number') return Math.round(normalizedInput * 100);
  const raw = String(normalizedInput).replace(/\*/g, '').replace(/[^\d,.-]/g, '').trim();
  if (!raw) return 0;
  const norm = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const n = Number(norm);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function classifyHistorico(empresa: Empresa, historico: string): string | null {
  const up = historico.toUpperCase();
  const found = REGRAS.find((r) => r.ativa && (!r.empresa || r.empresa === empresa) && up.includes(r.padrao.toUpperCase()));
  return found?.classificacao ?? null;
}

function detectSchemaBySheetName(sheetName: string): 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' {
  const up = sheetName.toUpperCase();
  return SCHEMA_BY_BANK_NAME.find((x) => up.includes(x.contains))?.schema ?? 'A';
}

function resolveBancoCodigo(_empresa: Empresa, nomeAba: string): string {
  const up = nomeAba.toUpperCase().trim();
  if (up.includes('BB')) return '001/6818-7';
  if (up.includes('BASA')) return '003/076189-9';
  if (up.includes('CEF')) return '104/904371-7';
  if (up.includes('BOCOM 603535') || up.includes('BOCOM603535')) return '107/603536-7';
  if (up.includes('BOCOM 703535') || up.includes('BOCOM703535')) return '107/703536-0';
  if (up.includes('ITA')) return '341/60716-3';
  if (up.includes('SAN') || up.includes('SANT')) return '033/13001131-8';
  if (up.includes('BRA')) return '033/13001131-8';
  if (up.includes('SICOOB')) return 'SICOOB';
  if (up.includes('STONE')) return 'STONE';
  if (up.includes('DAYCOVAL') || up.includes('DAY')) return 'DAYCOVAL';
  if (up.includes('MONEY')) return 'MONEY_PLUS';
  return `UNK/${nomeAba}`;
}

function getExcludedBankSheets(): Set<string> {
  const raw = process.env['JAPRECEIVE_CONCILIACAO_EXCLUDED_SHEETS'] ?? '';
  return new Set(
    raw
      .split(',')
      .map((x) => x.trim().toUpperCase())
      .filter(Boolean)
  );
}

type ParsedRow = {
  bancoNomeAba: string;
  bancoCodigoSistema: string;
  data: string;
  historico: string;
  documento: string | null;
  entradaCentavos: number;
  saidaCentavos: number;
  source: 'BANCO' | 'SISTEMA';
};

function normalizeHeader(value: unknown): string {
  const cell = getCellPrimitive(value);
  return String(cell ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function parseBancoWorkbookBySheetJS(buffer: Buffer, _empresa: Empresa): ParsedRow[] {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const out: ParsedRow[] = [];
  const excludedSheets = getExcludedBankSheets();
  for (const sheetName of wb.SheetNames) {
    if (excludedSheets.has(sheetName.trim().toUpperCase())) continue;
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
    if (!rows.length) continue;
    const headerIdx = rows.findIndex((r, idx) => {
      if (idx > 20) return false;
      const line = (r ?? []).map((c) => String(c ?? '').toLowerCase()).join(' ');
      return (line.includes('data') || line.includes('lancamento') || line.includes('lançamento') ||
              line.includes('historico') || line.includes('histórico') || line.includes('entrada') ||
              line.includes('saída') || line.includes('saida') || line.includes('crédito') ||
              line.includes('credito') || line.includes('débito') || line.includes('debito') ||
              line.includes('movimentacao') || line.includes('movimentação'));
    });
    if (headerIdx < 0) continue;
    const headers = (rows[headerIdx] ?? []).map(normalizeHeader);

    let idxData = -1, idxHist = -1, idxDoc = -1, idxEntrada = -1, idxSaida = -1;
    for (let c = 0; c < headers.length; c++) {
      const h = headers[c]!;
      if (!h) continue;
      if (idxData < 0 && h.includes('DATA')) idxData = c;
      else if (idxHist < 0 && (h.includes('HIST') || h.includes('LANC') || h.includes('DESCRICAO') || h === 'NOME')) idxHist = c;
      else if (idxDoc < 0 && (h.includes('DOCUMENTO') || h.includes('DOCTO') || h.includes('DCTO') || h.includes('NR.') || (h.includes('DOC') && !h.includes('HIST')))) idxDoc = c;
      else if (idxEntrada < 0 && (h.includes('ENTRADA') || h.includes('CREDITO'))) idxEntrada = c;
      else if (idxSaida < 0 && (h.includes('SAIDA') || h.includes('DEBITO'))) idxSaida = c;
    }
    const idxMov = headers.findIndex((h) => h.includes('MOVIMENTACAO'));
    const idxValor = headers.findIndex((h) => h.includes('VALOR') && !h.includes('SALDO'));

    if (idxData < 0 && idxEntrada < 0 && idxSaida < 0) continue;

    const codigo = resolveBancoCodigo(_empresa, sheetName.trim());
    let lastPushIndex = -1;
    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r] ?? [];
      const data = parseDateCell(idxData >= 0 ? row[idxData] : null);
      let historico = String(getCellPrimitive(idxHist >= 0 ? row[idxHist] : null) ?? '').trim();
      let documento = String(getCellPrimitive(idxDoc >= 0 ? row[idxDoc] : null) ?? '').trim() || null;
      let entrada = parseMoneyCentavos(idxEntrada >= 0 ? row[idxEntrada] : null);
      let saida = parseMoneyCentavos(idxSaida >= 0 ? row[idxSaida] : null);

      if ((entrada === 0 && saida === 0) && idxMov >= 0 && idxValor >= 0) {
        const mov = normalizeHeader(row[idxMov]);
        const valor = parseMoneyCentavos(row[idxValor]);
        if (mov.includes('CREDI')) entrada = valor;
        if (mov.includes('DEBIT')) saida = valor;
      }

      // corrigirDados: se historico vazio mas documento é texto, swap
      if ((!historico || historico === 'undefined') && documento && isNaN(parseFloat(documento.replace(/[^0-9.-]/g, '')))) {
        const tmpHist = documento;
        documento = String(entrada || '');
        entrada = saida;
        saida = 0;
        historico = tmpHist;
      }

      if (!data && historico && entrada === 0 && saida === 0 && lastPushIndex >= 0) {
        out[lastPushIndex]!.historico = `${out[lastPushIndex]!.historico} ${historico}`.trim();
        continue;
      }
      if (!data && !historico && entrada === 0 && saida === 0) continue;
      if (!data) continue;
      const isTotal = historico.toUpperCase().includes('TOTAL') || historico.toUpperCase().includes('SALDO');
      if (isTotal && (entrada > 0 || saida > 0)) continue;
      out.push({
        bancoNomeAba: sheetName.trim(),
        bancoCodigoSistema: codigo,
        data: data ?? '1970-01-01',
        historico: historico || 'SEM_HISTORICO_BANCO',
        documento,
        entradaCentavos: entrada,
        saidaCentavos: saida,
        source: 'BANCO',
      });
      lastPushIndex = out.length - 1;
    }
  }
  return out;
}


async function parseBancoWorkbook(buffer: Buffer, _empresa: Empresa): Promise<ParsedRow[]> {
  return parseBancoWorkbookBySheetJS(buffer, _empresa);
}

async function parseSistemaWorkbook(buffer: Buffer, empresa: Empresa): Promise<ParsedRow[]> {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const ws = wb.Sheets[wb.SheetNames[0] ?? ''];
  if (!ws) return [];
  const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
  if (!rows.length) return [];
  const headers = (rows[0] ?? []).map(normalizeHeader);
  const idxBanco = headers.findIndex((h) => h.includes('BANCO'));
  const idxData = headers.findIndex((h) => h.includes('DATA'));
  const idxHist = headers.findIndex((h) => h.includes('HIST'));
  const idxEntrada = headers.findIndex((h) => h.includes('ENTRADA'));
  const idxSaida = headers.findIndex((h) => h.includes('SAIDA'));
  const out: ParsedRow[] = [];
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    const banco = String(getCellPrimitive(idxBanco >= 0 ? row[idxBanco] : null) ?? '').trim();
    const data = parseDateCell(idxData >= 0 ? row[idxData] : null);
    const historico = String(getCellPrimitive(idxHist >= 0 ? row[idxHist] : null) ?? '').trim();
    const entrada = parseMoneyCentavos(idxEntrada >= 0 ? row[idxEntrada] : null);
    const saida = parseMoneyCentavos(idxSaida >= 0 ? row[idxSaida] : null);
    if (!banco && !data && !historico && entrada === 0 && saida === 0) continue;
    out.push({
      bancoNomeAba: banco || 'SEM_CONTA',
      bancoCodigoSistema: banco || resolveBancoCodigo(empresa, 'BB'),
      data: data ?? '1970-01-01',
      historico: historico || 'SEM_HISTORICO',
      documento: null,
      entradaCentavos: entrada,
      saidaCentavos: saida,
      source: 'SISTEMA',
    });
  }
  return out;
}

function recomputeResumo(reg: ConciliacaoRegistro): ConciliacaoResumo {
  let confirmados = 0;
  let estornos = 0;
  let divergentes = 0;
  let pendentes = 0;
  for (const l of reg.lancamentos) {
    if (l.statusUsuario === 'CONFIRMADO') confirmados++;
    else if (l.statusUsuario === 'ESTORNO') estornos++;
    else if (l.statusUsuario === 'DIVERGENTE') divergentes++;
    else pendentes++;
  }
  return {
    totalLancamentos: reg.lancamentos.length,
    confirmados,
    estornos,
    divergentes,
    pendentes,
  };
}

function makeLancamentos(empresa: Empresa): ConciliacaoLancamento[] {
  const out: ConciliacaoLancamento[] = [];
  for (const bank of BANKS[empresa]) {
    for (let i = 0; i < 28; i++) {
      const base = 10_000 + (i * 217) % 5_000;
      const auto: StatusAuto = i % 7 === 0 ? 'DIVERGENTE_SUGERIDO' : i % 3 === 0 ? 'PENDENTE' : 'AUTO_CONFIRMADO';
      out.push({
        id: id('lan'),
        bancoNomeAba: bank.nomeAba,
        bancoCodigoSistema: bank.codigo,
        statusAuto: auto,
        statusUsuario: auto === 'AUTO_CONFIRMADO' ? 'CONFIRMADO' : null,
        dataBanco: `2026-03-${String((i % 27) + 1).padStart(2, '0')}`,
        historicoBanco: auto === 'DIVERGENTE_SUGERIDO' ? 'TAR/CUSTAS COBRANCA' : `LCT - ${1000 + i} - MOVIMENTO`,
        documentoBanco: `${90000 + i}`,
        entradaBancoCentavos: i % 2 === 0 ? base : 0,
        saidaBancoCentavos: i % 2 === 1 ? base : 0,
        dataSistema: auto === 'DIVERGENTE_SUGERIDO' ? null : `2026-03-${String((i % 27) + 1).padStart(2, '0')}`,
        historicoSistema: auto === 'DIVERGENTE_SUGERIDO' ? null : `ERP REF ${2000 + i}`,
        entradaSistemaCentavos: i % 2 === 0 && auto !== 'DIVERGENTE_SUGERIDO' ? base : null,
        saidaSistemaCentavos: i % 2 === 1 && auto !== 'DIVERGENTE_SUGERIDO' ? base : null,
        tipoMatch: auto === 'AUTO_CONFIRMADO' ? 'EXATO' : auto === 'PENDENTE' ? 'FUZZY' : 'NENHUM',
        scoreFuzzy: auto === 'PENDENTE' ? 88 : null,
        sugestao: auto === 'PENDENTE' ? 'Possível match em outra conta (cross-banco).' : null,
        classificacaoAuto: auto === 'DIVERGENTE_SUGERIDO' ? 'Provável taxa bancária' : null,
      });
    }
  }
  return out;
}

function buildLancamentosFromParsed(empresa: Empresa, bancoRows: ParsedRow[], sistemaRows: ParsedRow[]): ConciliacaoLancamento[] {
  type ERow = ParsedRow & { used: boolean; codigoNorm: string };
  const banco: ERow[] = bancoRows.map((b) => ({
    ...b,
    used: false,
    codigoNorm: b.bancoCodigoSistema.trim().toUpperCase(),
  }));
  const sistema: ERow[] = sistemaRows.map((s) => ({
    ...s,
    used: false,
    codigoNorm: s.bancoCodigoSistema.trim().toUpperCase(),
  }));
  const out: ConciliacaoLancamento[] = [];

  const key = (codigo: string, data: string): string => `${codigo}|${data}`;

  const gruposBanco = new Map<string, ERow[]>();
  const gruposSistema = new Map<string, ERow[]>();
  for (const b of banco) {
    const k = key(b.codigoNorm, b.data);
    const arr = gruposBanco.get(k) ?? [];
    arr.push(b);
    gruposBanco.set(k, arr);
  }
  for (const s of sistema) {
    const k = key(s.codigoNorm, s.data);
    const arr = gruposSistema.get(k) ?? [];
    arr.push(s);
    gruposSistema.set(k, arr);
  }

  const pushMatch = (
    b: ERow,
    s: ERow | null,
    opts: {
      statusAuto: StatusAuto;
      statusUsuario: StatusUsuario;
      tipoMatch: 'EXATO' | 'FUZZY' | 'SOMA' | 'NENHUM';
      score?: number | null;
      sugestao?: string | null;
      n8nStatus?: ConciliacaoLancamento['n8nStatus'];
    }
  ) => {
    out.push({
      id: id('lan'),
      bancoNomeAba: b.bancoNomeAba,
      bancoCodigoSistema: b.bancoCodigoSistema,
      statusAuto: opts.statusAuto,
      statusUsuario: opts.statusUsuario,
      dataBanco: b.data,
      historicoBanco: b.historico,
      documentoBanco: b.documento,
      entradaBancoCentavos: b.entradaCentavos,
      saidaBancoCentavos: b.saidaCentavos,
      dataSistema: s?.data ?? null,
      historicoSistema: s?.historico ?? null,
      entradaSistemaCentavos: s?.entradaCentavos ?? null,
      saidaSistemaCentavos: s?.saidaCentavos ?? null,
      tipoMatch: opts.tipoMatch,
      scoreFuzzy: opts.score ?? null,
      sugestao: opts.sugestao ?? null,
      classificacaoAuto: s ? null : classifyHistorico(empresa, b.historico),
      ...(opts.n8nStatus ? { n8nStatus: opts.n8nStatus } : {}),
    });
  };

  // Fase 1 n8n: compara soma por conta+data
  const chavesComDiferenca: string[] = [];
  for (const [k, itensBanco] of gruposBanco.entries()) {
    const itensSistema = gruposSistema.get(k) ?? [];
    if (itensSistema.length === 0) {
      for (const b of itensBanco) {
        pushMatch(b, null, {
          statusAuto: 'DIVERGENTE_SUGERIDO',
          statusUsuario: null,
          tipoMatch: 'NENHUM',
          sugestao: 'Não encontrado no sistema para conta+data.',
          n8nStatus: 'NAO_ENCONTRADO_NO_SISTEMA',
        });
      }
      continue;
    }

    const somaEntBanco = itensBanco.reduce((a, b) => a + b.entradaCentavos, 0);
    const somaSaiBanco = itensBanco.reduce((a, b) => a + b.saidaCentavos, 0);
    const somaEntSistema = itensSistema.reduce((a, s) => a + s.entradaCentavos, 0);
    const somaSaiSistema = itensSistema.reduce((a, s) => a + s.saidaCentavos, 0);

    if (somaEntBanco === somaEntSistema && somaSaiBanco === somaSaiSistema) {
      for (const b of itensBanco) {
        const s = itensSistema.find((x) => !x.used) ?? null;
        if (s) s.used = true;
        b.used = true;
        pushMatch(b, s, {
          statusAuto: 'AUTO_CONFIRMADO',
          statusUsuario: 'CONFIRMADO',
          tipoMatch: 'SOMA',
          score: 100,
          sugestao: 'Conciliado por soma no grupo conta+data (fase 1 n8n).',
          n8nStatus: 'CONCILIADO_SOMA',
        });
      }
    } else {
      chavesComDiferenca.push(k);
    }
  }

  // Fase 2 n8n: detalhe linha a linha (match exato), sobras banco/sistema divergentes
  for (const k of chavesComDiferenca) {
    const itensBanco = gruposBanco.get(k) ?? [];
    const itensSistema = gruposSistema.get(k) ?? [];
    for (const b of itensBanco) {
      if (b.used) continue;
      const idx = itensSistema.findIndex((s) => !s.used && s.entradaCentavos === b.entradaCentavos && s.saidaCentavos === b.saidaCentavos);
      if (idx >= 0) {
        const s = itensSistema[idx]!;
        b.used = true;
        s.used = true;
        pushMatch(b, s, {
          statusAuto: 'AUTO_CONFIRMADO',
          statusUsuario: 'CONFIRMADO',
          tipoMatch: 'EXATO',
          score: 100,
          sugestao: 'Match exato linha a linha (fase 2 n8n).',
          n8nStatus: 'CONCILIADO_EXATO',
        });
      }
    }

    for (const b of itensBanco) {
      if (b.used) continue;
      b.used = true;
      pushMatch(b, null, {
        statusAuto: 'DIVERGENTE_SUGERIDO',
        statusUsuario: null,
        tipoMatch: 'NENHUM',
        sugestao: 'Linha do banco sem par exato no sistema.',
        n8nStatus: 'DIVERGENTE_BANCO',
      });
    }

    for (const s of itensSistema) {
      if (s.used) continue;
      s.used = true;
      out.push({
        id: id('lan'),
        bancoNomeAba: s.bancoNomeAba,
        bancoCodigoSistema: s.bancoCodigoSistema,
        statusAuto: 'PENDENTE',
        statusUsuario: null,
        dataBanco: s.data,
        historicoBanco: '',
        documentoBanco: null,
        entradaBancoCentavos: 0,
        saidaBancoCentavos: 0,
        dataSistema: s.data,
        historicoSistema: s.historico,
        entradaSistemaCentavos: s.entradaCentavos,
        saidaSistemaCentavos: s.saidaCentavos,
        tipoMatch: 'NENHUM',
        scoreFuzzy: null,
        sugestao: 'Linha presente no sistema sem correspondente no banco.',
        classificacaoAuto: null,
        n8nStatus: 'DIVERGENTE_SISTEMA',
      });
    }
  }

  return out;
}

export function createConciliacao(input: {
  empresa: Empresa;
  semanaInicio: string;
  semanaFim: string;
  arquivoBancarioNome: string;
  arquivoSistemaNome: string;
}): ConciliacaoRegistro {
  const registro: ConciliacaoRegistro = {
    id: id('conc'),
    empresa: input.empresa,
    semanaInicio: input.semanaInicio,
    semanaFim: input.semanaFim,
    status: 'EM_VALIDACAO',
    arquivoBancarioNome: input.arquivoBancarioNome,
    arquivoBancarioHash: id('hash'),
    arquivoSistemaNome: input.arquivoSistemaNome,
    arquivoSistemaHash: id('hash'),
    criadoEm: new Date().toISOString(),
    finalizadoEm: null,
    pdfUrl: null,
    lancamentos: makeLancamentos(input.empresa),
    resumo: { totalLancamentos: 0, confirmados: 0, estornos: 0, divergentes: 0, pendentes: 0 },
  };
  registro.resumo = recomputeResumo(registro);
  DB.set(registro.id, registro);
  return registro;
}

export async function createConciliacaoFromFiles(input: {
  empresa: Empresa;
  semanaInicio: string;
  semanaFim: string;
  arquivoBancarioNome: string;
  arquivoSistemaNome: string;
  arquivoBancarioBuffer: Buffer;
  arquivoSistemaBuffer: Buffer;
}): Promise<ConciliacaoRegistro> {
  let bancoRows: ParsedRow[] = [];
  let sistemaRows: ParsedRow[] = [];
  try {
    bancoRows = await parseBancoWorkbook(input.arquivoBancarioBuffer, input.empresa);
  } catch {
    bancoRows = [];
  }
  try {
    sistemaRows = await parseSistemaWorkbook(input.arquivoSistemaBuffer, input.empresa);
  } catch {
    sistemaRows = [];
  }
  const parsedLanc = bancoRows.length > 0 ? buildLancamentosFromParsed(input.empresa, bancoRows, sistemaRows) : makeLancamentos(input.empresa);
  const registro: ConciliacaoRegistro = {
    id: id('conc'),
    empresa: input.empresa,
    semanaInicio: input.semanaInicio,
    semanaFim: input.semanaFim,
    status: 'EM_VALIDACAO',
    arquivoBancarioNome: input.arquivoBancarioNome,
    arquivoBancarioHash: hashBuffer(input.arquivoBancarioBuffer),
    arquivoSistemaNome: input.arquivoSistemaNome,
    arquivoSistemaHash: hashBuffer(input.arquivoSistemaBuffer),
    criadoEm: new Date().toISOString(),
    finalizadoEm: null,
    pdfUrl: null,
    lancamentos: parsedLanc,
    resumo: { totalLancamentos: 0, confirmados: 0, estornos: 0, divergentes: 0, pendentes: 0 },
  };
  registro.resumo = recomputeResumo(registro);
  DB.set(registro.id, registro);
  return registro;
}

export function getConciliacao(idConciliacao: string): ConciliacaoRegistro | null {
  return DB.get(idConciliacao) ?? null;
}

export function listHistorico(empresa?: Empresa): ConciliacaoRegistro[] {
  const all = Array.from(DB.values()).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  if (!empresa) return all;
  return all.filter((x) => x.empresa === empresa);
}

export function listLancamentos(
  idConciliacao: string,
  filters?: {
    banco?: string;
    status?: 'PENDENTE' | 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' | 'TODOS';
    n8nStatus?: 'TODOS' | 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';
    valor?: number;
    texto?: string;
    dataDe?: string;
    dataAte?: string;
    tipo?: 'ENTRADA' | 'SAIDA' | 'AMBOS';
  }
): ConciliacaoLancamento[] {
  const reg = DB.get(idConciliacao);
  if (!reg) return [];
  return reg.lancamentos.filter((l) => {
    if (filters?.banco && l.bancoNomeAba !== filters.banco) return false;
    if (filters?.status && filters.status !== 'TODOS') {
      if (filters.status === 'PENDENTE' && l.statusUsuario !== null) return false;
      if (filters.status === 'CONFIRMADO' && l.statusUsuario !== 'CONFIRMADO') return false;
      if (filters.status === 'ESTORNO' && l.statusUsuario !== 'ESTORNO') return false;
      if (filters.status === 'DIVERGENTE' && l.statusUsuario !== 'DIVERGENTE') return false;
    }
    if (filters?.n8nStatus && filters.n8nStatus !== 'TODOS' && l.n8nStatus !== filters.n8nStatus) return false;
    if (filters?.valor != null) {
      const val = Math.round(filters.valor * 100);
      if (l.entradaBancoCentavos !== val && l.saidaBancoCentavos !== val) return false;
    }
    if (filters?.texto) {
      const t = filters.texto.toLowerCase();
      if (!l.historicoBanco.toLowerCase().includes(t) && !(l.historicoSistema ?? '').toLowerCase().includes(t)) return false;
    }
    if (filters?.dataDe && l.dataBanco < filters.dataDe) return false;
    if (filters?.dataAte && l.dataBanco > filters.dataAte) return false;
    if (filters?.tipo === 'ENTRADA' && l.entradaBancoCentavos <= 0) return false;
    if (filters?.tipo === 'SAIDA' && l.saidaBancoCentavos <= 0) return false;
    return true;
  });
}

export function marcarLancamentos(
  idConciliacao: string,
  ids: string[],
  statusUsuario: Exclude<StatusUsuario, null>,
  observacao?: string
): ConciliacaoRegistro | null {
  const reg = DB.get(idConciliacao);
  if (!reg) return null;
  const set = new Set(ids);
  reg.lancamentos = reg.lancamentos.map((l) =>
    set.has(l.id) ? { ...l, statusUsuario, observacao: observacao ?? null } : l
  );
  reg.resumo = recomputeResumo(reg);
  return reg;
}

export function finalizarConciliacao(idConciliacao: string, userId: string): ConciliacaoRegistro | null {
  const reg = DB.get(idConciliacao);
  if (!reg) return null;
  if (reg.resumo.pendentes > 0) return null;
  reg.status = 'FINALIZADO';
  reg.finalizadoEm = new Date().toISOString();
  reg.pdfUrl = `/api/japreceive/conciliacao/${reg.id}/pdf`;
  reg.resumo = recomputeResumo(reg);
  void userId;
  return reg;
}

export function getContasMapeamento(empresa?: Empresa): Array<{ empresa: Empresa; nomeAba: string; codigoSistema: string; schemaParser: string }> {
  const entries = (Object.keys(BANKS) as Empresa[]).flatMap((e) =>
    BANKS[e].map((b) => ({
      empresa: e,
      nomeAba: b.nomeAba,
      codigoSistema: b.codigo,
      schemaParser: detectSchemaBySheetName(b.nomeAba),
    }))
  );
  return empresa ? entries.filter((x) => x.empresa === empresa) : entries;
}

export function suggestCrossBanco(
  idConciliacao: string,
  payload: { valorCentavos: number; data?: string; bancoAtual?: string }
): Array<{ bancoNomeAba: string; dataBanco: string; historicoBanco: string }> {
  const reg = DB.get(idConciliacao);
  if (!reg) return [];
  return reg.lancamentos
    .filter((l) => {
      const hitValor = l.entradaBancoCentavos === payload.valorCentavos || l.saidaBancoCentavos === payload.valorCentavos;
      if (!hitValor) return false;
      if (payload.data && l.dataBanco !== payload.data) return false;
      if (payload.bancoAtual && l.bancoNomeAba === payload.bancoAtual) return false;
      return true;
    })
    .slice(0, 10)
    .map((l) => ({
      bancoNomeAba: l.bancoNomeAba,
      dataBanco: l.dataBanco,
      historicoBanco: l.historicoBanco,
    }));
}

export function getRegrasAutoClassificacao(): Array<{ id: string; empresa?: Empresa; padrao: string; classificacao: string; ativa: boolean }> {
  return [...REGRAS];
}

export function createRegraAutoClassificacao(input: { empresa?: Empresa; padrao: string; classificacao: string }): { id: string; empresa?: Empresa; padrao: string; classificacao: string; ativa: boolean } {
  const item = {
    id: id('reg'),
    ...(input.empresa ? { empresa: input.empresa } : {}),
    padrao: input.padrao,
    classificacao: input.classificacao,
    ativa: true,
  };
  REGRAS.push(item);
  return item;
}
