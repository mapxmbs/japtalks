import axios from 'axios';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import { VeloeTokenManager } from './veloeTokenManager';

// ─── Tipos de resposta da API Veloe ──────────────────────────────────────────

interface VeloeSupplyRecord {
  vehiclePlate:       string;
  vehicleModel?:      string;
  driverName?:        string;
  registry?:          string; // CPF (sem formatação)
  card?:              string | number; // número do cartão
  fuelType?:          string;
  amountLiters?:      number | string; // pode vir como "46,22" (formato BR)
  unitValue?:         number | string; // R$/L
  stockedValue?:      number | string; // valor total
  cardBalance?:       number | string;
  transactionDate?:   string; // dd/MM/yyyy HH:mm:ss
  authorization?:     string; // código único da transação
  transactionStatus?: string; // Aprovada | Negada
  supplyLocation?:    string; // nome do posto
  ecContractee?:      string; // CNPJ do posto
  gasStationAddress?: string;
  network?:           string;
  odometer?:          number | string;
  kmTraveled?:        number | string;
  standardAverage?:   number | string; // km/L esperado
  valueCostKmTraveled?: number | string; // custo/km
  ipa?:               number | string; // índice de preço ANP
  branchName?:        string;
  baseCode?:          string;
  merchantState?:     string;
}

interface VeloeCardRecord {
  cardNumber?:         string;
  limit?:              number;
  balance?:            number;
  accountProfileName?: string;
  licensePlate?:       string;
  driverName?:         string;
  driverDocumentNumber?: string;
  expirationDate?:     string;
  status?:             string;
  branchName?:         string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function parseVeloeDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  // dd/MM/yyyy HH:mm:ss
  const m = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (m) {
    const [, d, mo, y, h, mi, s] = m;
    return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}`);
  }
  // Tenta ISO como fallback
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

function toDecimalSafe(v: number | string | undefined | null): string | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  // Normaliza formato BR (ex: "46,22" → "46.22", "1.234,56" → "1234.56")
  const s = String(v);
  if (s.includes(',')) {
    return s.replace(/\./g, '').replace(',', '.');
  }
  return s;
}

export function normalizeVeloeBalance(value: unknown): string {
  if (typeof value === 'string') {
    return value.replace(/\./g, '').replace(',', '.');
  }

  if (typeof value === 'number') {
    return String(value);
  }

  if (value === null || value === undefined) {
    return '0';
  }

  return String(value);
}

// ─── Integração principal ─────────────────────────────────────────────────────

export class VeloeIntegration {
  /**
   * Sincroniza abastecimentos da Veloe para o período especificado.
   *
   * Usa a rota supply-history-anp que inclui odômetro, motorista, posto, etc.
   * Evita duplicatas via `veloeAuthorization` (unique no schema).
   *
   * @param options.fromDate  Data inicial (padrão: 30 dias atrás)
   * @param options.toDate    Data final   (padrão: hoje)
   * @param options.plates    Filtrar por placas (padrão: todos os veículos)
   */
  static async syncFuelEntries(options: {
    fromDate?: Date;
    toDate?: Date;
    plates?: string[];
  } = {}): Promise<{ synced: number; denied: number; skipped: number; status: 'success' | 'error' | 'unavailable'; message: string }> {
    if (!VeloeTokenManager.isConfigured()) {
      return {
        synced: 0, denied: 0, skipped: 0,
        status: 'unavailable',
        message: 'Integração Veloe não configurada. Defina VELOE_CLIENT_ID, VELOE_CLIENT_SECRET e VELOE_CONTRACT_ID no .env.',
      };
    }

    const now    = new Date();
    let from: Date;
    if (options.fromDate) {
      from = options.fromDate;
    } else {
      // Sync incremental: buscar desde a última entry Veloe (margem de 3 dias)
      const lastEntry = await prisma.fuelEntry.findFirst({
        where: { source: 'veloe' },
        orderBy: { refuelDate: 'desc' },
        select: { refuelDate: true },
      });
      if (lastEntry) {
        from = new Date(lastEntry.refuelDate.getTime() - 3 * 24 * 60 * 60 * 1000);
      } else {
        from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      }
    }
    const to     = options.toDate   ?? now;
    const contract = VeloeTokenManager.contract;

    const fmt = (d: Date) => {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    };

    logger.info(`VeloeIntegration.syncFuelEntries: ${fmt(from)} → ${fmt(to)}`);

    try {
      const headers  = await VeloeTokenManager.getHeaders('fuel-supply-data');
      const baseUrl  = VeloeTokenManager.baseUrl('fuel-supply-data');

      // API limita consultas a no máximo 7 dias por request — divide em janelas
      const MAX_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
      const PAGE_SIZE = 100;
      let allRecords: VeloeSupplyRecord[] = [];

      let windowStart = from;
      while (windowStart < to) {
        const windowEnd = new Date(Math.min(windowStart.getTime() + MAX_WINDOW_MS, to.getTime()));
        let page = 0;

        while (true) {
          const body: Record<string, unknown> = {
            startDate:  fmt(windowStart),
            endDate:    fmt(windowEnd),
            pageSize:   PAGE_SIZE,
            pageNumber: page,
          };

          if (options.plates && options.plates.length > 0) {
            body['vehiclePlates'] = options.plates;
          }

          const resp = await axios.post(
            `${baseUrl}/v1/supply-history-anp/contract/${contract}`,
            body,
            { headers, timeout: 60_000 },
          );

          const records: VeloeSupplyRecord[] = resp.data?.body ?? [];
          if (!Array.isArray(records) || records.length === 0) break;

          allRecords = allRecords.concat(records);
          if (records.length < PAGE_SIZE) break;
          page++;
        }

        windowStart = new Date(windowEnd.getTime() + 24 * 60 * 60 * 1000); // próximo dia
      }

      logger.info(`VeloeIntegration: ${allRecords.length} registros recebidos da Veloe`);

      // Buscar veículos existentes (indexed by plate)
      const vehicles = await prisma.vehicle.findMany({
        where: { isActive: true },
        select: { id: true, plate: true },
      });
      const vehicleByPlate = new Map(vehicles.map(v => [v.plate.toUpperCase(), v.id]));

      let synced  = 0;
      let denied  = 0;
      let skipped = 0;

      for (const rec of allRecords) {
        const plate     = rec.vehiclePlate?.toUpperCase();
        const vehicleId = plate ? vehicleByPlate.get(plate) : undefined;

        if (!vehicleId) {
          logger.warn(`VeloeIntegration: placa "${plate}" não encontrada no JapFleet — ignorando`);
          skipped++;
          continue;
        }

        const isApproved = rec.transactionStatus !== 'Negada';
        if (!isApproved) denied++;

        // Pular transações negadas? Não — registramos com veloeStatus para auditoria/alertas
        // Mas só criamos FuelEntry se tiver authorization (código único)
        if (!rec.authorization) {
          skipped++;
          continue;
        }

        const refuelDate = parseVeloeDate(rec.transactionDate) ?? new Date();

        // Calcular consumo efetivo (km/L) a partir de kmTraveled e liters
        const litersVal = Number(toDecimalSafe(rec.amountLiters) ?? 0);
        const kmVal     = Number(toDecimalSafe(rec.kmTraveled) ?? 0);
        const stdAvg    = Number(toDecimalSafe(rec.standardAverage) ?? 0);

        let effectiveAvg: string | null = null;
        let deviation: string | null = null;

        if (kmVal > 0 && litersVal > 0) {
          const eff = kmVal / litersVal;
          // Sanidade: consumo entre 0.5 e 30 km/L (abaixo ou acima = dado inválido/odômetro no campo errado)
          if (eff >= 0.5 && eff <= 30) {
            effectiveAvg = eff.toFixed(2);
            if (stdAvg >= 0.5 && stdAvg <= 30) {
              deviation = (((eff - stdAvg) / stdAvg) * 100).toFixed(2);
            }
          }
        }

        try {
          // Build update object conditionally (exactOptionalPropertyTypes não aceita undefined)
          const updateData: Record<string, string | null> = {
            effectiveAverage:      effectiveAvg,
            consumptionDeviation:  deviation,
          };
          const costPerKmVal = toDecimalSafe(rec.valueCostKmTraveled);
          if (costPerKmVal != null) updateData['costPerKm'] = costPerKmVal;
          const kmTraveledVal = toDecimalSafe(rec.kmTraveled);
          if (kmTraveledVal != null) updateData['kmTraveled'] = kmTraveledVal;
          const stdAvgVal = toDecimalSafe(rec.standardAverage);
          if (stdAvgVal != null) updateData['standardAverage'] = stdAvgVal;
          const odometerVal = toDecimalSafe(rec.odometer);
          if (odometerVal != null) updateData['odometerKm'] = odometerVal;
          if (rec.driverName && !rec.driverName.toLowerCase().includes('sem motorista')) {
            updateData['driverName'] = rec.driverName;
          }

          await prisma.fuelEntry.upsert({
            where:  { veloeAuthorization: rec.authorization },
            update: updateData,
            create: {
              vehicleId,
              refuelDate,
              liters:                toDecimalSafe(rec.amountLiters) ?? '0',
              amount:                toDecimalSafe(rec.stockedValue) ?? '0',
              source:                'veloe',
              veloeAuthorization:    rec.authorization,
              veloeCardId:           rec.card != null ? String(rec.card) : null,
              fuelType:              rec.fuelType          ?? null,
              gasStationName:        rec.supplyLocation    ?? null,
              gasStationAddress:     rec.gasStationAddress ?? null,
              driverDocument:        rec.registry          ?? null,
              driverName:            rec.driverName && !rec.driverName.toLowerCase().includes('sem motorista') ? rec.driverName : null,
              pricePerLiter:         toDecimalSafe(rec.unitValue)              ?? null,
              standardAverage:       toDecimalSafe(rec.standardAverage)        ?? null,
              costPerKm:             toDecimalSafe(rec.valueCostKmTraveled)    ?? null,
              effectiveAverage:      effectiveAvg,
              consumptionDeviation:  deviation,
              veloeStatus:           isApproved ? 'APROVADA' : 'NEGADA',
              odometerKm:            toDecimalSafe(rec.odometer)               ?? null,
              kmTraveled:            toDecimalSafe(rec.kmTraveled)             ?? null,
              stationName:           rec.supplyLocation                        ?? null,
            },
          });

          // Atualiza odômetro do veículo se maior que o atual
          const odometerNum = rec.odometer ? Number(toDecimalSafe(rec.odometer)) : null;
          if (odometerNum && !isNaN(odometerNum)) {
            await prisma.vehicle.updateMany({
              where: {
                id: vehicleId,
                OR: [
                  { currentMileage: null },
                  { currentMileage: { lt: odometerNum } },
                ],
              },
              data: { currentMileage: String(odometerNum) },
            });
          }

          if (isApproved) synced++;
        } catch (upsertError: any) {
          // Ignora violação de unique (duplicate) silenciosamente
          if (upsertError?.code !== 'P2002') {
            logger.error('VeloeIntegration: erro ao criar FuelEntry', { authorization: rec.authorization, error: upsertError?.message });
          }
          skipped++;
        }
      }

      logger.info(`VeloeIntegration.syncFuelEntries concluído: ${synced} criados, ${denied} negados, ${skipped} ignorados`);

      return {
        synced,
        denied,
        skipped,
        status:  'success',
        message: `Sincronização concluída: ${synced} abastecimento(s) importado(s), ${denied} negado(s).`,
      };
    } catch (error: any) {
      // Se for 401, invalida o cache de token
      if (error?.response?.status === 401) {
        VeloeTokenManager.invalidate('fuel-supply-data');
      }
      const respData = error?.response?.data;
      const msg = respData?.message ?? error?.message ?? 'Erro desconhecido';
      const detail = typeof respData === 'object' ? JSON.stringify(respData) : String(respData ?? '');
      logger.error('VeloeIntegration.syncFuelEntries: erro', { error: msg, status: error?.response?.status, detail });
      return { synced: 0, denied: 0, skipped: 0, status: 'error', message: `Erro na sincronização Veloe: ${msg} ${detail}` };
    }
  }

  /**
   * Backfill: calcula effectiveAverage e consumptionDeviation para registros Veloe
   * existentes que têm kmTraveled e liters mas nunca receberam os campos calculados.
   * Também limpa valores absurdos de backfills anteriores sem validação.
   */
  static async backfillConsumptionData(): Promise<{ updated: number }> {
    // Primeiro: limpar registros com effectiveAverage fora do range válido (0.5-30 km/L)
    const badEntries = await prisma.fuelEntry.findMany({
      where: {
        source: 'veloe',
        effectiveAverage: { not: { equals: null } as any }, // eslint-disable-line @typescript-eslint/no-explicit-any
        OR: [
          { effectiveAverage: { lt: 0.5 } },
          { effectiveAverage: { gt: 30 } },
        ],
      },
      select: { id: true },
    });
    if (badEntries.length > 0) {
      await prisma.fuelEntry.updateMany({
        where: { id: { in: badEntries.map(e => e.id) } },
        data: { effectiveAverage: null, consumptionDeviation: null },
      });
      logger.info(`VeloeIntegration.backfill: limpou ${badEntries.length} registros com valores fora do range`);
    }

    // Busca registros Veloe com dados suficientes mas sem effectiveAverage
    const entries = await prisma.fuelEntry.findMany({
      where: {
        source: 'veloe',
        effectiveAverage: { equals: null } as any, // eslint-disable-line @typescript-eslint/no-explicit-any
        liters:     { gt: 0 },
        kmTraveled: { gt: 0 },
      },
      select: {
        id: true,
        liters: true,
        kmTraveled: true,
        standardAverage: true,
      },
    });

    let updated = 0;

    for (const entry of entries) {
      const litersVal = Number(entry.liters);
      const kmVal     = Number(entry.kmTraveled);
      if (litersVal <= 0 || kmVal <= 0) continue;

      const eff = kmVal / litersVal;
      // Sanidade: consumo entre 0.5 e 30 km/L
      if (eff < 0.5 || eff > 30) continue;

      const effectiveAverage = eff.toFixed(2);

      let consumptionDeviation: string | null = null;
      const stdAvg = entry.standardAverage ? Number(entry.standardAverage) : 0;
      if (stdAvg >= 0.5 && stdAvg <= 30) {
        consumptionDeviation = (((eff - stdAvg) / stdAvg) * 100).toFixed(2);
      }

      await prisma.fuelEntry.update({
        where: { id: entry.id },
        data: {
          effectiveAverage,
          consumptionDeviation,
        },
      });
      updated++;
    }

    logger.info(`VeloeIntegration.backfillConsumptionData: ${updated} registros atualizados`);
    return { updated };
  }

  /**
   * Consulta saldo e status dos cartões vinculados ao contrato.
   * Opcionalmente filtra por uma placa específica.
   */
  static async getCardStatus(plate?: string): Promise<{
    status: 'unavailable' | 'success' | 'error';
    message: string;
    cards?: Array<{
      cardNumber:  string;
      balance:     number;
      limit:       number;
      status:      string;
      licensePlate?: string;
      driverName?:   string;
    }>;
  }> {
    if (!VeloeTokenManager.isConfigured()) {
      return {
        status:  'unavailable',
        message: 'Integração Veloe não configurada.',
      };
    }

    try {
      const headers = await VeloeTokenManager.getHeaders('account-transactions');
      const baseUrl = VeloeTokenManager.baseUrl('account-transactions');

      // Primeiro busca lista de cartões (com saldo, limite, placa)
      // Conforme documentação Veloe, pageSize e pageNumber devem ser strings
      const body: Record<string, unknown> = { pageSize: '500', pageNumber: '0' };
      const resp = await axios.post(`${baseUrl}/v1/cards`, body, { headers, timeout: 15_000 });

      let cards: VeloeCardRecord[] = resp.data?.body ?? [];

      if (plate) {
        cards = cards.filter(c => c.licensePlate?.toUpperCase() === plate.toUpperCase());
      }

      if (cards.length === 0) {
        return { status: 'success', message: 'Nenhum cartão encontrado.', cards: [] };
      }

      // Busca saldo em tempo real para os cartões encontrados
      const cardNumbers = cards.map(c => String(c.cardNumber)).filter(Boolean);
      let balances: Record<string, number> = {};

      if (cardNumbers.length > 0) {
        try {
          // Conforme documentação Veloe, cards é obrigatório e paginação é string
          const balResp = await axios.post(
            `${baseUrl}/v1/account-balance`,
            { cards: cardNumbers, pageSize: '500', pageNumber: '0' },
            { headers, timeout: 15_000 },
          );
          const balData: Array<{ cardNumber: string; cardBalance: string | number | null; error?: string | null }> = balResp.data?.body ?? [];
          for (const b of balData) {
            if (b.cardNumber && !b.error) {
              // cardBalance pode vir como string BR ("131,96") ou número
              const normalized = normalizeVeloeBalance(b.cardBalance);
              balances[String(b.cardNumber)] = parseFloat(normalized) || 0;
            }
          }
        } catch (balErr: any) {
          logger.warn('VeloeIntegration.getCardStatus: falha ao buscar saldo online, usando dados da listagem', { error: balErr?.message });
        }
      }

      // Atualiza saldo/status no banco para os veículos vinculados
      for (const card of cards) {
        if (!card.cardNumber || !card.licensePlate) continue;
        const cardNum = String(card.cardNumber);
        // A API pode retornar saldo como string BR em alguns cenários.
        const rawBalance: unknown = balances[cardNum] ?? card.balance ?? 0;
        const balanceStr = normalizeVeloeBalance(rawBalance);
        await prisma.vehicle.updateMany({
          where: { plate: { equals: card.licensePlate, mode: 'insensitive' } },
          data: {
            veloeCardNumber:  cardNum,
            veloeCardBalance: balanceStr,
            veloeCardStatus:  card.status ?? null,
            veloeLinkedAt:    new Date(),
          },
        });
      }

      return {
        status:  'success',
        message: `${cards.length} cartão(ões) encontrado(s).`,
        cards: cards.map(c => {
          const num = String(c.cardNumber ?? '');
          const card: { cardNumber: string; balance: number; limit: number; status: string; licensePlate?: string; driverName?: string } = {
            cardNumber: num,
            balance:    balances[num] ?? c.balance ?? 0,
            limit:      c.limit    ?? 0,
            status:     c.status   ?? 'DESCONHECIDO',
          };
          if (c.licensePlate) card.licensePlate = c.licensePlate;
          if (c.driverName)   card.driverName   = c.driverName;
          return card;
        }),
      };
    } catch (error: any) {
      if (error?.response?.status === 401) {
        VeloeTokenManager.invalidate('account-transactions');
      }
      const msg = error?.response?.data?.message ?? error?.message ?? 'Erro desconhecido';
      logger.error('VeloeIntegration.getCardStatus: erro', { error: msg });
      return { status: 'error', message: `Erro ao consultar cartões Veloe: ${msg}` };
    }
  }

  /**
   * Bloqueia ou desbloqueia um cartão imediatamente.
   */
  static async lockUnlockCard(params: {
    cardNumber: string;
    branch:     string; // CNPJ da filial
    base:       string; // código da base
    operation:  'B' | 'D'; // B=bloqueio, D=desbloqueio
  }): Promise<{ success: boolean; message: string }> {
    if (!VeloeTokenManager.isConfigured()) {
      return { success: false, message: 'Integração Veloe não configurada.' };
    }

    try {
      const headers = await VeloeTokenManager.getHeaders('partner-card');
      const baseUrl = VeloeTokenManager.baseUrl('partner-card');

      await axios.post(
        `${baseUrl}/v1/lock-unlock`,
        {
          base:          params.base,
          branch:        params.branch,
          cardNumber:    params.cardNumber,
          operationType: params.operation,
        },
        { headers, timeout: 15_000 },
      );

      const action = params.operation === 'B' ? 'bloqueado' : 'desbloqueado';
      logger.info(`VeloeIntegration.lockUnlockCard: cartão ${params.cardNumber} ${action}`);

      return { success: true, message: `Cartão ${action} com sucesso.` };
    } catch (error: any) {
      if (error?.response?.status === 401) {
        VeloeTokenManager.invalidate('partner-card');
      }
      const msg = error?.response?.data?.message ?? error?.message ?? 'Erro desconhecido';
      logger.error('VeloeIntegration.lockUnlockCard: erro', { error: msg });
      return { success: false, message: `Erro ao operar cartão: ${msg}` };
    }
  }

  /**
   * Lista veículos cadastrados na Veloe e faz match por placa com os veículos do JapFleet,
   * vinculando automaticamente o número do cartão.
   * Retorna estatísticas do import.
   */
  static async importVehiclesFromVeloe(): Promise<{
    status: 'unavailable' | 'success' | 'error';
    linked: number;
    created: number;
    message: string;
  }> {
    if (!VeloeTokenManager.isConfigured()) {
      return { status: 'unavailable', linked: 0, created: 0, message: 'Integração Veloe não configurada.' };
    }

    try {
      const headers = await VeloeTokenManager.getHeaders('vehicle');
      const baseUrl = VeloeTokenManager.baseUrl('vehicle');

      const PAGE_SIZE = 200;
      let page        = 0;
      // Captura todos os campos que a API retornar (pode incluir vehicleModel, etc.)
      let allVehicles: Array<Record<string, unknown>> = [];

      while (true) {
        const resp = await axios.get(`${baseUrl}/vehicles`, {
          headers,
          params: { pageSize: PAGE_SIZE, pageNumber: page },
          timeout: 15_000,
        });

        const records = resp.data?.body ?? [];
        if (!Array.isArray(records) || records.length === 0) break;
        allVehicles = allVehicles.concat(records);
        if (records.length < PAGE_SIZE) break;
        page++;
      }

      logger.info(`VeloeIntegration.importVehiclesFromVeloe: ${allVehicles.length} veículos na Veloe`);

      let linked  = 0;
      let created = 0;

      for (const vv of allVehicles) {
        const plate = typeof vv['plate'] === 'string' ? vv['plate'].toUpperCase().replace(/[^A-Z0-9]/g, '') : null;
        if (!plate) continue;

        const status = typeof vv['status'] === 'string' ? vv['status'] : null;
        const vehicleModel = typeof vv['vehicleModel'] === 'string' ? vv['vehicleModel'] : null;

        // Tenta vincular a veículo existente
        const updated = await prisma.vehicle.updateMany({
          where: { plate: { equals: plate, mode: 'insensitive' } },
          data:  { veloeCardStatus: status, veloeLinkedAt: new Date() },
        });

        if (updated.count > 0) {
          linked++;
          continue;
        }

        // Veículo não existe no JapFleet — auto-cadastrar
        try {
          await prisma.vehicle.create({
            data: {
              plate,
              brand: 'A definir',
              model: vehicleModel ?? 'A definir',
              year:  0,
              veloeCardStatus: status,
              veloeLinkedAt: new Date(),
              notes: 'Cadastrado automaticamente via integração Veloe',
              isActive: true,
              inMaintenance: false,
            },
          });
          created++;
          logger.info(`VeloeIntegration: veículo ${plate} cadastrado automaticamente`);
        } catch (createErr: any) {
          // P2002 = unique constraint (placa já existe, race condition)
          if (createErr?.code === 'P2002') {
            logger.warn(`VeloeIntegration: placa ${plate} já existe (race condition), vinculando`);
            await prisma.vehicle.updateMany({
              where: { plate: { equals: plate, mode: 'insensitive' } },
              data:  { veloeCardStatus: status, veloeLinkedAt: new Date() },
            });
            linked++;
          } else {
            logger.error(`VeloeIntegration: erro ao cadastrar veículo ${plate}`, { error: createErr?.message });
          }
        }
      }

      const parts: string[] = [];
      if (linked > 0) parts.push(`${linked} vinculado(s)`);
      if (created > 0) parts.push(`${created} cadastrado(s) automaticamente`);

      return {
        status:  'success',
        linked,
        created,
        message: `Importação concluída: ${parts.join(', ') || 'nenhuma alteração'}.`,
      };
    } catch (error: any) {
      if (error?.response?.status === 401) VeloeTokenManager.invalidate('vehicle');
      const msg = error?.response?.data?.message ?? error?.message ?? 'Erro desconhecido';
      logger.error('VeloeIntegration.importVehiclesFromVeloe: erro', { error: msg });
      return { status: 'error', linked: 0, created: 0, message: `Erro ao importar da Veloe: ${msg}` };
    }
  }
}
