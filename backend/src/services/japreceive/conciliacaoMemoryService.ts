import crypto from 'crypto';
import XLSX from 'xlsx';
import { prisma } from '../../lib/prisma';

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

const DEFAULT_IGNORED_SHEET_PATTERNS: RegExp[] = [
  /RENDE\s*F[ÁA]CIL/i,
  /VINCULADA/i,
  /GARANTIDA/i,
  /\bC\.?\s*P\b/i,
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

function extrairConta(valor: string): string {
  if (!valor) return '';
  const str = String(valor).trim().toUpperCase();

  const comHifen = str.match(/0*(\d+)-(\d+[A-Z]?)/);
  if (comHifen) {
    const num = (comHifen[1] ?? '').replace(/^0+/, '') || '0';
    return `${num}-${comHifen[2] ?? ''}`;
  }

  const semHifen = str.match(/(\d{6,})/);
  if (semHifen) return (semHifen[1] ?? '').replace(/^0+/, '') || '0';

  return str.replace(/^\d{3}\//, '').replace(/^0+/, '').trim();
}

function contasMatch(c1: string, c2: string): boolean {
  if (c1 === c2) return true;
  if (!c1 || !c2) return false;
  return c1.endsWith(c2) || c2.endsWith(c1);
}

function resolveBancoCodigo(empresa: Empresa, nomeAba: string): string {
  const up = nomeAba.toUpperCase().trim();

  const mapped = BANKS[empresa].find((bank) => {
    const bankName = bank.nomeAba.toUpperCase().trim();
    return bankName === up || up.includes(bankName) || bankName.includes(up);
  });
  if (mapped) return mapped.codigo;

  const contaExtraida = extrairConta(nomeAba);
  if (contaExtraida) {
    if (up.includes('BB')) return `001/${contaExtraida}`;
    if (up.includes('BASA')) return `003/${contaExtraida}`;
    if (up.includes('CEF')) return `104/${contaExtraida}`;
    if (up.includes('BOCOM')) return `107/${contaExtraida}`;
    if (up.includes('ITA')) return `341/${contaExtraida}`;
    if (up.includes('SAN') || up.includes('SANT') || up.includes('BRA')) return `033/${contaExtraida}`;
  }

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

function getExcludedBankSheetPatterns(): RegExp[] {
  const raw = process.env['JAPRECEIVE_CONCILIACAO_EXCLUDED_SHEET_PATTERNS'] ?? '';
  const customPatterns = raw
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((pattern) => new RegExp(pattern, 'i'));
  return [...DEFAULT_IGNORED_SHEET_PATTERNS, ...customPatterns];
}

function shouldSkipBancoSheet(
  sheetName: string,
  meta: { Hidden?: number } | undefined,
  excludedSheets: Set<string>,
  excludedPatterns: RegExp[]
): boolean {
  const trimmed = sheetName.trim();
  const upper = trimmed.toUpperCase();
  if (meta?.Hidden && meta.Hidden !== 0) return true;
  if (excludedSheets.has(upper)) return true;
  return excludedPatterns.some((pattern) => pattern.test(trimmed));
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
  const excludedPatterns = getExcludedBankSheetPatterns();
  const workbookMetaByName = new Map<string, { Hidden?: number }>();
  const workbookSheets = (wb.Workbook?.Sheets ?? []) as Array<{ name?: string; Hidden?: number }>;
  for (const meta of workbookSheets) {
    if (meta?.name) workbookMetaByName.set(meta.name, meta);
  }
  for (const sheetName of wb.SheetNames) {
    const meta = workbookMetaByName.get(sheetName);
    if (shouldSkipBancoSheet(sheetName, meta, excludedSheets, excludedPatterns)) continue;
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null }) as unknown[][];
    if (!rows.length) continue;
    const headerIdx = rows.findIndex((r, idx) => {
      if (idx > 80) return false;
      const hasAnyValue = (r ?? []).some((c) => {
        const primitive = getCellPrimitive(c);
        return primitive != null && String(primitive).trim() !== '';
      });
      if (!hasAnyValue) return false;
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

    const normalizedSheetName = sheetName.trim();
    const codigo = resolveBancoCodigo(_empresa, normalizedSheetName);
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
        bancoNomeAba: normalizedSheetName,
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
  const sistemaContasUnicas = [...new Set(sistemaRows.map((row) => extrairConta(row.bancoCodigoSistema)).filter(Boolean))];
  const mapaContasBancoParaSistema = new Map<string, string>();

  for (const row of bancoRows) {
    const contaBanco = extrairConta(row.bancoCodigoSistema || row.bancoNomeAba);
    if (!contaBanco || mapaContasBancoParaSistema.has(contaBanco)) continue;
    const contaSistema = sistemaContasUnicas.find((conta) => contasMatch(contaBanco, conta));
    if (contaSistema) mapaContasBancoParaSistema.set(contaBanco, contaSistema);
  }

  const normalizarCodigo = (codigo: string, fallbackNomeAba: string): string => {
    const prefixoBanco = codigo.includes('/') ? codigo.slice(0, codigo.indexOf('/') + 1) : '';
    const contaOriginal = extrairConta(codigo || fallbackNomeAba);
    const contaMapeada = mapaContasBancoParaSistema.get(contaOriginal) ?? contaOriginal;
    return `${prefixoBanco}${contaMapeada}`.trim().toUpperCase();
  };

  const banco: ERow[] = bancoRows.map((b) => ({
    ...b,
    used: false,
    codigoNorm: normalizarCodigo(b.bancoCodigoSistema, b.bancoNomeAba),
  }));
  const sistema: ERow[] = sistemaRows.map((s) => ({
    ...s,
    used: false,
    codigoNorm: normalizarCodigo(s.bancoCodigoSistema, s.bancoNomeAba),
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

function toDateOrNull(input: string | null | undefined): Date | null {
  if (!input) return null;
  const value = new Date(input);
  return Number.isNaN(value.getTime()) ? null : value;
}

function toDateOnly(input: Date | string | null | undefined): string | null {
  if (!input) return null;
  const value = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(value.getTime())) return null;
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, '0');
  const d = String(value.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function mapLancamentoRow(row: any): ConciliacaoLancamento {
  return {
    id: row.id,
    bancoNomeAba: row.banco_nome_aba,
    bancoCodigoSistema: row.banco_codigo_sistema,
    statusAuto: row.status_auto,
    statusUsuario: row.status_usuario,
    n8nStatus: row.n8n_status ?? undefined,
    dataBanco: toDateOnly(row.data_banco) ?? '1970-01-01',
    historicoBanco: row.historico_banco ?? '',
    documentoBanco: row.documento_banco ?? null,
    entradaBancoCentavos: row.entrada_banco_centavos ?? 0,
    saidaBancoCentavos: row.saida_banco_centavos ?? 0,
    dataSistema: toDateOnly(row.data_sistema),
    historicoSistema: row.historico_sistema ?? null,
    entradaSistemaCentavos: row.entrada_sistema_centavos ?? null,
    saidaSistemaCentavos: row.saida_sistema_centavos ?? null,
    tipoMatch: row.tipo_match ?? 'NENHUM',
    scoreFuzzy: row.score_fuzzy ?? null,
    sugestao: row.sugestao_auto ?? null,
    classificacaoAuto: row.classificacao_auto ?? null,
    observacao: row.observacao ?? null,
  };
}

function mapConciliacaoRow(row: any, lancamentos: ConciliacaoLancamento[] = []): ConciliacaoRegistro {
  return {
    id: row.id,
    empresa: row.empresa,
    semanaInicio: toDateOnly(row.semana_inicio) ?? '',
    semanaFim: toDateOnly(row.semana_fim) ?? '',
    status: row.status,
    arquivoBancarioNome: row.arquivo_bancario_nome,
    arquivoBancarioHash: row.arquivo_bancario_hash,
    arquivoSistemaNome: row.arquivo_sistema_nome,
    arquivoSistemaHash: row.arquivo_sistema_hash,
    criadoEm: row.criado_em instanceof Date ? row.criado_em.toISOString() : String(row.criado_em),
    finalizadoEm: row.finalizado_em ? (row.finalizado_em instanceof Date ? row.finalizado_em.toISOString() : String(row.finalizado_em)) : null,
    pdfUrl: row.pdf_url ?? null,
    lancamentos,
    resumo: {
      totalLancamentos: row.total_lancamentos ?? 0,
      confirmados: row.confirmados ?? 0,
      estornos: row.estornos ?? 0,
      divergentes: row.divergentes ?? 0,
      pendentes: row.pendentes ?? 0,
    },
  };
}

async function syncResumo(tx: typeof prisma, conciliacaoId: string): Promise<void> {
  const rows = await tx.$queryRawUnsafe<Array<{
    total: number | string;
    confirmados: number | string;
    estornos: number | string;
    divergentes: number | string;
    pendentes: number | string;
  }>>(
    `
      select
        count(*)::int as total,
        sum(case when status_usuario = 'CONFIRMADO' then 1 else 0 end)::int as confirmados,
        sum(case when status_usuario = 'ESTORNO' then 1 else 0 end)::int as estornos,
        sum(case when status_usuario = 'DIVERGENTE' then 1 else 0 end)::int as divergentes,
        sum(case when status_usuario is null then 1 else 0 end)::int as pendentes
      from lancamentos_conciliacao
      where conciliacao_id = $1
    `,
    conciliacaoId
  );
  const resumo = rows[0] ?? { total: 0, confirmados: 0, estornos: 0, divergentes: 0, pendentes: 0 };
  await tx.$executeRawUnsafe(
    `
      update conciliacoes
      set total_lancamentos = $2,
          confirmados = $3,
          estornos = $4,
          divergentes = $5,
          pendentes = $6
      where id = $1
    `,
    conciliacaoId,
    Number(resumo.total ?? 0),
    Number(resumo.confirmados ?? 0),
    Number(resumo.estornos ?? 0),
    Number(resumo.divergentes ?? 0),
    Number(resumo.pendentes ?? 0)
  );
}

async function fetchConciliacaoById(idConciliacao: string): Promise<ConciliacaoRegistro | null> {
  const rows = await prisma.$queryRawUnsafe<Array<any>>(`select * from conciliacoes where id = $1 limit 1`, idConciliacao);
  const header = rows[0];
  if (!header) return null;
  const lancRows = await prisma.$queryRawUnsafe<Array<any>>(
    `select * from lancamentos_conciliacao where conciliacao_id = $1 order by data_banco asc nulls last, banco_nome_aba asc, id asc`,
    idConciliacao
  );
  return mapConciliacaoRow(header, lancRows.map(mapLancamentoRow));
}

async function insertLancamentosEmLote(conciliacaoId: string, lancamentos: ConciliacaoLancamento[]): Promise<void> {
  const chunkSize = 20;
  for (let offset = 0; offset < lancamentos.length; offset += chunkSize) {
    const chunk = lancamentos.slice(offset, offset + chunkSize);
    const valuesSql: string[] = [];
    const params: any[] = [];

    for (const lanc of chunk) {
      const base = params.length;
      valuesSql.push(`(
        $${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7},
        $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, $${base + 13}, $${base + 14},
        $${base + 15}, $${base + 16}, $${base + 17}, $${base + 18}, $${base + 19}, $${base + 20}, $${base + 21}
      )`);
      params.push(
        lanc.id,
        conciliacaoId,
        lanc.bancoNomeAba,
        lanc.bancoCodigoSistema,
        lanc.statusAuto,
        lanc.tipoMatch,
        lanc.scoreFuzzy,
        lanc.sugestao,
        lanc.classificacaoAuto,
        lanc.statusUsuario,
        lanc.observacao ?? null,
        toDateOrNull(lanc.dataBanco),
        lanc.historicoBanco,
        lanc.documentoBanco,
        lanc.entradaBancoCentavos,
        lanc.saidaBancoCentavos,
        toDateOrNull(lanc.dataSistema),
        lanc.historicoSistema,
        lanc.entradaSistemaCentavos,
        lanc.saidaSistemaCentavos,
        lanc.n8nStatus ?? null
      );
    }

    await prisma.$executeRawUnsafe(
      `
        insert into lancamentos_conciliacao (
          id, conciliacao_id, banco_nome_aba, banco_codigo_sistema, status_auto, tipo_match, score_fuzzy,
          sugestao_auto, classificacao_auto, status_usuario, observacao, data_banco, historico_banco, documento_banco,
          entrada_banco_centavos, saida_banco_centavos, data_sistema, historico_sistema, entrada_sistema_centavos,
          saida_sistema_centavos, n8n_status
        )
        values ${valuesSql.join(',\n')}
      `,
      ...params
    );
  }
}

async function persistConciliacao(
  input: {
    empresa: Empresa;
    semanaInicio: string;
    semanaFim: string;
    arquivoBancarioNome: string;
    arquivoBancarioHash: string;
    arquivoSistemaNome: string;
    arquivoSistemaHash: string;
    lancamentos: ConciliacaoLancamento[];
    criadoPor?: string;
  }
): Promise<ConciliacaoRegistro> {
  const conciliacaoId = id('conc');
  const criadoPor = input.criadoPor ?? 'system';
  try {
    await prisma.$executeRawUnsafe(
      `
        insert into conciliacoes (
          id, empresa, semana_inicio, semana_fim, status, total_lancamentos, confirmados, estornos, divergentes, pendentes,
          impacto_financeiro, arquivo_bancario_nome, arquivo_bancario_hash, arquivo_sistema_nome, arquivo_sistema_hash,
          pdf_url, criado_por
        )
        values ($1, $2, $3, $4, 'EM_VALIDACAO', 0, 0, 0, 0, 0, 0, $5, $6, $7, $8, null, $9)
      `,
      conciliacaoId,
      input.empresa,
      new Date(input.semanaInicio),
      new Date(input.semanaFim),
      input.arquivoBancarioNome,
      input.arquivoBancarioHash,
      input.arquivoSistemaNome,
      input.arquivoSistemaHash,
      criadoPor
    );

    await insertLancamentosEmLote(conciliacaoId, input.lancamentos);

    await syncResumo(prisma, conciliacaoId);
    await prisma.$executeRawUnsafe(
      `
        insert into log_auditoria_conciliacao (id, conciliacao_id, acao, detalhes, usuario)
        values ($1, $2, 'CRIADA', $3::jsonb, $4)
      `,
      id('audit'),
      conciliacaoId,
      JSON.stringify({
        empresa: input.empresa,
        semanaInicio: input.semanaInicio,
        semanaFim: input.semanaFim,
        totalLancamentos: input.lancamentos.length,
      }),
      criadoPor
    );
  } catch (error) {
    await prisma.$executeRawUnsafe(`delete from log_auditoria_conciliacao where conciliacao_id = $1`, conciliacaoId);
    await prisma.$executeRawUnsafe(`delete from lancamentos_conciliacao where conciliacao_id = $1`, conciliacaoId);
    await prisma.$executeRawUnsafe(`delete from conciliacoes where id = $1`, conciliacaoId);
    throw error;
  }

  const registro = await fetchConciliacaoById(conciliacaoId);
  if (!registro) throw new Error('Falha ao carregar conciliação persistida');
  return registro;
}

export async function createConciliacao(input: {
  empresa: Empresa;
  semanaInicio: string;
  semanaFim: string;
  arquivoBancarioNome: string;
  arquivoSistemaNome: string;
  criadoPor?: string;
}): Promise<ConciliacaoRegistro> {
  return persistConciliacao({
    empresa: input.empresa,
    semanaInicio: input.semanaInicio,
    semanaFim: input.semanaFim,
    arquivoBancarioNome: input.arquivoBancarioNome,
    arquivoBancarioHash: id('hash'),
    arquivoSistemaNome: input.arquivoSistemaNome,
    arquivoSistemaHash: id('hash'),
    lancamentos: makeLancamentos(input.empresa),
    ...(input.criadoPor ? { criadoPor: input.criadoPor } : {}),
  });
}

export async function createConciliacaoFromFiles(input: {
  empresa: Empresa;
  semanaInicio: string;
  semanaFim: string;
  arquivoBancarioNome: string;
  arquivoSistemaNome: string;
  arquivoBancarioBuffer: Buffer;
  arquivoSistemaBuffer: Buffer;
  criadoPor?: string;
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
  return persistConciliacao({
    empresa: input.empresa,
    semanaInicio: input.semanaInicio,
    semanaFim: input.semanaFim,
    arquivoBancarioNome: input.arquivoBancarioNome,
    arquivoBancarioHash: hashBuffer(input.arquivoBancarioBuffer),
    arquivoSistemaNome: input.arquivoSistemaNome,
    arquivoSistemaHash: hashBuffer(input.arquivoSistemaBuffer),
    lancamentos: parsedLanc,
    ...(input.criadoPor ? { criadoPor: input.criadoPor } : {}),
  });
}

export async function getConciliacao(idConciliacao: string): Promise<ConciliacaoRegistro | null> {
  return fetchConciliacaoById(idConciliacao);
}

export async function listHistorico(empresa?: Empresa): Promise<ConciliacaoRegistro[]> {
  const rows = await prisma.$queryRawUnsafe<Array<any>>(
    `
      select *
      from conciliacoes
      where ($1::text is null or empresa = $1)
      order by criado_em desc
    `,
    empresa ?? null
  );
  return rows.map((row) => mapConciliacaoRow(row));
}

export async function listLancamentos(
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
): Promise<ConciliacaoLancamento[]> {
  const clauses = ['conciliacao_id = $1'];
  const params: any[] = [idConciliacao];

  if (filters?.banco) {
    params.push(filters.banco);
    clauses.push(`banco_nome_aba = $${params.length}`);
  }
  if (filters?.status && filters.status !== 'TODOS') {
    if (filters.status === 'PENDENTE') {
      clauses.push(`status_usuario is null`);
    } else {
      params.push(filters.status);
      clauses.push(`status_usuario = $${params.length}`);
    }
  }
  if (filters?.n8nStatus && filters.n8nStatus !== 'TODOS') {
    params.push(filters.n8nStatus);
    clauses.push(`n8n_status = $${params.length}`);
  }
  if (filters?.valor != null) {
    params.push(Math.round(filters.valor * 100));
    clauses.push(`(entrada_banco_centavos = $${params.length} or saida_banco_centavos = $${params.length})`);
  }
  if (filters?.texto) {
    params.push(`%${filters.texto.toLowerCase()}%`);
    clauses.push(`(lower(coalesce(historico_banco, '')) like $${params.length} or lower(coalesce(historico_sistema, '')) like $${params.length})`);
  }
  if (filters?.dataDe) {
    params.push(new Date(filters.dataDe));
    clauses.push(`data_banco >= $${params.length}`);
  }
  if (filters?.dataAte) {
    params.push(new Date(filters.dataAte));
    clauses.push(`data_banco <= $${params.length}`);
  }
  if (filters?.tipo === 'ENTRADA') clauses.push(`coalesce(entrada_banco_centavos, 0) > 0`);
  if (filters?.tipo === 'SAIDA') clauses.push(`coalesce(saida_banco_centavos, 0) > 0`);

  const rows = await prisma.$queryRawUnsafe<Array<any>>(
    `
      select *
      from lancamentos_conciliacao
      where ${clauses.join(' and ')}
      order by data_banco asc nulls last, banco_nome_aba asc, id asc
    `,
    ...params
  );
  return rows.map(mapLancamentoRow);
}

export async function marcarLancamentos(
  idConciliacao: string,
  ids: string[],
  statusUsuario: Exclude<StatusUsuario, null>,
  observacao?: string,
  userId = 'system'
): Promise<ConciliacaoRegistro | null> {
  if (ids.length === 0) return getConciliacao(idConciliacao);
  const uniqueIds = [...new Set(ids.filter((idLancamento) => typeof idLancamento === 'string' && idLancamento.trim() !== ''))];
  if (uniqueIds.length === 0) return getConciliacao(idConciliacao);
  await prisma.$transaction(async (tx) => {
    const idPlaceholders = uniqueIds.map((_, index) => `$${index + 2}`).join(', ');
    await tx.$executeRawUnsafe(
      `
        update lancamentos_conciliacao
        set status_usuario = $${uniqueIds.length + 2},
            observacao = $${uniqueIds.length + 3},
            marcado_por = $${uniqueIds.length + 4},
            marcado_em = now()
        where conciliacao_id = $1
          and id in (${idPlaceholders})
      `,
      idConciliacao,
      ...uniqueIds,
      statusUsuario,
      observacao ?? null,
      userId
    );
    await syncResumo(tx as typeof prisma, idConciliacao);
    await tx.$executeRawUnsafe(
      `
        insert into log_auditoria_conciliacao (id, conciliacao_id, acao, detalhes, usuario)
        values ($1, $2, 'MARCACAO_LOTE', $3::jsonb, $4)
      `,
      id('audit'),
      idConciliacao,
      JSON.stringify({ ids: uniqueIds, statusUsuario, observacao: observacao ?? null }),
      userId
    );
  }, {
    maxWait: 10_000,
    timeout: 120_000,
  });
  return getConciliacao(idConciliacao);
}

export async function finalizarConciliacao(idConciliacao: string, userId: string): Promise<ConciliacaoRegistro | null> {
  const atual = await getConciliacao(idConciliacao);
  if (!atual || atual.resumo.pendentes > 0) return null;
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(
      `
        update conciliacoes
        set status = 'FINALIZADO',
            finalizado_em = now(),
            finalizado_por = $2,
            pdf_url = $3
        where id = $1
      `,
      idConciliacao,
      userId,
      `/api/japreceive/conciliacao/${idConciliacao}/pdf`
    );
    await tx.$executeRawUnsafe(
      `
        insert into log_auditoria_conciliacao (id, conciliacao_id, acao, detalhes, usuario)
        values ($1, $2, 'FINALIZADA', $3::jsonb, $4)
      `,
      id('audit'),
      idConciliacao,
      JSON.stringify({ finalizadoEm: new Date().toISOString() }),
      userId
    );
  }, {
    maxWait: 10_000,
    timeout: 120_000,
  });
  return getConciliacao(idConciliacao);
}

export async function getContasMapeamento(empresa?: Empresa): Promise<Array<{ empresa: Empresa; nomeAba: string; codigoSistema: string; schemaParser: string }>> {
  const rows = await prisma.$queryRawUnsafe<Array<any>>(
    `
      select empresa, nome_aba, codigo_sistema, schema_parser
      from contas_mapeamento
      where ($1::text is null or empresa = $1) and ativa = true
      order by empresa asc, nome_aba asc
    `,
    empresa ?? null
  );
  if (rows.length > 0) {
    return rows.map((row) => ({
      empresa: row.empresa,
      nomeAba: row.nome_aba,
      codigoSistema: row.codigo_sistema,
      schemaParser: row.schema_parser,
    }));
  }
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

export async function suggestCrossBanco(
  idConciliacao: string,
  payload: { valorCentavos: number; data?: string; bancoAtual?: string }
): Promise<Array<{ bancoNomeAba: string; dataBanco: string; historicoBanco: string }>> {
  const clauses = [
    'conciliacao_id = $1',
    '(coalesce(entrada_banco_centavos, 0) = $2 or coalesce(saida_banco_centavos, 0) = $2)',
  ];
  const params: any[] = [idConciliacao, payload.valorCentavos];
  if (payload.data) {
    params.push(new Date(payload.data));
    clauses.push(`data_banco = $${params.length}`);
  }
  if (payload.bancoAtual) {
    params.push(payload.bancoAtual);
    clauses.push(`banco_nome_aba <> $${params.length}`);
  }
  const rows = await prisma.$queryRawUnsafe<Array<any>>(
    `
      select banco_nome_aba, data_banco, historico_banco
      from lancamentos_conciliacao
      where ${clauses.join(' and ')}
      order by data_banco asc nulls last, banco_nome_aba asc
      limit 10
    `,
    ...params
  );
  return rows.map((row) => ({
    bancoNomeAba: row.banco_nome_aba,
    dataBanco: toDateOnly(row.data_banco) ?? '1970-01-01',
    historicoBanco: row.historico_banco ?? '',
  }));
}

export async function getRegrasAutoClassificacao(): Promise<Array<{ id: string; empresa?: Empresa; padrao: string; classificacao: string; ativa: boolean }>> {
  const rows = await prisma.$queryRawUnsafe<Array<any>>(
    `select id, empresa, padrao, classificacao, ativa from regras_auto_classificacao order by empresa asc nulls first, padrao asc`
  );
  if (rows.length > 0) {
    return rows.map((row) => ({
      id: row.id,
      ...(row.empresa ? { empresa: row.empresa } : {}),
      padrao: row.padrao,
      classificacao: row.classificacao,
      ativa: row.ativa,
    }));
  }
  return [...REGRAS];
}

export async function createRegraAutoClassificacao(input: { empresa?: Empresa; padrao: string; classificacao: string }): Promise<{ id: string; empresa?: Empresa; padrao: string; classificacao: string; ativa: boolean }> {
  const itemId = id('reg');
  await prisma.$executeRawUnsafe(
    `
      insert into regras_auto_classificacao (id, empresa, padrao, campo_alvo, classificacao, ativa)
      values ($1, $2, $3, 'historico_banco', $4, true)
    `,
    itemId,
    input.empresa ?? null,
    input.padrao,
    input.classificacao
  );
  return {
    id: itemId,
    ...(input.empresa ? { empresa: input.empresa } : {}),
    padrao: input.padrao,
    classificacao: input.classificacao,
    ativa: true,
  };
}
