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
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw;
  const n = parseFloat(normalized);
  return isNaN(n) ? null : n;
}

function cellDate(cell: ExcelJS.Cell): Date | null {
  const v = cell.value;
  if (v == null) return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (typeof v === 'number') {
    const d = new Date((v - 25569) * 86400 * 1000);
    return isNaN(d.getTime()) ? null : d;
  }
  const s = String(v).trim();
  if (!s) return null;
  // Try DD/MM/YYYY
  const ptBr = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (ptBr) {
    const [, day, month, year] = ptBr;
    return new Date(`${year}-${month!.padStart(2, '0')}-${day!.padStart(2, '0')}T00:00:00Z`);
  }
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

function buildHeaderMap(worksheet: ExcelJS.Worksheet): Record<string, number> {
  const map: Record<string, number> = {};
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell((cell, colNumber) => {
    const key = norm(cellStr(cell));
    if (key) map[key] = colNumber;
  });
  return map;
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

  const headers = buildHeaderMap(ws);
  const cPlate    = col(headers, 'placa', 'placa veiculo', 'placa do veiculo');
  const cBrand    = col(headers, 'marca', 'fabricante');
  const cModel    = col(headers, 'modelo', 'veiculo');
  const cYear     = col(headers, 'ano', 'ano fabricacao', 'ano modelo');
  const cColor    = col(headers, 'cor', 'cor veiculo');
  const cFuel     = col(headers, 'combustivel', 'tipo combustivel', 'tipo de combustivel');
  const cMileage  = col(headers, 'km', 'km atual', 'odometro', 'quilometragem', 'hodometro');
  const cChassis  = col(headers, 'chassi', 'numero chassi', 'chassi numero', 'chassis');
  const cRenavam  = col(headers, 'renavam');

  const result: ParsedVehicle[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // skip header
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
  error?: string;
}

export async function parseFuelBuffer(buffer: Buffer): Promise<ParsedFuelEntry[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const ws = workbook.worksheets[0];
  if (!ws) throw new Error('Planilha vazia ou inválida');

  const headers = buildHeaderMap(ws);
  const cPlate   = col(headers, 'placa', 'placa veiculo', 'veiculo');
  const cDate    = col(headers, 'data', 'data abastecimento', 'data do abastecimento');
  const cLiters  = col(headers, 'litros', 'quantidade', 'litros abastecidos', 'qtd');
  const cAmount  = col(headers, 'valor', 'custo', 'total', 'valor total', 'custo total', 'r$');
  const cStation = col(headers, 'posto', 'nome posto', 'estabelecimento', 'local');
  const cOdometer = col(headers, 'km', 'odometro', 'hodometro', 'quilometragem', 'km saida', 'km entrada');

  const result: ParsedFuelEntry[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const plate = cellStr(getCell(row, cPlate)).toUpperCase().replace(/[\s\-]/g, '');
    if (!plate) return;

    const parsed: ParsedFuelEntry = {
      rowIndex: rowNumber,
      plate,
      refuelDate: cellDate(getCell(row, cDate)),
      liters: cellNum(getCell(row, cLiters)),
      amount: cellNum(getCell(row, cAmount)),
      stationName: cellStr(getCell(row, cStation)) || null,
      odometerKm: cellNum(getCell(row, cOdometer)),
    };

    if (!parsed.refuelDate) parsed.error = 'Data inválida ou ausente';
    if (parsed.liters == null || parsed.liters <= 0) parsed.error = (parsed.error ? parsed.error + '; ' : '') + 'Litros inválidos';
    if (parsed.amount == null || parsed.amount <= 0) parsed.error = (parsed.error ? parsed.error + '; ' : '') + 'Valor inválido';

    result.push(parsed);
  });

  return result;
}

export async function importFuelEntries(
  buffer: Buffer,
  dryRun = false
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
        },
      });
      result.imported++;
    } catch (err) {
      result.errors.push({ row: row.rowIndex, reason: (err as Error).message || 'Erro desconhecido' });
    }
  }

  return result;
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

  const headers = buildHeaderMap(ws);
  const cPlate    = col(headers, 'placa', 'placa veiculo', 'veiculo');
  const cType     = col(headers, 'tipo', 'tipo manutencao', 'tipo de manutencao', 'categoria');
  const cDate     = col(headers, 'data', 'data manutencao', 'data do servico', 'data servico', 'data conclusao');
  const cCost     = col(headers, 'valor', 'custo', 'valor total', 'custo total', 'total');
  const cProvider = col(headers, 'fornecedor', 'prestador', 'oficina', 'empresa');
  const cDesc     = col(headers, 'descricao', 'servico', 'observacao', 'descricao servico');

  const result: ParsedMaintenance[] = [];

  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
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
