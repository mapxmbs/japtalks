import ExcelJS from 'exceljs';
import { prisma } from '../../lib/prisma';
import type { Prisma } from '@prisma/client';

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: Array<{ row: number; reason: string }>;
  preview?: ParsedRow[];
}

export interface ParsedRow {
  rowIndex: number;
  fields: Record<string, string | number | null>;
  warnings: string[];
  willSkip?: boolean;
  skipReason?: string;
}

// ─────────────── Helpers ────────────────────────────────────────────────────

function norm(s: unknown): string {
  if (typeof s !== 'string') return '';
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cellStr(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v == null) return '';
  if (typeof v === 'object' && v !== null && 'text' in v) return String((v as { text: unknown }).text).trim();
  if (typeof v === 'object' && v !== null && 'result' in v) return String((v as { result: unknown }).result).trim();
  return String(v).trim();
}

function cellNum(cell: ExcelJS.Cell): number | null {
  const v = cell.value;
  if (v == null || v === '') return null;
  if (typeof v === 'number') return v;
  if (typeof v === 'object' && v !== null) {
    const r = (v as { result?: unknown }).result;
    if (typeof r === 'number') return r;
  }
  const raw = String(v).trim().replace(/\s/g, '');
  // Handle Brazilian format: 1.234,56 → 1234.56
  // Multiple dots without comma = thousands separators: 1.234.567 → 1234567
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : (raw.match(/\./g) ?? []).length > 1
    ? raw.replace(/\./g, '')
    : raw;
  const n = parseFloat(normalized);
  return isNaN(n) ? null : n;
}

function cellDate(cell: ExcelJS.Cell): Date | null {
  const v = cell.value;
  if (v == null) return null;
  // All branches return noon UTC (12:00:00Z) to avoid timezone-related date shifts
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return null;
    return new Date(Date.UTC(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate(), 12, 0, 0, 0));
  }
  if (typeof v === 'number') {
    const d = new Date((v - 25569) * 86400 * 1000);
    if (isNaN(d.getTime())) return null;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0, 0));
  }
  const s = String(v).trim();
  if (!s) return null;
  // Try DD/MM/YYYY
  const ptBr = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ptBr) {
    const [, day, month, year] = ptBr;
    return new Date(`${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}T12:00:00Z`);
  }
  const d = new Date(s);
  if (isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0, 0, 0));
}

// Known keywords that typically appear in header rows
const HEADER_KEYWORDS = ['placa', 'data', 'km', 'marca', 'modelo', 'litros', 'valor', 'custo',
  'total', 'fornecedor', 'tipo', 'descricao', 'motorista', 'veiculo', 'combustivel', 'qtd', 'qtde'];

// Brand detection patterns for FROTA vehicle model strings like "MERCEDES BENZ 710", "VW/8150", "HYUNDAI/HR HDB"
const BRAND_PATTERNS: [RegExp, string][] = [
  [/^I\/M\.\s*(BENZ|MERCEDES[-\s]BENZ|MERCEDES)/i, 'Mercedes-Benz'],
  [/^(MERCEDES[-\s]BENZ|MERCEDES\s+BENZ|MERCEDES)/i, 'Mercedes-Benz'],
  [/^(VOLKSWAGEN|VW)\b/i, 'Volkswagen'],
  [/^VOLVO\b/i, 'Volvo'],
  [/^SCANIA\b/i, 'Scania'],
  [/^FORD\b/i, 'Ford'],
  [/^IVECO\b/i, 'Iveco'],
  [/^RENAULT\b/i, 'Renault'],
  [/^MAN\b/i, 'MAN'],
  [/^HYUNDAI\b/i, 'Hyundai'],
  [/^TOYOTA\b/i, 'Toyota'],
  [/^FIAT\b/i, 'Fiat'],
  [/^(GM|CHEVROLET)\b/i, 'Chevrolet'],
  [/^DAF\b/i, 'DAF'],
  [/^AGRALE\b/i, 'Agrale'],
  [/^EFFA\b/i, 'EFFA'],
];

function parseBrandModel(raw: string): { brand: string; model: string } {
  const s = raw.trim();
  for (const [regex, normalized] of BRAND_PATTERNS) {
    const match = s.match(regex);
    if (match) {
      const rest = s.slice(match[0].length).replace(/^[\s/]+/, '').trim();
      return { brand: normalized, model: rest || s };
    }
  }
  // Fallback: try "/" separator (e.g. unknown brand like "EFFA/V21")
  const slashIdx = s.indexOf('/');
  if (slashIdx > 0 && slashIdx < 20) {
    return { brand: s.slice(0, slashIdx).trim(), model: s.slice(slashIdx + 1).trim() };
  }
  // Last resort: first word = brand
  const parts = s.split(/\s+/);
  return { brand: parts[0] ?? s, model: parts.slice(1).join(' ') || s };
}

/**
 * Finds the data header row by scanning up to row 10 for the row that contains
 * the most keyword matches. Falls back to the first row with >= 2 cells.
 * This handles sheets where rows 1-N are titles/summaries before the real headers.
 */
function findHeaderRow(worksheet: ExcelJS.Worksheet): number {
  let bestRow = 1;
  let bestScore = 0;
  for (let r = 1; r <= 10; r++) {
    const row = worksheet.getRow(r);
    let score = 0;
    row.eachCell((cell) => {
      const key = norm(cellStr(cell));
      if (HEADER_KEYWORDS.some((kw) => key === kw || key.startsWith(kw + ' ') || key.endsWith(' ' + kw))) {
        score++;
      }
    });
    if (score > bestScore) { bestScore = score; bestRow = r; }
  }
  return bestRow;
}

function buildHeaderMap(worksheet: ExcelJS.Worksheet): { map: Record<string, number>; headerRow: number } {
  const map: Record<string, number> = {};
  const headerRow = findHeaderRow(worksheet);
  worksheet.getRow(headerRow).eachCell((cell, colNumber) => {
    const key = norm(cellStr(cell));
    if (key) map[key] = colNumber;
  });
  return { map, headerRow };
}

/** Returns detected column names for error messages */
function detectedColumns(map: Record<string, number>): string {
  return Object.keys(map).map((k) => `"${k}"`).join(', ') || '(nenhuma)';
}

/** Returns the column number for any of the candidate names, or undefined */
function col(map: Record<string, number>, ...candidates: string[]): number | undefined {
  for (const c of candidates) {
    const k = norm(c);
    if (map[k] !== undefined) return map[k];
  }
  return undefined;
}

function getCell(row: ExcelJS.Row, colNum: number | undefined): ExcelJS.Cell {
  return colNum !== undefined ? row.getCell(colNum) : { value: null } as unknown as ExcelJS.Cell;
}

// ─────────────── Format Detection ───────────────────────────────────────────

/** Retorna true se o buffer parecer uma planilha FROTA (multi-sheet com "PLACA:" no cabeçalho) */
export async function isFleetFormat(buffer: Buffer): Promise<boolean> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  if (workbook.worksheets.length > 1) return true;
  const ws = workbook.worksheets[0];
  if (!ws) return false;
  // Check for "PLACA:" label in col 1 of rows 2-6
  for (let r = 2; r <= 6; r++) {
    const cellVal = norm(cellStr(ws.getRow(r).getCell(1)));
    if (cellVal === 'placa' || cellVal === 'placa:') return true;
  }
  return false;
}

// ─────────────── Vehicle Import ────────────────────────────────────────────

export interface ParsedVehicle {
  rowIndex: number;
  plate: string;
  brand: string;
  model: string;
  year: number | null;
  color: string | null;
  fuelType: string | null;
  currentMileage: number | null;
  chassisNumber: string | null;
  renavam: string | null;
  error?: string;
}

export async function parseVehicleBuffer(buffer: Buffer): Promise<ParsedVehicle[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = workbook.worksheets[0];
  if (!ws) throw new Error('Planilha vazia ou inválida');

  const { map: headers, headerRow } = buildHeaderMap(ws);
  const cPlate    = col(headers, 'placa', 'placa veiculo', 'placa do veiculo', 'numero placa', 'placa vei');
  const cBrand    = col(headers, 'marca', 'fabricante', 'montadora', 'fabricante veiculo');
  const cModel    = col(headers, 'modelo', 'veiculo', 'modelo veiculo');
  const cYear     = col(headers, 'ano', 'ano fabricacao', 'ano modelo', 'ano fab');
  const cColor    = col(headers, 'cor', 'cor veiculo', 'coloracao');
  const cFuel     = col(headers, 'combustivel', 'tipo combustivel', 'tipo de combustivel', 'tipo comb', 'comb', 'gasolina', 'diesel', 'etanol');
  const cMileage  = col(headers, 'km', 'km atual', 'odometro', 'quilometragem', 'hodometro', 'quilometragem atual', 'hodometro atual');
  const cChassis  = col(headers, 'chassi', 'numero chassi', 'chassi numero', 'chassis');
  const cRenavam  = col(headers, 'renavam', 'numero renavam');

  if (cPlate === undefined) {
    throw new Error(`Coluna "Placa" não encontrada. Colunas detectadas: ${detectedColumns(headers)}`);
  }

  const result: ParsedVehicle[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRow) return; // skip header and title rows
    const plate = cellStr(getCell(row, cPlate)).toUpperCase().replace(/[\s\-]/g, '');
    if (!plate) return; // skip empty rows

    const brand = cellStr(getCell(row, cBrand));
    const model = cellStr(getCell(row, cModel));
    const year  = cellNum(getCell(row, cYear));
    const color = cellStr(getCell(row, cColor)) || null;
    const fuelRaw = cellStr(getCell(row, cFuel));
    const fuelType = fuelRaw || null;
    const mileage = cellNum(getCell(row, cMileage));
    const chassis = cellStr(getCell(row, cChassis)) || null;
    const renavam = cellStr(getCell(row, cRenavam)) || null;

    const parsed: ParsedVehicle = {
      rowIndex: rowNumber,
      plate,
      brand: brand || 'Desconhecida',
      model: model || 'Desconhecido',
      year: year ? Math.round(year) : null,
      color,
      fuelType,
      currentMileage: mileage,
      chassisNumber: chassis,
      renavam,
    };

    if (!brand) parsed.error = 'Marca ausente';
    if (!model) parsed.error = (parsed.error ? parsed.error + '; ' : '') + 'Modelo ausente';

    result.push(parsed);
  });

  return result;
}

export async function importVehicles(
  buffer: Buffer,
  dryRun = false
): Promise<ImportResult> {
  const rows = await parseVehicleBuffer(buffer);
  const result: ImportResult = { imported: 0, skipped: 0, errors: [], preview: [] };

  // Fetch existing plates for deduplication
  const existingPlates = new Set(
    (await prisma.vehicle.findMany({ select: { plate: true } })).map((v) => v.plate)
  );

  for (const row of rows) {
    if (!row.plate) { result.skipped++; continue; }

    if (existingPlates.has(row.plate)) {
      result.skipped++;
      result.preview!.push({
        rowIndex: row.rowIndex,
        fields: { placa: row.plate, marca: row.brand, modelo: row.model },
        warnings: [],
        willSkip: true,
        skipReason: 'Placa já cadastrada',
      });
      continue;
    }

    if (dryRun) {
      result.imported++;
      result.preview!.push({
        rowIndex: row.rowIndex,
        fields: { placa: row.plate, marca: row.brand, modelo: row.model, ano: row.year, cor: row.color },
        warnings: row.error ? [row.error] : [],
        willSkip: false,
      });
      continue;
    }

    try {
      const data: Prisma.VehicleUncheckedCreateInput = {
        plate: row.plate,
        brand: row.brand,
        model: row.model,
        year: row.year ?? new Date().getFullYear(),
        ...(row.color && { color: row.color }),
        ...(row.fuelType && { fuelType: row.fuelType }),
        ...(row.currentMileage != null && { currentMileage: row.currentMileage }),
        ...(row.chassisNumber && { chassisNumber: row.chassisNumber }),
        ...(row.renavam && { renavam: row.renavam }),
      };
      await prisma.vehicle.create({ data });
      existingPlates.add(row.plate);
      result.imported++;
    } catch (err) {
      result.errors.push({ row: row.rowIndex, reason: (err as Error).message || 'Erro desconhecido' });
    }
  }

  return result;
}

// ─────────────── Fuel Import ────────────────────────────────────────────────

export interface ParsedFuelEntry {
  rowIndex: number;
  plate: string;
  refuelDate: Date | null;
  liters: number | null;
  amount: number | null;
  stationName: string | null;
  odometerKm: number | null;
  fuelType: string | null;
  pricePerLiter: number | null;
  error?: string;
}

const PT_MONTHS: Record<string, number> = {
  janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
  julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12,
};

function parseMonthSheetName(name: string): Date | null {
  const n = norm(name);
  const yearMatch = n.match(/(\d{4})/);
  if (!yearMatch) return null;
  const year = parseInt(yearMatch[1]!, 10);
  for (const [month, num] of Object.entries(PT_MONTHS)) {
    if (n.includes(month)) return new Date(Date.UTC(year, num - 1, 1));
  }
  return null;
}

const FUEL_TYPE_MAP: Record<string, string> = {
  'diesel': 'DIESEL', 'diesel s10': 'DIESEL', 'diesel-s10': 'DIESEL',
  'diesel s500': 'DIESEL', 'diesel comum': 'DIESEL', 'oleo diesel': 'DIESEL',
  'gasolina': 'GASOLINA', 'gasolina comum': 'GASOLINA',
  'gasolina aditivada': 'GASOLINA_ADITIVADA', 'gasolina premium': 'GASOLINA_ADITIVADA',
  'etanol': 'ETANOL', 'alcool': 'ETANOL',
  'gnv': 'GNV', 'gas natural': 'GNV',
};

export async function parseFuelBuffer(buffer: Buffer): Promise<ParsedFuelEntry[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  if (!workbook.worksheets.length) throw new Error('Planilha vazia ou inválida');

  const result: ParsedFuelEntry[] = [];

  for (const ws of workbook.worksheets) {
    const { map: headers, headerRow } = buildHeaderMap(ws);
    const cPlate    = col(headers, 'placa', 'placa veiculo', 'veiculo', 'numero placa', 'placa vei');
    const cDate     = col(headers, 'data', 'data abastecimento', 'data do abastecimento', 'data abast', 'dt', 'data lanc', 'data lancamento');
    const cLiters   = col(headers, 'litros', 'litro', 'quantidade', 'litros abastecidos', 'qtd', 'volume', 'lts', 'lt', 'litros (l)', 'qtde', 'qtde de litros', 'quantidade de litros', 'volume litros');
    const cAmount   = col(headers, 'total', 'valor', 'custo', 'valor total', 'custo total', 'r$', 'preco', 'preço', 'vlr', 'valor pago', 'valor nota', 'valor da nota');
    const cStation  = col(headers, 'posto', 'nome posto', 'estabelecimento', 'local', 'fornecedor', 'empresa', 'posto combustivel');
    const cOdometerFinal   = col(headers, 'km final', 'km atual', 'hodometro final', 'hodometro atual', 'odometro', 'hodometro', 'quilometragem', 'km saida');
    const cOdometerInitial = col(headers, 'km entrada', 'km inicial', 'km');
    const cFuelType    = col(headers, 'tipo do combustivel', 'tipo de combustivel', 'tipo combustivel', 'combustivel', 'tipo comb');
    const cPricePerLtr = col(headers, 'valor por litro', 'preco por litro', 'preco litro', 'litro', 'vlr litro');

    if (cPlate === undefined) continue; // Skip sheets without a plate column

    // If no date column, try to infer from the sheet name (e.g. "Janeiro 2026")
    const fallbackDate = cDate === undefined ? parseMonthSheetName(ws.name) : null;
    if (cDate === undefined && fallbackDate === null) continue; // Can't determine date, skip sheet

    const FOOTER_PLATES = ['TOTAL', 'SALDO', 'SUBTOTAL', 'MEDIA', 'DESCRICAO'];
    ws.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRow) return;
      const plate = cellStr(getCell(row, cPlate)).toUpperCase().replace(/[\s\-]/g, '');
      if (!plate) return;
      if (FOOTER_PLATES.some((kw) => plate.includes(kw))) return;

      const rawLiters = cellNum(getCell(row, cLiters));
      const rawAmount = cellNum(getCell(row, cAmount));
      const fuelTypeRaw = cFuelType !== undefined ? cellStr(getCell(row, cFuelType)) : '';
      const parsed: ParsedFuelEntry = {
        rowIndex: rowNumber,
        plate,
        refuelDate: cDate !== undefined ? cellDate(getCell(row, cDate)) : fallbackDate,
        liters: rawLiters != null ? Math.round(rawLiters * 1000) / 1000 : null,
        amount: rawAmount != null ? Math.round(rawAmount * 100) / 100 : null,
        stationName: cellStr(getCell(row, cStation)) || null,
        odometerKm: cellNum(getCell(row, cOdometerFinal)) ?? cellNum(getCell(row, cOdometerInitial)),
        fuelType: fuelTypeRaw ? (FUEL_TYPE_MAP[norm(fuelTypeRaw)] ?? fuelTypeRaw.toUpperCase()) : null,
        pricePerLiter: cPricePerLtr !== undefined ? cellNum(getCell(row, cPricePerLtr)) : null,
      };

      if (!parsed.refuelDate) parsed.error = 'Data inválida ou ausente';
      if (parsed.liters == null || parsed.liters <= 0) parsed.error = (parsed.error ? parsed.error + '; ' : '') + 'Litros inválidos';
      if (parsed.amount == null || parsed.amount <= 0) parsed.error = (parsed.error ? parsed.error + '; ' : '') + 'Valor inválido';

      result.push(parsed);
    });
  }

  if (result.length === 0) {
    throw new Error('Nenhuma linha válida encontrada. Verifique se a planilha possui coluna "Placa" e dados de abastecimento.');
  }

  return result;
}

async function findDuplicateFuelEntry(
  vehicleId: string, refuelDate: Date, amount: number, liters: number,
): Promise<{ id: string; odometerKm: unknown; fuelType: string | null; pricePerLiter: unknown } | null> {
  const dayMs = 86_400_000;
  return prisma.fuelEntry.findFirst({
    where: {
      vehicleId,
      refuelDate: { gte: new Date(refuelDate.getTime() - dayMs), lte: new Date(refuelDate.getTime() + dayMs) },
      OR: [
        { amount: { gte: amount * 0.95, lte: amount * 1.05 } },
        { liters: { gte: liters * 0.95, lte: liters * 1.05 } },
      ],
    },
    select: { id: true, odometerKm: true, fuelType: true, pricePerLiter: true },
  });
}

export async function importFuelEntries(
  buffer: Buffer,
  dryRun = false,
  createdBy?: string
): Promise<ImportResult> {
  const rows = await parseFuelBuffer(buffer);
  const result: ImportResult = { imported: 0, skipped: 0, errors: [], preview: [] };

  // Build plate → vehicleId lookup
  const vehicles = await prisma.vehicle.findMany({ select: { id: true, plate: true } });
  const plateToId = new Map(vehicles.map((v) => [v.plate, v.id]));

  for (const row of rows) {
    if (row.error) {
      result.errors.push({ row: row.rowIndex, reason: row.error });
      continue;
    }

    const vehicleId = plateToId.get(row.plate);
    if (!vehicleId) {
      result.errors.push({ row: row.rowIndex, reason: `Veículo com placa "${row.plate}" não encontrado` });
      continue;
    }

    // Check for duplicates (same vehicle + similar date + similar amount/liters)
    const existing = await findDuplicateFuelEntry(
      vehicleId, row.refuelDate!, row.amount!, row.liters!,
    );
    if (existing) {
      // Enriquecer duplicata com campos que estavam faltando
      const enrichData: Record<string, unknown> = {};
      if (existing.odometerKm == null && row.odometerKm != null) enrichData['odometerKm'] = row.odometerKm;
      if (!existing.fuelType && row.fuelType) enrichData['fuelType'] = row.fuelType;
      if (existing.pricePerLiter == null && row.pricePerLiter != null) enrichData['pricePerLiter'] = row.pricePerLiter;

      if (Object.keys(enrichData).length > 0 && !dryRun) {
        await prisma.fuelEntry.update({ where: { id: existing.id }, data: enrichData });
      }

      result.skipped++;
      result.preview?.push({
        rowIndex: row.rowIndex,
        fields: {
          placa: row.plate,
          data: row.refuelDate?.toLocaleDateString('pt-BR') ?? '',
          litros: row.liters,
          valor: row.amount,
        },
        warnings: Object.keys(enrichData).length > 0
          ? [`Campos atualizados: ${Object.keys(enrichData).join(', ')}`]
          : [],
        willSkip: true,
        skipReason: Object.keys(enrichData).length > 0
          ? 'Duplicata enriquecida com dados faltantes'
          : 'Abastecimento similar já existe (possível duplicata)',
      });
      continue;
    }

    if (dryRun) {
      result.imported++;
      result.preview!.push({
        rowIndex: row.rowIndex,
        fields: {
          placa: row.plate,
          data: row.refuelDate?.toLocaleDateString('pt-BR') ?? '',
          litros: row.liters,
          valor: row.amount,
          posto: row.stationName,
          combustivel: row.fuelType,
        },
        warnings: [],
        willSkip: false,
      });
      continue;
    }

    try {
      await prisma.fuelEntry.create({
        data: {
          vehicleId,
          refuelDate: row.refuelDate!,
          liters: row.liters!,
          amount: row.amount!,
          source: 'manual',
          ...(row.stationName && { stationName: row.stationName }),
          ...(row.odometerKm != null && { odometerKm: row.odometerKm }),
          ...(row.fuelType && { fuelType: row.fuelType }),
          ...(row.pricePerLiter != null && { pricePerLiter: row.pricePerLiter }),
          ...(createdBy && { createdBy }),
        },
      });
      result.imported++;
    } catch (err) {
      result.errors.push({ row: row.rowIndex, reason: (err as Error).message || 'Erro desconhecido' });
    }
  }

  // Backfill kmTraveled para entradas com odometerKm dos veículos importados/enriquecidos
  if (!dryRun) {
    const vehicleIds = [...new Set(rows
      .filter(r => !r.error && r.odometerKm != null)
      .map(r => plateToId.get(r.plate))
      .filter((id): id is string => id != null),
    )];
    if (vehicleIds.length > 0) {
      await backfillKmTraveled(vehicleIds);
    }
  }

  return result;
}

/**
 * Computa kmTraveled a partir de deltas de odometerKm para entradas que têm
 * odômetro mas não têm kmTraveled. Atualiza diretamente no banco.
 */
async function backfillKmTraveled(vehicleIds: string[]): Promise<number> {
  const entries = await prisma.fuelEntry.findMany({
    where: { vehicleId: { in: vehicleIds }, odometerKm: { not: null } },
    select: { id: true, vehicleId: true, refuelDate: true, odometerKm: true, kmTraveled: true },
    orderBy: [{ vehicleId: 'asc' }, { refuelDate: 'asc' }],
  });

  const updates: { id: string; kmTraveled: number }[] = [];
  const prevByVehicle = new Map<string, { odometerKm: number }>();

  for (const e of entries) {
    const odo = Number(e.odometerKm);
    const prev = prevByVehicle.get(e.vehicleId);

    if (prev != null && (e.kmTraveled == null || Number(e.kmTraveled) === 0)) {
      const delta = odo - prev.odometerKm;
      if (delta > 0 && delta < 10000) {
        updates.push({ id: e.id, kmTraveled: delta });
      }
    }

    prevByVehicle.set(e.vehicleId, { odometerKm: odo });
  }

  if (updates.length > 0) {
    await prisma.$transaction(
      updates.map(u => prisma.fuelEntry.update({ where: { id: u.id }, data: { kmTraveled: u.kmTraveled } })),
    );
  }

  return updates.length;
}

// ─────────────── Maintenance Import ─────────────────────────────────────────

const MAINTENANCE_TYPE_MAP: Record<string, string> = {
  preventiva: 'PREVENTIVE',
  preventivo: 'PREVENTIVE',
  'manutencao preventiva': 'PREVENTIVE',
  corretiva: 'CORRECTIVE',
  corretivo: 'CORRECTIVE',
  'manutencao corretiva': 'CORRECTIVE',
  inspecao: 'INSPECTION',
  revisao: 'PREVENTIVE',
  outros: 'OTHER',
  outro: 'OTHER',
};

export interface ParsedMaintenance {
  rowIndex: number;
  plate: string;
  maintenanceType: string;
  completedDate: Date | null;
  totalCost: number | null;
  serviceProvider: string | null;
  description: string | null;
  error?: string;
}

export async function parseMaintenanceBuffer(buffer: Buffer): Promise<ParsedMaintenance[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = workbook.worksheets[0];
  if (!ws) throw new Error('Planilha vazia ou inválida');

  const { map: headers, headerRow } = buildHeaderMap(ws);
  const cPlate    = col(headers, 'placa', 'placa veiculo', 'veiculo', 'numero placa', 'placa vei');
  const cType     = col(headers, 'tipo', 'tipo manutencao', 'tipo de manutencao', 'categoria', 'tipo servico');
  const cDate     = col(headers, 'data', 'data manutencao', 'data do servico', 'data servico', 'data conclusao', 'dt', 'data lanc', 'data da manutencao');
  const cCost     = col(headers, 'valor', 'custo', 'valor total', 'custo total', 'total', 'preco', 'preço', 'vlr', 'r$', 'valor da nota', 'vlr unitario', 'valor nota');
  const cProvider = col(headers, 'fornecedor', 'prestador', 'oficina', 'empresa', 'prestador servico');
  const cDesc     = col(headers, 'descricao', 'servico', 'observacao', 'descricao servico', 'obs', 'descricao manutencao', 'referencia da peca', 'referencia peca', 'peca servico');

  if (cPlate === undefined) {
    throw new Error(`Coluna "Placa" não encontrada. Colunas detectadas: ${detectedColumns(headers)}`);
  }

  const result: ParsedMaintenance[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber <= headerRow) return;
    const plate = cellStr(getCell(row, cPlate)).toUpperCase().replace(/[\s\-]/g, '');
    if (!plate) return;

    const typeRaw = norm(cellStr(getCell(row, cType)));
    const maintenanceType = MAINTENANCE_TYPE_MAP[typeRaw] ?? 'OTHER';

    const parsed: ParsedMaintenance = {
      rowIndex: rowNumber,
      plate,
      maintenanceType,
      completedDate: cellDate(getCell(row, cDate)),
      totalCost: cellNum(getCell(row, cCost)),
      serviceProvider: cellStr(getCell(row, cProvider)) || null,
      description: cellStr(getCell(row, cDesc)) || null,
    };

    if (parsed.totalCost == null || parsed.totalCost < 0) {
      parsed.error = 'Valor total inválido ou ausente';
    }

    result.push(parsed);
  });

  return result;
}

export async function importMaintenances(
  buffer: Buffer,
  dryRun = false
): Promise<ImportResult> {
  const rows = await parseMaintenanceBuffer(buffer);
  const result: ImportResult = { imported: 0, skipped: 0, errors: [], preview: [] };

  const vehicles = await prisma.vehicle.findMany({ select: { id: true, plate: true } });
  const plateToId = new Map(vehicles.map((v) => [v.plate, v.id]));

  for (const row of rows) {
    if (row.error) {
      result.errors.push({ row: row.rowIndex, reason: row.error });
      continue;
    }

    const vehicleId = plateToId.get(row.plate);
    if (!vehicleId) {
      result.errors.push({ row: row.rowIndex, reason: `Veículo com placa "${row.plate}" não encontrado` });
      continue;
    }

    if (dryRun) {
      result.imported++;
      result.preview!.push({
        rowIndex: row.rowIndex,
        fields: {
          placa: row.plate,
          tipo: row.maintenanceType,
          data: row.completedDate?.toLocaleDateString('pt-BR') ?? '',
          valor: row.totalCost,
          fornecedor: row.serviceProvider,
        },
        warnings: [],
        willSkip: false,
      });
      continue;
    }

    try {
      await prisma.maintenance.create({
        data: {
          vehicleId,
          maintenanceType: row.maintenanceType as 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER',
          status: 'COMPLETED',
          totalCost: row.totalCost!,
          ...(row.completedDate && { completedDate: row.completedDate }),
          ...(row.serviceProvider && { serviceProvider: row.serviceProvider }),
          ...(row.description && { description: row.description }),
        },
      });
      result.imported++;
    } catch (err) {
      result.errors.push({ row: row.rowIndex, reason: (err as Error).message || 'Erro desconhecido' });
    }
  }

  return result;
}

// ─────────────── Fleet Import (FROTA format — multi-sheet) ───────────────────
//
// Format: each worksheet = one vehicle
//   Row 2: "VEÍCULO: <model>"     ← col 2
//   Row 4: "PLACA: <plate>"       ← col 2
//   Row 5: data headers
//   Row 6+: maintenance records

export interface FleetImportResult {
  vehiclesImported: number;
  vehiclesSkipped: number;
  maintenancesImported: number;
  vehiclesOnly?: boolean;
  errors: Array<{ sheet: string; row: number; reason: string }>;
  preview?: Array<{ sheet: string; plate: string; brand: string; model: string; maintenanceCount: number }>;
}

const FLEET_TYPE_MAP: Record<string, string> = {
  preventiva: 'PREVENTIVE',
  preventivo: 'PREVENTIVE',
  corretiva: 'CORRECTIVE',
  corretivo: 'CORRECTIVE',
  inspecao: 'INSPECTION',
  revisao: 'PREVENTIVE',
  outros: 'OTHER',
  outro: 'OTHER',
};

export async function importFleet(buffer: Buffer, dryRun = false, vehiclesOnly = false): Promise<FleetImportResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const fleetResult: FleetImportResult = {
    vehiclesImported: 0, vehiclesSkipped: 0, maintenancesImported: 0, vehiclesOnly, errors: [], preview: [],
  };

  const existingPlates = new Set(
    (await prisma.vehicle.findMany({ select: { plate: true } })).map((v) => v.plate)
  );

  for (const ws of workbook.worksheets) {
    const sheetName = ws.name;
    const plateRaw = cellStr(ws.getRow(4).getCell(2)).toUpperCase().replace(/[\s\-]/g, '');
    if (!plateRaw) {
      fleetResult.errors.push({ sheet: sheetName, row: 4, reason: 'Placa não encontrada (linha 4, col 2)' });
      continue;
    }
    const modelRaw = cellStr(ws.getRow(2).getCell(2)).trim();

    // Find the data header row — skip rows 1-4 (vehicle info: VEÍCULO, MOTORISTA, PLACA, etc.)
    // Row 1 has "HISTÓRICO VEICULAR" + "TOTAL GASTO" which would falsely score ≥2 if scanning from row 1
    let headerRow = 5;
    let bestScore = 0;
    for (let r = 4; r <= 12; r++) {
      let score = 0;
      ws.getRow(r).eachCell((c) => {
        const k = norm(cellStr(c));
        if (HEADER_KEYWORDS.some((kw) => k === kw || k.includes(kw))) score++;
      });
      if (score > bestScore) { bestScore = score; headerRow = r; }
    }

    const hmap: Record<string, number> = {};
    ws.getRow(headerRow).eachCell((cell, colNum) => {
      const k = norm(cellStr(cell));
      if (k) hmap[k] = colNum;
    });

    const cDate     = col(hmap, 'data', 'data da manutencao', 'data manutencao', 'data do servico');
    const cDesc     = col(hmap, 'referencia da peca', 'referencia peca', 'descricao', 'servico',
                           'peca servico', 'referencia da peca/servico', 'referencia da peca e servico');
    const cProvider = col(hmap, 'fornecedor', 'prestador', 'oficina', 'empresa');
    const cKm       = col(hmap, 'km', 'odometro', 'hodometro', 'quilometragem');
    const cType     = col(hmap, 'tipo de manutencao', 'tipo manutencao', 'tipo');
    const cCost     = col(hmap, 'valor da nota', 'valor nota', 'vlr unitario', 'valor', 'custo', 'total');

    if (dryRun) {
      // Count only rows that would actually be imported (same filters as real import)
      let count = 0;
      if (!vehiclesOnly) {
        ws.eachRow((row, rowNumber) => {
          if (rowNumber <= headerRow) return;
          const completedDate = cellDate(getCell(row, cDate));
          if (!completedDate) return;
          const totalCost = cellNum(getCell(row, cCost));
          if (totalCost == null || totalCost < 0) return;
          count++;
        });
      }
      const { brand: previewBrand, model: previewModel } = parseBrandModel(modelRaw || 'Desconhecido');
      fleetResult.preview!.push({ sheet: sheetName, plate: plateRaw, brand: previewBrand, model: previewModel, maintenanceCount: count });
      fleetResult.vehiclesImported++;
      if (!vehiclesOnly) fleetResult.maintenancesImported += count;
      continue;
    }

    let vehicleId: string;
    if (existingPlates.has(plateRaw)) {
      fleetResult.vehiclesSkipped++;
      const v = await prisma.vehicle.findFirst({ where: { plate: plateRaw }, select: { id: true } });
      if (!v) { fleetResult.errors.push({ sheet: sheetName, row: 0, reason: `Veículo ${plateRaw} não encontrado` }); continue; }
      vehicleId = v.id;
    } else {
      const { brand, model } = parseBrandModel(modelRaw || 'Desconhecido');
      const v = await prisma.vehicle.create({ data: { plate: plateRaw, brand: brand || 'Desconhecida', model: model || 'Desconhecido', year: new Date().getFullYear() } });
      existingPlates.add(plateRaw);
      vehicleId = v.id;
      fleetResult.vehiclesImported++;
    }

    if (vehiclesOnly) continue;

    const creates: Promise<void>[] = [];
    ws.eachRow((row, rowNumber) => {
      if (rowNumber <= headerRow) return;
      const completedDate = cellDate(getCell(row, cDate));
      if (!completedDate) return;
      const totalCost = cellNum(getCell(row, cCost));
      if (totalCost == null || totalCost < 0) return;
      const typeRaw = norm(cellStr(getCell(row, cType)));
      const maintenanceType = FLEET_TYPE_MAP[typeRaw] ?? 'OTHER';
      const description = cellStr(getCell(row, cDesc)) || null;
      const serviceProvider = cellStr(getCell(row, cProvider)) || null;
      const mileageAtService = cellNum(getCell(row, cKm));
      creates.push(
        prisma.maintenance.create({
          data: {
            vehicleId,
            maintenanceType: maintenanceType as 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER',
            status: 'COMPLETED',
            totalCost,
            ...(completedDate && { completedDate }),
            ...(serviceProvider && { serviceProvider }),
            ...(description && { description }),
            ...(mileageAtService != null && { mileageAtService }),
          },
        })
          .then(() => { fleetResult.maintenancesImported++; })
          .catch((err) => { fleetResult.errors.push({ sheet: sheetName, row: rowNumber, reason: (err as Error).message }); })
      );
    });
    await Promise.all(creates);
  }

  return fleetResult;
}
