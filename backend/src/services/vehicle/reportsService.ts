import { prisma } from '../../lib/prisma';

export interface ReportsMonthlyCostPoint {
  month: string;
  fuel: number;
  maintenance: number;
  fines: number;
  total: number;
}

export interface ReportsExpenseDistribution {
  fuel: number;
  corrective: number;
  preventive: number;
  other: number;
  fines: number;
}

export interface ReportsVehicleRow {
  vehicleId: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  totalCost: number;
  fuelCost: number;
  maintenanceCost: number;
  finesCost: number;
  mainProblem: string;
  maintenanceCount: number;
  avgCostPerKm: number | null;
}

export interface ReportsVehicleProductivity {
  vehicleId: string;
  plate: string;
  brand: string;
  model: string;
  totalKm: number;
  activeDays: number;
  utilizationPct: number | null;
}

export interface ReportsSummaryData {
  period: { from: string; to: string };
  totalCost: number;
  totalCostChangePercent: number | null;
  avgCostPerKm: number | null;
  activeAlertsCount: number;
  dangerAlertsCount: number;
  maintenanceCount: number;
  monthlyCosts: ReportsMonthlyCostPoint[];
  expenseDistribution: ReportsExpenseDistribution;
  vehicleRanking: ReportsVehicleRow[];
  // New KPIs
  fleetAvailabilityPct: number | null;
  checklistCompletionPct: number | null;
  avgMaintenanceDowntimeDays: number | null;
  avgConsumptionDeviation: number | null;
  // Productivity
  totalKmTraveled: number;
  vehicleProductivity: ReportsVehicleProductivity[];
}

function toN(v: unknown): number {
  if (v === null || v === undefined) return 0;
  return Number(v);
}

function getMonthsInRange(from: Date, to: Date): Array<{ label: string; start: Date; end: Date }> {
  const months: Array<{ label: string; start: Date; end: Date }> = [];
  let y = from.getFullYear();
  let m = from.getMonth();
  const endY = to.getFullYear();
  const endM = to.getMonth();

  while (y < endY || (y === endY && m <= endM)) {
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
    const label = start.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
    months.push({ label, start, end });
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }

  return months;
}

interface FuelForCostCalc {
  odometerKm: unknown;
  amount: unknown;
  costPerKm: unknown;
  kmTraveled: unknown;
}

function calcCostPerKm(entries: FuelForCostCalc[]): number | null {
  // Priority 1: Veloe costPerKm weighted by kmTraveled
  // Filtra entradas com costPerKm em range razoável (R$ 0.10 - R$ 50/km)
  const veloeEntries = entries.filter(e => {
    if (e.costPerKm == null || e.kmTraveled == null) return false;
    const cpk = Number(e.costPerKm);
    const km = Number(e.kmTraveled);
    return cpk >= 0.10 && cpk <= 50 && km > 0 && km <= 5000; // km <= 5000 por viagem
  });
  if (veloeEntries.length >= 3) {
    const totalKm = veloeEntries.reduce((s, e) => s + Number(e.kmTraveled), 0);
    const totalCost = veloeEntries.reduce(
      (s, e) => s + Number(e.costPerKm) * Number(e.kmTraveled),
      0,
    );
    const result = totalKm > 0 ? totalCost / totalKm : null;
    // Sanidade final: resultado deve estar entre R$ 0.10 e R$ 50/km
    if (result !== null && result >= 0.10 && result <= 50) return result;
  }

  // Priority 2: Odometer delta (mais confiável quando dados Veloe são inconsistentes)
  const withOdometer = entries
    .filter(e => e.odometerKm != null && Number(e.odometerKm) > 0)
    .map(e => ({ km: Number(e.odometerKm), amount: Number(e.amount) }))
    .sort((a, b) => a.km - b.km);

  if (withOdometer.length < 2) return null;

  const first = withOdometer[0];
  const last = withOdometer[withOdometer.length - 1];
  if (!first || !last) return null;

  const totalKm = last.km - first.km;
  if (totalKm <= 0) return null;

  const relevantCost = withOdometer.slice(1).reduce((s, e) => s + e.amount, 0);
  const result = relevantCost / totalKm;
  // Sanidade: resultado entre R$ 0.10 e R$ 50/km
  return result >= 0.10 && result <= 50 ? result : null;
}

export class ReportsService {
  static async getReportsSummary(from?: Date, to?: Date): Promise<ReportsSummaryData> {
    const now = new Date();
    const effectiveTo = to ?? now;
    const effectiveFrom = from ?? new Date(now.getFullYear(), 0, 1); // YTD default

    const maintenanceDateWhere: { gte: Date; lte: Date } = {
      gte: effectiveFrom,
      lte: effectiveTo,
    };

    const fuelDateWhere: { gte: Date; lte: Date } = {
      gte: effectiveFrom,
      lte: effectiveTo,
    };

    const fineDateWhere: { gte: Date; lte: Date } = {
      gte: effectiveFrom,
      lte: effectiveTo,
    };

    const periodMs = effectiveTo.getTime() - effectiveFrom.getTime();
    const prevTo = new Date(effectiveFrom.getTime() - 1);
    const prevFrom = new Date(prevTo.getTime() - periodMs);
    const maintenanceDateWherePrev = { gte: prevFrom, lte: prevTo } as const;
    const fuelDateWherePrev = { gte: prevFrom, lte: prevTo } as const;
    const fineDateWherePrev = { gte: prevFrom, lte: prevTo } as const;

    const [maintenances, fuelEntries, fineEntries, alerts, vehicleCounts, checklistStats, prevCostResult] = await Promise.all([
      prisma.maintenance.findMany({
        where: {
          OR: [
            { completedDate: maintenanceDateWhere },
            { completedDate: null, scheduledDate: maintenanceDateWhere },
            { completedDate: null, scheduledDate: null, createdAt: maintenanceDateWhere },
          ],
        },
        select: {
          id: true,
          vehicleId: true,
          maintenanceType: true,
          totalCost: true,
          completedDate: true,
          scheduledDate: true,
          startDate: true,
          createdAt: true,
          description: true,
          vehicle: {
            select: { id: true, plate: true, brand: true, model: true, year: true },
          },
        },
      }),
      prisma.fuelEntry.findMany({
        where: { refuelDate: fuelDateWhere },
        select: {
          vehicleId: true,
          amount: true,
          refuelDate: true,
          odometerKm: true,
          costPerKm: true,
          kmTraveled: true,
          consumptionDeviation: true,
          vehicle: {
            select: { id: true, plate: true, brand: true, model: true, year: true },
          },
        },
      }),
      prisma.vehicleFine.findMany({
        where: { date: fineDateWhere },
        select: {
          vehicleId: true,
          amount: true,
          date: true,
          vehicle: {
            select: { id: true, plate: true, brand: true, model: true, year: true },
          },
        },
      }),
      prisma.vehicleAlert.findMany({
        where: { isResolved: false },
        select: { severity: true },
      }),
      // Vehicle availability counts
      Promise.all([
        prisma.vehicle.count(),
        prisma.vehicle.count({ where: { isActive: true, inMaintenance: false } }),
      ]),
      // Checklist assignment completion stats (no período: dueDate no intervalo)
      Promise.all([
        prisma.checklistAssignment.count({
          where: {
            OR: [
              { dueDate: { gte: effectiveFrom, lte: effectiveTo } },
              { dueDate: null, createdAt: { gte: effectiveFrom, lte: effectiveTo } },
            ],
          },
        }),
        prisma.checklistAssignment.count({
          where: {
            status: 'COMPLETED',
            OR: [
              { dueDate: { gte: effectiveFrom, lte: effectiveTo } },
              { dueDate: null, createdAt: { gte: effectiveFrom, lte: effectiveTo } },
            ],
          },
        }),
      ]),
      // Custo do período anterior equivalente (para totalCostChangePercent)
      (async () => {
        const [maintPrev, fuelPrev, finesPrev] = await Promise.all([
          prisma.maintenance.findMany({
            where: {
              OR: [
                { completedDate: maintenanceDateWherePrev },
                { completedDate: null, scheduledDate: maintenanceDateWherePrev },
                { completedDate: null, scheduledDate: null, createdAt: maintenanceDateWherePrev },
              ],
            },
            select: { totalCost: true },
          }),
          prisma.fuelEntry.findMany({
            where: { refuelDate: fuelDateWherePrev },
            select: { amount: true },
          }),
          prisma.vehicleFine.findMany({
            where: { date: fineDateWherePrev },
            select: { amount: true },
          }),
        ]);
        const prevM = maintPrev.reduce((s, m) => s + toN(m.totalCost), 0);
        const prevF = fuelPrev.reduce((s, f) => s + toN(f.amount), 0);
        const prevFi = finesPrev.reduce((s, f) => s + toN(f.amount), 0);
        return prevM + prevF + prevFi;
      })(),
    ]);

    // ─── KPIs ────────────────────────────────────────────────────────────────
    const totalMaintenanceCost = maintenances.reduce((s, m) => s + toN(m.totalCost), 0);
    const totalFuelCost = fuelEntries.reduce((s, f) => s + toN(f.amount), 0);
    const totalFinesCost = fineEntries.reduce((s, f) => s + toN(f.amount), 0);
    const totalCost = totalMaintenanceCost + totalFuelCost + totalFinesCost;

    const activeAlertsCount = alerts.length;
    const dangerAlertsCount = alerts.filter(a => a.severity === 'danger').length;
    const maintenanceCount = maintenances.length;

    const prevCost = prevCostResult;
    const totalCostChangePercent =
      prevCost > 0
        ? Math.round(((totalCost - prevCost) / prevCost) * 1000) / 10
        : null;

    // ─── Monthly trend ───────────────────────────────────────────────────────
    const months = getMonthsInRange(effectiveFrom, effectiveTo);
    const monthlyCosts: ReportsMonthlyCostPoint[] = months.map(({ label, start, end }) => {
      const fuel = fuelEntries
        .filter(e => {
          const d = new Date(e.refuelDate);
          return d >= start && d <= end;
        })
        .reduce((s, e) => s + toN(e.amount), 0);

      const maintenance = maintenances
        .filter(e => {
          const rawDate = e.completedDate ?? e.scheduledDate ?? e.createdAt;
          const d = new Date(rawDate);
          return d >= start && d <= end;
        })
        .reduce((s, e) => s + toN(e.totalCost), 0);

      const fines = fineEntries
        .filter(e => {
          const d = new Date(e.date);
          return d >= start && d <= end;
        })
        .reduce((s, e) => s + toN(e.amount), 0);

      return { month: label, fuel, maintenance, fines, total: fuel + maintenance + fines };
    });

    // ─── Expense distribution ────────────────────────────────────────────────
    const corrective = maintenances
      .filter(m => m.maintenanceType === 'CORRECTIVE')
      .reduce((s, m) => s + toN(m.totalCost), 0);
    const preventive = maintenances
      .filter(m => m.maintenanceType === 'PREVENTIVE')
      .reduce((s, m) => s + toN(m.totalCost), 0);
    const other = maintenances
      .filter(m => m.maintenanceType !== 'CORRECTIVE' && m.maintenanceType !== 'PREVENTIVE')
      .reduce((s, m) => s + toN(m.totalCost), 0);

    const expenseDistribution: ReportsExpenseDistribution = {
      fuel: totalFuelCost,
      corrective,
      preventive,
      other,
      fines: totalFinesCost,
    };

    // ─── Vehicle ranking ─────────────────────────────────────────────────────
    type VehicleAccum = {
      vehicleId: string;
      plate: string;
      brand: string;
      model: string;
      year: number;
      maintenanceCost: number;
      fuelCost: number;
      finesCost: number;
      maintenanceItems: Array<{ totalCost: number; type: string; description: string | null }>;
      fuelItems: FuelForCostCalc[];
      maintenanceCount: number;
    };

    const vehicleMap = new Map<string, VehicleAccum>();

    for (const m of maintenances) {
      if (!m.vehicle) continue;
      const existing = vehicleMap.get(m.vehicleId);
      if (existing) {
        existing.maintenanceCost += toN(m.totalCost);
        existing.maintenanceCount += 1;
        existing.maintenanceItems.push({
          totalCost: toN(m.totalCost),
          type: m.maintenanceType,
          description: m.description,
        });
      } else {
        vehicleMap.set(m.vehicleId, {
          vehicleId: m.vehicleId,
          plate: m.vehicle.plate,
          brand: m.vehicle.brand,
          model: m.vehicle.model,
          year: m.vehicle.year,
          maintenanceCost: toN(m.totalCost),
          fuelCost: 0,
          finesCost: 0,
          maintenanceItems: [{ totalCost: toN(m.totalCost), type: m.maintenanceType, description: m.description }],
          fuelItems: [],
          maintenanceCount: 1,
        });
      }
    }

    for (const f of fuelEntries) {
      if (!f.vehicle) continue;
      const existing = vehicleMap.get(f.vehicleId);
      const fuelItem: FuelForCostCalc = {
        odometerKm: f.odometerKm,
        amount: f.amount,
        costPerKm: f.costPerKm,
        kmTraveled: f.kmTraveled,
      };
      if (existing) {
        existing.fuelCost += toN(f.amount);
        existing.fuelItems.push(fuelItem);
      } else {
        vehicleMap.set(f.vehicleId, {
          vehicleId: f.vehicleId,
          plate: f.vehicle.plate,
          brand: f.vehicle.brand,
          model: f.vehicle.model,
          year: f.vehicle.year,
          maintenanceCost: 0,
          fuelCost: toN(f.amount),
          finesCost: 0,
          maintenanceItems: [],
          fuelItems: [fuelItem],
          maintenanceCount: 0,
        });
      }
    }

    for (const fine of fineEntries) {
      if (!fine.vehicle) continue;
      const existing = vehicleMap.get(fine.vehicleId);
      if (existing) {
        existing.finesCost += toN(fine.amount);
      } else {
        vehicleMap.set(fine.vehicleId, {
          vehicleId: fine.vehicleId,
          plate: fine.vehicle.plate,
          brand: fine.vehicle.brand,
          model: fine.vehicle.model,
          year: fine.vehicle.year,
          maintenanceCost: 0,
          fuelCost: 0,
          finesCost: toN(fine.amount),
          maintenanceItems: [],
          fuelItems: [],
          maintenanceCount: 0,
        });
      }
    }

    const typeLabels: Record<string, string> = {
      CORRECTIVE: 'Corretiva',
      PREVENTIVE: 'Preventiva',
      INSPECTION: 'Inspeção',
      OTHER: 'Outros',
    };

    const vehicleRanking: ReportsVehicleRow[] = Array.from(vehicleMap.values())
      .map(v => {
        const topMaint = v.maintenanceItems.sort((a, b) => b.totalCost - a.totalCost)[0];
        const mainProblem = topMaint ? (typeLabels[topMaint.type] ?? 'Outros') : '-';

        return {
          vehicleId: v.vehicleId,
          plate: v.plate,
          brand: v.brand,
          model: v.model,
          year: v.year,
          totalCost: v.maintenanceCost + v.fuelCost + v.finesCost,
          fuelCost: v.fuelCost,
          maintenanceCost: v.maintenanceCost,
          finesCost: v.finesCost,
          mainProblem,
          maintenanceCount: v.maintenanceCount,
          avgCostPerKm: calcCostPerKm(v.fuelItems),
        };
      })
      .sort((a, b) => b.totalCost - a.totalCost)
      .slice(0, 10);

    // ─── New KPIs ─────────────────────────────────────────────────────────────
    const [totalVehicles, availableVehicles] = vehicleCounts;
    const fleetAvailabilityPct =
      totalVehicles > 0 ? Math.round((availableVehicles / totalVehicles) * 1000) / 10 : null;

    const [totalAssignments, completedAssignments] = checklistStats;
    const checklistCompletionPct =
      totalAssignments > 0
        ? Math.round((completedAssignments / totalAssignments) * 1000) / 10
        : null;

    const maintenancesWithDowntime = maintenances.filter(
      m => m.completedDate != null,
    );
    let avgMaintenanceDowntimeDays: number | null = null;
    if (maintenancesWithDowntime.length > 0) {
      const totalDays = maintenancesWithDowntime.reduce((sum, m) => {
        const start = m.startDate ?? m.createdAt;
        const end = m.completedDate!;
        const diffMs = new Date(end).getTime() - new Date(start).getTime();
        return sum + diffMs / (1000 * 60 * 60 * 24);
      }, 0);
      avgMaintenanceDowntimeDays =
        Math.round((totalDays / maintenancesWithDowntime.length) * 10) / 10;
    }

    const veloeEntriesWithDeviation = fuelEntries.filter(
      f => f.consumptionDeviation != null,
    );
    let avgConsumptionDeviation: number | null = null;
    if (veloeEntriesWithDeviation.length > 0) {
      const sum = veloeEntriesWithDeviation.reduce(
        (s, f) => s + Number(f.consumptionDeviation),
        0,
      );
      avgConsumptionDeviation =
        Math.round((sum / veloeEntriesWithDeviation.length) * 10) / 10;
    }

    // Fleet avg cost/km — usa mesma lógica por veículo (Veloe costPerKm ponderado, fallback odômetro)
    const allFuelItems: FuelForCostCalc[] = fuelEntries.map(f => ({
      odometerKm: f.odometerKm,
      amount: f.amount,
      costPerKm: f.costPerKm,
      kmTraveled: f.kmTraveled,
    }));
    const avgCostPerKm = calcCostPerKm(allFuelItems);

    // ─── Productivity ─────────────────────────────────────────────────────────
    const totalKmTraveled = fuelEntries
      .filter(f => f.kmTraveled != null && Number(f.kmTraveled) > 0)
      .reduce((s, f) => s + Number(f.kmTraveled), 0);

    const periodDays = Math.max(
      1,
      Math.ceil((effectiveTo.getTime() - effectiveFrom.getTime()) / (1000 * 60 * 60 * 24)),
    );

    // Group km and active days by vehicle
    type ProdAccum = {
      vehicleId: string;
      plate: string;
      brand: string;
      model: string;
      totalKm: number;
      activeDaysSet: Set<string>;
    };
    const prodMap = new Map<string, ProdAccum>();

    for (const f of fuelEntries) {
      if (!f.vehicle) continue;
      const km = f.kmTraveled != null ? Number(f.kmTraveled) : 0;
      const dayKey = new Date(f.refuelDate).toISOString().slice(0, 10);
      const existing = prodMap.get(f.vehicleId);
      if (existing) {
        existing.totalKm += km;
        existing.activeDaysSet.add(dayKey);
      } else {
        prodMap.set(f.vehicleId, {
          vehicleId: f.vehicleId,
          plate: f.vehicle.plate,
          brand: f.vehicle.brand,
          model: f.vehicle.model,
          totalKm: km,
          activeDaysSet: new Set([dayKey]),
        });
      }
    }

    const vehicleProductivity: ReportsVehicleProductivity[] = Array.from(prodMap.values())
      .map(v => ({
        vehicleId: v.vehicleId,
        plate: v.plate,
        brand: v.brand,
        model: v.model,
        totalKm: Math.round(v.totalKm),
        activeDays: v.activeDaysSet.size,
        utilizationPct:
          periodDays > 0
            ? Math.round((v.activeDaysSet.size / periodDays) * 1000) / 10
            : null,
      }))
      .sort((a, b) => b.totalKm - a.totalKm)
      .slice(0, 10);

    return {
      period: {
        from: effectiveFrom.toISOString(),
        to: effectiveTo.toISOString(),
      },
      totalCost,
      totalCostChangePercent,
      avgCostPerKm,
      activeAlertsCount,
      dangerAlertsCount,
      maintenanceCount,
      monthlyCosts,
      expenseDistribution,
      vehicleRanking,
      fleetAvailabilityPct,
      checklistCompletionPct,
      avgMaintenanceDowntimeDays,
      avgConsumptionDeviation,
      totalKmTraveled: Math.round(totalKmTraveled),
      vehicleProductivity,
    };
  }
}
