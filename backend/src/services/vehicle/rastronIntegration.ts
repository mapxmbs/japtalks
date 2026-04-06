import axios from 'axios';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { RastronAuthManager } from './rastronAuthManager';

// ─── Tipos da API Rastron/eTrac ──────────────────────────────────────────────

interface RastronPositionRecord {
  placa: string;
  descricao: string;
  frota: string;
  equipamento_serial: string;
  data_transmissao: string;
  data_gravacao: string;
  latitude: string;              // ⚠️ String! Parsear com parseFloat()
  longitude: string;             // ⚠️ String!
  logradouro: number;
  velocidade: number | string;   // km/h — API pode retornar "21 km/h" ou 21
  ignicao: number;               // 1=ligado, 0=desligado
  odometro?: number | string;    // km — API pode retornar "182809,40 km" ou 182809.4
  odometro_can?: number | string;
  horimetro?: number | string;   // horas
  bateria?: number | string;     // volts
}

interface RastronTripRecord {
  cliente?: string;
  cliente_fantasia?: string;
  placa: string;
  descricao: string;
  frota: string;
  data_inicio_conducao: string;
  data_fim_conducao: string;
  latitude_inicio_conducao: string;
  longitude_inicio_conducao: string;
  latitude_fim_conducao: string;
  longitude_fim_conducao: string;
  localizacao_inicio_conducao: string;
  localizacao_fim_conducao: string;
  odometro_inicio_conducao: string;
  odometro_fim_conducao: string;
  duracao_conducao: string;         // HH:MM:SS
  distancia_conducao: string;       // km
  condutor_nome?: string;
  condutor_identificacao?: string;
}

interface RastronApiResponse<T> {
  retorno?: T[];
  code_header?: number;
  erro?: string;
}

interface RastronHistoryResponse {
  terminal?: { placa: string; descricao: string; frota: string };
  posicoes?: RastronPositionRecord[];
  code_header?: number;
  erro?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Extrai valor numérico de strings como "21 km/h", "182809,40 km", "13.71" */
function parseNumericValue(raw: number | string | null | undefined): string | null {
  if (raw == null) return null;
  if (typeof raw === 'number') return isNaN(raw) ? null : String(raw);
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  // Remove unidades (km/h, km, h, v, etc.) e espaços, troca vírgula por ponto
  const cleaned = trimmed.replace(/[^0-9,.\-]/g, '').replace(',', '.');
  if (cleaned === '' || cleaned === '.' || cleaned === '-') return null;
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : String(num);
}

/** Parseia datas no formato DD/MM/YYYY HH:MM:SS ou DD-MM-YYYY */
function parseRastronDate(raw: string | undefined | null): Date | null {
  if (!raw || raw.trim() === '') return null;

  // DD/MM/YYYY HH:MM:SS
  const m1 = raw.match(/^(\d{2})[/\-](\d{2})[/\-](\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (m1) {
    const [, d, mo, y, h, mi, s] = m1;
    return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}`);
  }

  // DD/MM/YYYY ou DD-MM-YYYY (sem hora)
  const m2 = raw.match(/^(\d{2})[/\-](\d{2})[/\-](\d{4})$/);
  if (m2) {
    const [, d, mo, y] = m2;
    return new Date(`${y}-${mo}-${d}T00:00:00`);
  }

  // Fallback ISO
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

/** Converte HH:MM:SS para segundos */
function parseDuration(hhmmss: string | undefined | null): number | null {
  if (!hhmmss) return null;
  const m = hhmmss.match(/^(\d+):(\d{2}):(\d{2})$/);
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** Normaliza placa: remove hífen, maiúscula */
function normalizePlate(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Formata placa para envio à API Rastron (insere hífen: ABC1234 → ABC-1234) */
function formatPlateForApi(plate: string): string {
  const clean = normalizePlate(plate);
  if (clean.length === 7) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return clean;
}

/** Formata Date para DD/MM/YYYY */
function formatDateSlash(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Formata Date para DD-MM-YYYY (usado no resumoviagens) */
function formatDateDash(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/** Formata Date para DD/MM/YYYY HH:MM:SS */
function formatDateTimeSlash(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}:${ss}`;
}

// ─── Integração principal ─────────────────────────────────────────────────────

export class RastronIntegration {
  /**
   * Sincroniza as últimas posições de toda a frota.
   * Chama POST ultimas-posicoes, faz match por placa, salva no VehicleLocation
   * com dados de telemetria. Dedup via unique constraint (skipDuplicates).
   */
  static async syncLatestPositions(): Promise<{
    synced: number;
    skipped: number;
    status: 'success' | 'error' | 'unavailable';
    message: string;
  }> {
    if (!RastronAuthManager.isConfigured()) {
      return {
        synced: 0, skipped: 0,
        status: 'unavailable',
        message: 'Integração Rastron não configurada. Defina RASTRON_EMAIL e RASTRON_API_KEY no .env.',
      };
    }

    try {
      const headers = RastronAuthManager.getHeaders();
      const resp = await axios.post<RastronApiResponse<RastronPositionRecord>>(
        `${RastronAuthManager.baseUrl}/ultimas-posicoes`,
        {},
        { headers, timeout: 30_000 },
      );

      if (resp.data.erro) {
        logger.error('RastronIntegration.syncLatestPositions: erro da API', { erro: resp.data.erro });
        return { synced: 0, skipped: 0, status: 'error', message: `Erro da API Rastron: ${resp.data.erro}` };
      }

      const records = resp.data.retorno ?? [];
      if (!Array.isArray(records) || records.length === 0) {
        return { synced: 0, skipped: 0, status: 'success', message: 'Nenhuma posição retornada pela API.' };
      }

      logger.info(`RastronIntegration: ${records.length} posições recebidas da API`);

      // Buscar veículos por placa (normalizada)
      const vehicles = await prisma.vehicle.findMany({
        where: { isActive: true },
        select: { id: true, plate: true, currentMileage: true },
      });
      const vehicleByPlate = new Map(
        vehicles.map(v => [normalizePlate(v.plate), { id: v.id, currentMileage: v.currentMileage }])
      );

      let unmatched = 0;
      const bulkData: Record<string, unknown>[] = [];
      const odometerUpdates: { vehicleId: string; mileage: number; current: number }[] = [];

      for (const rec of records) {
        const plate = normalizePlate(rec.placa ?? '');
        const vehicle = plate ? vehicleByPlate.get(plate) : undefined;

        if (!vehicle) {
          unmatched++;
          continue;
        }

        const lat = parseFloat(rec.latitude);
        const lng = parseFloat(rec.longitude);
        if (isNaN(lat) || isNaN(lng)) {
          logger.warn('RastronIntegration: coordenadas inválidas', { placa: rec.placa, lat: rec.latitude, lng: rec.longitude });
          continue;
        }

        const recordedAt = parseRastronDate(rec.data_transmissao) ?? new Date();
        const speedVal = parseNumericValue(rec.velocidade);
        const odometerStr = parseNumericValue(rec.odometro);
        const horimeterStr = parseNumericValue(rec.horimetro);
        const batteryStr = parseNumericValue(rec.bateria);

        const row: Record<string, unknown> = {
          vehicleId: vehicle.id,
          lat,
          lng,
          recordedAt,
          source: 'rastron',
          speed: speedVal,
          ignition: rec.ignicao === 1,
        };
        if (odometerStr != null) row['odometer'] = odometerStr;
        if (horimeterStr != null) row['horimeter'] = horimeterStr;
        if (batteryStr != null) row['battery'] = batteryStr;
        bulkData.push(row);

        // Prepara atualização de odômetro
        const odoRaw = parseNumericValue(rec.odometro) ?? parseNumericValue(rec.odometro_can);
        const odoNum = odoRaw != null ? Number(odoRaw) : null;
        if (odoNum != null && odoNum > 0) {
          const currentMileage = vehicle.currentMileage ? Number(vehicle.currentMileage) : 0;
          if (odoNum > currentMileage) {
            odometerUpdates.push({ vehicleId: vehicle.id, mileage: odoNum, current: currentMileage });
          }
        }
      }

      // Bulk insert com skipDuplicates — sem erros de unique constraint
      const result = await prisma.vehicleLocation.createMany({
        data: bulkData as any,
        skipDuplicates: true,
      });
      const synced = result.count;

      // Atualiza odômetros
      for (const upd of odometerUpdates) {
        await prisma.vehicle.update({
          where: { id: upd.vehicleId },
          data: { currentMileage: String(upd.mileage) },
        });
      }

      const skipped = bulkData.length - synced + unmatched;
      logger.info(`RastronIntegration.syncLatestPositions: ${synced} salvas, ${bulkData.length - synced} duplicadas, ${unmatched} sem veículo`);
      return {
        synced,
        skipped,
        status: 'success',
        message: `Sincronização concluída: ${synced} salva(s), ${bulkData.length - synced} duplicada(s), ${unmatched} sem veículo.`,
      };
    } catch (error: any) {
      const msg = error?.response?.data?.erro ?? error?.message ?? 'Erro desconhecido';
      const status = error?.response?.status;
      logger.error('RastronIntegration.syncLatestPositions: erro', { error: msg, status });
      return { synced: 0, skipped: 0, status: 'error', message: `Erro na sincronização Rastron: ${msg}` };
    }
  }

  /**
   * Consulta a posição atual de um veículo específico (sob demanda).
   * Não salva no banco — retorna os dados para uso imediato.
   */
  static async getVehiclePosition(plate: string): Promise<{
    status: 'success' | 'error' | 'unavailable';
    message: string;
    position?: {
      lat: number;
      lng: number;
      speed: number;
      ignition: boolean;
      odometer?: number;
      horimeter?: number;
      battery?: number;
      recordedAt: Date;
      plate: string;
      description: string;
    };
  }> {
    if (!RastronAuthManager.isConfigured()) {
      return { status: 'unavailable', message: 'Integração Rastron não configurada.' };
    }

    try {
      const headers = RastronAuthManager.getHeaders();
      const resp = await axios.post<RastronApiResponse<RastronPositionRecord>>(
        `${RastronAuthManager.baseUrl}/ultimaposicao`,
        { placa: formatPlateForApi(plate) },
        { headers, timeout: 15_000 },
      );

      if (resp.data.erro) {
        return { status: 'error', message: `Erro da API Rastron: ${resp.data.erro}` };
      }

      const records = resp.data.retorno ?? [];
      const rec = records[0];
      if (!rec) {
        return { status: 'success', message: `Nenhuma posição encontrada para placa ${plate}.` };
      }

      const lat = parseFloat(rec.latitude);
      const lng = parseFloat(rec.longitude);
      if (isNaN(lat) || isNaN(lng)) {
        return { status: 'error', message: 'Coordenadas inválidas retornadas pela API.' };
      }

      const speedParsed = parseNumericValue(rec.velocidade);
      const position: {
        lat: number;
        lng: number;
        speed: number;
        ignition: boolean;
        recordedAt: Date;
        plate: string;
        description: string;
        odometer?: number;
        horimeter?: number;
        battery?: number;
      } = {
        lat,
        lng,
        speed: speedParsed != null ? Number(speedParsed) : 0,
        ignition: rec.ignicao === 1,
        recordedAt: parseRastronDate(rec.data_transmissao) ?? new Date(),
        plate: rec.placa,
        description: rec.descricao,
      };
      const odoVal = parseNumericValue(rec.odometro);
      const horiVal = parseNumericValue(rec.horimetro);
      const batVal = parseNumericValue(rec.bateria);
      if (odoVal != null) position.odometer = Number(odoVal);
      if (horiVal != null) position.horimeter = Number(horiVal);
      if (batVal != null) position.battery = Number(batVal);

      return { status: 'success', message: 'Posição obtida com sucesso.', position };
    } catch (error: any) {
      const msg = error?.response?.data?.erro ?? error?.message ?? 'Erro desconhecido';
      logger.error('RastronIntegration.getVehiclePosition: erro', { plate, error: msg });
      return { status: 'error', message: `Erro ao consultar posição: ${msg}` };
    }
  }

  /**
   * Sincroniza histórico de posições de um veículo para um dia ou intervalo.
   * Salva no VehicleLocation com skipDuplicates.
   */
  static async syncPositionHistory(options: {
    plate: string;
    date?: Date;
    dateStart?: Date;
    dateEnd?: Date;
  }): Promise<{
    synced: number;
    status: 'success' | 'error' | 'unavailable';
    message: string;
  }> {
    if (!RastronAuthManager.isConfigured()) {
      return { synced: 0, status: 'unavailable', message: 'Integração Rastron não configurada.' };
    }

    // Buscar veículo por placa
    const normalizedPlate = normalizePlate(options.plate);
    const vehicle = await prisma.vehicle.findFirst({
      where: { plate: { equals: normalizedPlate, mode: 'insensitive' } },
      select: { id: true },
    });

    if (!vehicle) {
      return { synced: 0, status: 'error', message: `Veículo com placa ${options.plate} não encontrado.` };
    }

    try {
      const headers = RastronAuthManager.getHeaders();
      const body: Record<string, string> = { placa: formatPlateForApi(options.plate) };

      if (options.dateStart && options.dateEnd) {
        body['data_inicio'] = formatDateTimeSlash(options.dateStart);
        body['data_fim'] = formatDateTimeSlash(options.dateEnd);
      } else if (options.date) {
        body['data'] = formatDateSlash(options.date);
      } else {
        body['data'] = formatDateSlash(new Date());
      }

      const resp = await axios.post<RastronHistoryResponse>(
        `${RastronAuthManager.baseUrl}/ultimasposicoesterminal`,
        body,
        { headers, timeout: 60_000 },
      );

      if (resp.data.erro) {
        return { synced: 0, status: 'error', message: `Erro da API Rastron: ${resp.data.erro}` };
      }

      const positions = resp.data.posicoes ?? [];
      if (positions.length === 0) {
        return { synced: 0, status: 'success', message: 'Nenhuma posição encontrada no período.' };
      }

      logger.info(`RastronIntegration.syncPositionHistory: ${positions.length} posições para placa ${options.plate}`);

      // Preparar dados para bulk insert
      const data = positions
        .map((rec) => {
          const lat = parseFloat(rec.latitude);
          const lng = parseFloat(rec.longitude);
          if (isNaN(lat) || isNaN(lng)) return null;

          const row: Record<string, unknown> = {
            vehicleId: vehicle.id,
            lat,
            lng,
            recordedAt: parseRastronDate(rec.data_transmissao) ?? new Date(),
            source: 'rastron',
            speed: parseNumericValue(rec.velocidade),
            ignition: rec.ignicao === 1,
          };
          const odoStr = parseNumericValue(rec.odometro);
          const horiStr = parseNumericValue(rec.horimetro);
          const batStr = parseNumericValue(rec.bateria);
          if (odoStr != null) row['odometer'] = odoStr;
          if (horiStr != null) row['horimeter'] = horiStr;
          if (batStr != null) row['battery'] = batStr;
          return row;
        })
        .filter(Boolean);

      const result = await prisma.vehicleLocation.createMany({
        data: data as any,
        skipDuplicates: true,
      });

      logger.info(`RastronIntegration.syncPositionHistory: ${result.count} posições salvas`);
      return {
        synced: result.count,
        status: 'success',
        message: `${result.count} posição(ões) importada(s) de ${positions.length} recebidas.`,
      };
    } catch (error: any) {
      const msg = error?.response?.data?.erro ?? error?.message ?? 'Erro desconhecido';
      logger.error('RastronIntegration.syncPositionHistory: erro', { plate: options.plate, error: msg });
      return { synced: 0, status: 'error', message: `Erro ao importar histórico: ${msg}` };
    }
  }

  /**
   * Sincroniza resumo de viagens de todos os veículos ativos para uma data.
   * Chama POST resumoviagens para cada veículo.
   * ⚠️ Data formatada com traço (DD-MM-YYYY), não barra!
   */
  static async syncTripSummaries(date?: Date): Promise<{
    synced: number;
    skipped: number;
    status: 'success' | 'error' | 'unavailable';
    message: string;
  }> {
    if (!RastronAuthManager.isConfigured()) {
      return {
        synced: 0, skipped: 0,
        status: 'unavailable',
        message: 'Integração Rastron não configurada.',
      };
    }

    const targetDate = date ?? new Date();
    const formattedDate = formatDateDash(targetDate);

    const vehicles = await prisma.vehicle.findMany({
      where: { isActive: true },
      select: { id: true, plate: true },
    });

    const headers = RastronAuthManager.getHeaders();
    let synced = 0;
    let skipped = 0;

    for (const vehicle of vehicles) {
      if (!vehicle.plate) {
        skipped++;
        continue;
      }

      const apiPlate = formatPlateForApi(vehicle.plate);
      try {
        const resp = await axios.post<RastronApiResponse<RastronTripRecord>>(
          `${RastronAuthManager.baseUrl}/resumoviagens`,
          { placa: apiPlate, data: formattedDate },
          { headers, timeout: 30_000 },
        );

        if (resp.data.erro) {
          logger.warn('RastronIntegration.syncTripSummaries: erro para placa', {
            placa: vehicle.plate,
            apiPlate,
            erro: resp.data.erro,
          });
          skipped++;
          continue;
        }

        const trips = resp.data.retorno ?? [];
        if (trips.length === 0) {
          skipped++;
          continue;
        }

        for (const trip of trips) {
          const startedAt = parseRastronDate(trip.data_inicio_conducao);
          const endedAt = parseRastronDate(trip.data_fim_conducao);
          if (!startedAt || !endedAt) {
            skipped++;
            continue;
          }

          const startLat = parseFloat(trip.latitude_inicio_conducao);
          const startLng = parseFloat(trip.longitude_inicio_conducao);
          const endLat = parseFloat(trip.latitude_fim_conducao);
          const endLng = parseFloat(trip.longitude_fim_conducao);

          if (isNaN(startLat) || isNaN(startLng) || isNaN(endLat) || isNaN(endLng)) {
            skipped++;
            continue;
          }

          const distKm = parseFloat(trip.distancia_conducao);
          const durationSec = parseDuration(trip.duracao_conducao);
          const odoStart = parseFloat(trip.odometro_inicio_conducao);
          const odoEnd = parseFloat(trip.odometro_fim_conducao);

          const createData: Record<string, unknown> = {
            vehicleId: vehicle.id,
            startedAt,
            endedAt,
            startLat,
            startLng,
            endLat,
            endLng,
            source: 'rastron',
          };

          if (trip.localizacao_inicio_conducao) createData['startAddress'] = trip.localizacao_inicio_conducao;
          if (trip.localizacao_fim_conducao) createData['endAddress'] = trip.localizacao_fim_conducao;
          if (!isNaN(distKm)) createData['distanceKm'] = distKm;
          if (durationSec != null) createData['durationSeconds'] = durationSec;
          if (!isNaN(odoStart)) createData['odometerStart'] = odoStart;
          if (!isNaN(odoEnd)) createData['odometerEnd'] = odoEnd;
          if (trip.condutor_nome) createData['driverName'] = trip.condutor_nome;
          if (trip.condutor_identificacao) createData['driverDocument'] = trip.condutor_identificacao;

          try {
            await prisma.vehicleTrip.create({ data: createData as any });
            synced++;
          } catch (err: any) {
            // P2002 = viagem duplicada (mesmo veículo, mesmo startedAt, mesmo source)
            if (err?.code === 'P2002') {
              skipped++;
            } else {
              logger.error('RastronIntegration: erro ao salvar viagem', {
                placa: vehicle.plate,
                error: err?.message,
              });
              skipped++;
            }
          }
        }
      } catch (error: any) {
        logger.warn('RastronIntegration.syncTripSummaries: erro para placa', {
          placa: vehicle.plate,
          apiPlate,
          error: error?.message,
        });
        skipped++;
      }
    }

    logger.info(`RastronIntegration.syncTripSummaries: ${synced} viagens salvas, ${skipped} ignoradas`);
    return {
      synced,
      skipped,
      status: 'success',
      message: `Viagens sincronizadas: ${synced} salva(s), ${skipped} ignorada(s).`,
    };
  }
}
