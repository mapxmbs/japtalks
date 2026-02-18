import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import type {
  Vehicle,
  VehicleFormData,
  Maintenance,
  MaintenanceFormData,
  FuelEntry,
  FuelEntryFormData,
  PreventivePlan,
  PreventivePlanFormData,
  DashboardStats,
  FuelStats,
  Alert,
  MonthlyTrend,
} from '../types/vehicle';

const authHeader = () => {
  const token = getToken();
  return { Authorization: token ? `Bearer ${token}` : '', 'Content-Type': 'application/json' };
};

const toNum = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));

function mapApiVehicle(raw: any): Vehicle {
  return {
    id: raw.id,
    plate: raw.plate,
    brand: raw.brand,
    model: raw.model,
    year: raw.year,
    color: raw.color ?? undefined,
    chassisNumber: raw.chassisNumber ?? undefined,
    renavam: raw.renavam ?? undefined,
    fuelType: raw.fuelType ?? undefined,
    currentMileage: toNum(raw.currentMileage),
    departmentId: raw.departmentId ?? undefined,
    department: raw.department ?? undefined,
    notes: raw.notes ?? undefined,
    status: raw.isActive === false ? 'inactive' : 'active',
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapApiMaintenance(raw: any, vehicle?: Vehicle): Maintenance {
  const date = raw.completedDate || raw.scheduledDate || raw.startDate || raw.createdAt;
  const typeMap: Record<string, Maintenance['type']> = {
    PREVENTIVE: 'preventive',
    CORRECTIVE: 'corrective',
    INSPECTION: 'inspection',
    OTHER: 'other',
  };
  const parts = (raw.items || []).map((item: any) => ({
    id: item.id,
    maintenanceId: raw.id,
    name: item.name,
    partNumber: item.partNumber ?? undefined,
    quantity: toNum(item.quantity),
    unitPrice: toNum(item.unitPrice),
    totalPrice: toNum(item.totalPrice),
    warrantyMonths: item.warrantyDays ?? undefined,
  }));
  return {
    id: raw.id,
    vehicleId: raw.vehicleId,
    vehicle: vehicle || (raw.vehicle ? mapApiVehicle(raw.vehicle) : undefined),
    date: date ? new Date(date).toISOString() : '',
    mileage: toNum(raw.mileageAtService),
    type: typeMap[raw.maintenanceType] ?? 'other',
    description: raw.description ?? '',
    serviceProvider: raw.serviceProvider ?? '',
    totalCost: toNum(raw.totalCost),
    parts: parts.length ? parts : undefined,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapApiFuelEntry(raw: any): FuelEntry {
  return {
    id: raw.id,
    vehicleId: raw.vehicleId,
    refuelDate: raw.refuelDate,
    liters: toNum(raw.liters),
    amount: toNum(raw.amount),
    stationName: raw.stationName ?? undefined,
    veloeCardId: raw.veloeCardId ?? undefined,
    odometerKm: raw.odometerKm != null ? toNum(raw.odometerKm) : undefined,
    vehicle: raw.vehicle
      ? { id: raw.vehicle.id, plate: raw.vehicle.plate, brand: raw.vehicle.brand, model: raw.vehicle.model }
      : undefined,
    createdAt: raw.createdAt,
  };
}

function mapApiPreventivePlan(raw: any): PreventivePlan {
  return {
    id: raw.id,
    vehicleId: raw.vehicleId,
    description: raw.description,
    intervalKm: raw.intervalKm != null ? toNum(raw.intervalKm) : undefined,
    intervalMonths: raw.intervalMonths != null ? toNum(raw.intervalMonths) : undefined,
    lastKm: raw.lastKm != null ? toNum(raw.lastKm) : undefined,
    lastDate: raw.lastDate ?? undefined,
    nextDueKm: raw.nextDueKm != null ? toNum(raw.nextDueKm) : undefined,
    nextDueDate: raw.nextDueDate ?? undefined,
    isActive: raw.isActive !== false,
    vehicle: raw.vehicle
      ? {
          id: raw.vehicle.id,
          plate: raw.vehicle.plate,
          brand: raw.vehicle.brand,
          model: raw.vehicle.model,
          currentMileage: raw.vehicle.currentMileage != null ? toNum(raw.vehicle.currentMileage) : undefined,
        }
      : undefined,
    createdAt: raw.createdAt,
  };
}

export const vehicleApi = {
  // ─── Vehicles ───────────────────────────────────────────────

  async listVehicles(params?: { search?: string; page?: number; limit?: number }): Promise<Vehicle[]> {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    q.set('isActive', 'true');
    const res = await fetch(apiUrl.vehicles.list(q.toString()), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar veículos');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map(mapApiVehicle);
  },

  async getVehicle(id: string): Promise<Vehicle> {
    const res = await fetch(apiUrl.vehicles.get(id), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao buscar veículo');
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Veículo não encontrado');
    return mapApiVehicle(json.data);
  },

  async createVehicle(data: VehicleFormData): Promise<Vehicle> {
    const body: Record<string, unknown> = {
      plate: data.plate,
      brand: data.brand,
      model: data.model,
      year: data.year,
    };
    if (data.color !== undefined) body.color = data.color;
    if (data.chassisNumber !== undefined) body.chassisNumber = data.chassisNumber;
    if (data.renavam !== undefined) body.renavam = data.renavam;
    if (data.fuelType !== undefined) body.fuelType = data.fuelType;
    if (data.currentMileage !== undefined) body.currentMileage = data.currentMileage;
    if (data.departmentId !== undefined) body.departmentId = data.departmentId;
    if (data.notes !== undefined) body.notes = data.notes;

    const res = await fetch(apiUrl.vehicles.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar veículo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiVehicle(json.data);
  },

  async updateVehicle(id: string, data: Partial<VehicleFormData>): Promise<Vehicle> {
    const body: Record<string, unknown> = {};
    if (data.plate !== undefined) body.plate = data.plate;
    if (data.brand !== undefined) body.brand = data.brand;
    if (data.model !== undefined) body.model = data.model;
    if (data.year !== undefined) body.year = data.year;
    if (data.color !== undefined) body.color = data.color;
    if (data.chassisNumber !== undefined) body.chassisNumber = data.chassisNumber;
    if (data.renavam !== undefined) body.renavam = data.renavam;
    if (data.fuelType !== undefined) body.fuelType = data.fuelType;
    if (data.currentMileage !== undefined) body.currentMileage = data.currentMileage;
    if (data.departmentId !== undefined) body.departmentId = data.departmentId;
    if (data.notes !== undefined) body.notes = data.notes;

    const res = await fetch(apiUrl.vehicles.update(id), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao atualizar veículo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiVehicle(json.data);
  },

  async deleteVehicle(id: string): Promise<void> {
    const res = await fetch(apiUrl.vehicles.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir veículo');
    }
  },

  async getLocationLink(vehicleId: string): Promise<{ url: string; token: string }> {
    const res = await fetch(apiUrl.vehicles.locationLink(vehicleId), { headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao obter link');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    const { token, url } = json.data;
    const finalUrl = url || (typeof window !== 'undefined' ? `${window.location.origin}/enviar-localizacao?token=${token}` : '');
    return { token, url: finalUrl };
  },

  // ─── Dashboard ──────────────────────────────────────────────

  async getDashboardStats(): Promise<DashboardStats> {
    const res = await fetch(apiUrl.vehicles.dashboardStats(), { headers: authHeader() });
    if (!res.ok) {
      return { totalVehicles: 0, inMaintenance: 0, criticalMaintenance: 0, monthlyMaintenanceExpense: 0, expenseVariationPercent: 0 };
    }
    const json = await res.json();
    if (!json.success || !json.data) {
      return { totalVehicles: 0, inMaintenance: 0, criticalMaintenance: 0, monthlyMaintenanceExpense: 0, expenseVariationPercent: 0 };
    }
    const d = json.data;
    return {
      totalVehicles: toNum(d.totalVehicles),
      inMaintenance: toNum(d.inMaintenance),
      criticalMaintenance: toNum(d.criticalMaintenance),
      monthlyMaintenanceExpense: toNum(d.monthlyMaintenanceExpense),
      expenseVariationPercent: toNum(d.expenseVariationPercent),
    };
  },

  async getAlerts(): Promise<Alert[]> {
    const res = await fetch(apiUrl.vehicles.alerts(), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((a: any) => ({
      id: a.id,
      type: a.type ?? 'info',
      title: a.title ?? '',
      description: a.description ?? '',
      time: a.time ?? a.createdAt ?? '',
      alertType: a.alertType,
      vehicleId: a.vehicleId,
      referenceId: a.referenceId,
      isResolved: a.isResolved ?? false,
      resolvedBy: a.resolvedBy,
      resolvedAt: a.resolvedAt,
    }));
  },

  async resolveAlert(alertId: string): Promise<void> {
    const res = await fetch(apiUrl.vehicles.alertsResolve(alertId), {
      method: 'POST',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao resolver alerta');
    }
  },

  async resolveAllAlerts(vehicleId?: string): Promise<void> {
    const url = vehicleId
      ? `${apiUrl.vehicles.alertsResolveAll()}?vehicleId=${vehicleId}`
      : apiUrl.vehicles.alertsResolveAll();
    const res = await fetch(url, {
      method: 'POST',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao resolver alertas');
    }
  },

  async deleteAlert(alertId: string): Promise<void> {
    const res = await fetch(apiUrl.vehicles.alertsDelete(alertId), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao deletar alerta');
    }
  },

  // ─── Maintenances ──────────────────────────────────────────

  async listMaintenances(params?: { vehicleId?: string; page?: number; limit?: number }): Promise<Maintenance[]> {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit ?? 100));
    q.set('sortBy', 'completedDate');
    q.set('sortOrder', 'desc');
    const res = await fetch(apiUrl.maintenances.list(q.toString()), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar manutenções');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((m: any) => mapApiMaintenance(m, m.vehicle ? mapApiVehicle(m.vehicle) : undefined));
  },

  async createMaintenance(data: MaintenanceFormData): Promise<Maintenance> {
    const typeMap: Record<string, string> = {
      preventive: 'PREVENTIVE',
      corrective: 'CORRECTIVE',
      inspection: 'INSPECTION',
      other: 'OTHER',
    };
    const body: Record<string, unknown> = {
      vehicleId: data.vehicleId,
      maintenanceType: typeMap[data.type] ?? 'OTHER',
      completedDate: data.date,
      status: 'COMPLETED',
      mileageAtService: data.mileage,
      serviceProvider: data.serviceProvider,
      totalCost: data.totalCost,
      description: data.description || null,
      items: (data.parts || []).map((p) => ({
        itemType: 'part' as const,
        name: p.name,
        partNumber: p.partNumber ?? undefined,
        quantity: p.quantity,
        unitPrice: p.unitPrice,
        warrantyDays: p.warrantyMonths ? p.warrantyMonths * 30 : undefined, // Converter meses para dias
      })),
    };
    // Adicionar garantia de serviço se houver warrantyMonths no nível da manutenção
    if (data.warrantyMonths && data.warrantyMonths > 0) {
      body.warrantyDays = data.warrantyMonths * 30; // Converter meses para dias
    }
    const res = await fetch(apiUrl.maintenances.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar manutenção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiMaintenance(json.data, json.data.vehicle ? mapApiVehicle(json.data.vehicle) : undefined);
  },

  async getMaintenanceStats(vehicleId?: string): Promise<{ total: number; completed: number; totalCost: number }> {
    const url = vehicleId ? apiUrl.maintenances.stats(vehicleId) : apiUrl.maintenances.stats();
    const res = await fetch(url, { headers: authHeader() });
    if (!res.ok) return { total: 0, completed: 0, totalCost: 0 };
    const json = await res.json();
    if (!json.success || !json.data) return { total: 0, completed: 0, totalCost: 0 };
    const d = json.data;
    return {
      total: d.total ?? 0,
      completed: d.completed ?? 0,
      totalCost: Number(d.totalCost) ?? 0,
    };
  },

  async getMaintenanceMonthlyTrend(months?: number): Promise<MonthlyTrend[]> {
    const res = await fetch(apiUrl.maintenances.monthlyTrend(months), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((t: any) => ({
      month: t.month,
      total: toNum(t.total),
    }));
  },

  // ─── Fuel Entries ──────────────────────────────────────────

  async listFuelEntries(params?: { vehicleId?: string; from?: string; to?: string; limit?: number }): Promise<FuelEntry[]> {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.limit) q.set('limit', String(params.limit));
    const res = await fetch(apiUrl.fuelEntries.list(q.toString()), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar abastecimentos');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map(mapApiFuelEntry);
  },

  async createFuelEntry(data: FuelEntryFormData): Promise<FuelEntry> {
    const body: Record<string, unknown> = {
      vehicleId: data.vehicleId,
      refuelDate: data.refuelDate,
      liters: data.liters,
      amount: data.amount,
    };
    if (data.stationName !== undefined) body.stationName = data.stationName;
    if (data.odometerKm !== undefined) body.odometerKm = data.odometerKm;

    const res = await fetch(apiUrl.fuelEntries.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao registrar abastecimento');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiFuelEntry(json.data);
  },

  async getFuelStats(vehicleId?: string): Promise<FuelStats> {
    const res = await fetch(apiUrl.fuelEntries.stats(vehicleId), { headers: authHeader() });
    const empty: FuelStats = {
      totalLiters: 0,
      totalAmount: 0,
      count: 0,
      totalSpentMonth: 0,
      totalSpentPreviousMonth: 0,
      totalVolumeMonth: 0,
      monthlyChart: [],
      vehicleRanking: [],
    };
    if (!res.ok) return empty;
    const json = await res.json();
    if (!json.success || !json.data) return empty;
    const d = json.data;
    return {
      totalLiters: toNum(d.totalLiters),
      totalAmount: toNum(d.totalAmount),
      count: toNum(d.count),
      totalSpentMonth: toNum(d.totalSpentMonth),
      totalSpentPreviousMonth: toNum(d.totalSpentPreviousMonth),
      totalVolumeMonth: toNum(d.totalVolumeMonth),
      monthlyChart: Array.isArray(d.monthlyChart)
        ? d.monthlyChart.map((c: any) => ({ month: c.month, amount: toNum(c.amount) }))
        : [],
      vehicleRanking: Array.isArray(d.vehicleRanking)
        ? d.vehicleRanking.map((r: any) => ({
            vehicleId: r.vehicleId,
            plate: r.plate,
            model: r.model,
            kmPerLiter: toNum(r.kmPerLiter),
          }))
        : [],
    };
  },

  // ─── Preventive Plans ─────────────────────────────────────

  async listPreventivePlans(vehicleId?: string): Promise<PreventivePlan[]> {
    const res = await fetch(apiUrl.preventivePlans.list(vehicleId), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map(mapApiPreventivePlan);
  },

  async createPreventivePlan(data: PreventivePlanFormData): Promise<PreventivePlan> {
    const body: Record<string, unknown> = {
      vehicleId: data.vehicleId,
      description: data.description,
    };
    if (data.intervalKm !== undefined) body.intervalKm = data.intervalKm;
    if (data.intervalMonths !== undefined) body.intervalMonths = data.intervalMonths;
    if (data.lastKm !== undefined) body.lastKm = data.lastKm;
    if (data.lastDate !== undefined) body.lastDate = data.lastDate;
    if (data.nextDueKm !== undefined) body.nextDueKm = data.nextDueKm;
    if (data.nextDueDate !== undefined) body.nextDueDate = data.nextDueDate;

    const res = await fetch(apiUrl.preventivePlans.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar plano preventivo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiPreventivePlan(json.data);
  },

  async updatePreventivePlan(id: string, data: Partial<PreventivePlanFormData>): Promise<PreventivePlan> {
    const body: Record<string, unknown> = {};
    if (data.vehicleId !== undefined) body.vehicleId = data.vehicleId;
    if (data.description !== undefined) body.description = data.description;
    if (data.intervalKm !== undefined) body.intervalKm = data.intervalKm;
    if (data.intervalMonths !== undefined) body.intervalMonths = data.intervalMonths;
    if (data.lastKm !== undefined) body.lastKm = data.lastKm;
    if (data.lastDate !== undefined) body.lastDate = data.lastDate;
    if (data.nextDueKm !== undefined) body.nextDueKm = data.nextDueKm;
    if (data.nextDueDate !== undefined) body.nextDueDate = data.nextDueDate;

    const res = await fetch(apiUrl.preventivePlans.update(id), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao atualizar plano preventivo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiPreventivePlan(json.data);
  },

  async deletePreventivePlan(id: string): Promise<void> {
    const res = await fetch(apiUrl.preventivePlans.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir plano preventivo');
    }
  },

  async sendVehicleLocation(
    vehicleId: string,
    lat: number,
    lng: number,
    source?: string
  ): Promise<void> {
    const res = await fetch(apiUrl.vehicleLocations.create(vehicleId), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ lat, lng, source: source ?? 'mobile' }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao enviar localização');
    }
  },

  // ─── Warranties ──────────────────────────────────────────────────────

  async listWarranties(maintenanceId: string): Promise<Array<{
    id: string;
    maintenanceId: string;
    itemId?: string;
    warrantyType: 'service' | 'part';
    description?: string;
    startDate: string;
    endDate: string;
    warrantyDays: number;
    isActive: boolean;
    notes?: string;
  }>> {
    const res = await fetch(apiUrl.maintenances.warranties.list(maintenanceId), { headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao listar garantias');
    }
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((w: any) => ({
      id: w.id,
      maintenanceId: w.maintenanceId,
      itemId: w.itemId ?? undefined,
      warrantyType: w.warrantyType,
      description: w.description ?? undefined,
      startDate: w.startDate,
      endDate: w.endDate,
      warrantyDays: w.warrantyDays,
      isActive: w.isActive !== false,
      notes: w.notes ?? undefined,
    }));
  },

  async createWarranty(data: {
    maintenanceId: string;
    itemId?: string;
    warrantyType: 'service' | 'part';
    description?: string;
    startDate: string;
    warrantyDays: number;
    notes?: string;
  }): Promise<any> {
    const res = await fetch(apiUrl.maintenances.warranties.create(data.maintenanceId), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar garantia');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data;
  },

  async updateWarranty(
    warrantyId: string,
    data: {
      warrantyType?: 'service' | 'part';
      description?: string;
      startDate?: string;
      endDate?: string;
      warrantyDays?: number;
      isActive?: boolean;
      notes?: string;
    }
  ): Promise<any> {
    const res = await fetch(apiUrl.maintenances.warranties.update(warrantyId), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao atualizar garantia');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data;
  },

  async getActiveWarranties(vehicleId?: string): Promise<Array<{
    id: string;
    maintenanceId: string;
    itemId?: string;
    warrantyType: 'service' | 'part';
    description?: string;
    startDate: string;
    endDate: string;
    warrantyDays: number;
    isActive: boolean;
    notes?: string;
    maintenance?: {
      vehicle?: {
        id: string;
        plate: string;
        brand: string;
        model: string;
      };
    };
  }>> {
    const res = await fetch(apiUrl.maintenances.warranties.active(vehicleId), { headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao listar garantias ativas');
    }
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((w: any) => ({
      id: w.id,
      maintenanceId: w.maintenanceId,
      itemId: w.itemId ?? undefined,
      warrantyType: w.warrantyType,
      description: w.description ?? undefined,
      startDate: w.startDate,
      endDate: w.endDate,
      warrantyDays: w.warrantyDays,
      isActive: w.isActive !== false,
      notes: w.notes ?? undefined,
      maintenance: w.maintenance ? {
        vehicle: w.maintenance.vehicle ? {
          id: w.maintenance.vehicle.id,
          plate: w.maintenance.vehicle.plate,
          brand: w.maintenance.vehicle.brand,
          model: w.maintenance.vehicle.model,
        } : undefined,
      } : undefined,
    }));
  },
};

/** Envio de localização pelo link do motorista (sem login). Usado na página pública /enviar-localizacao. */
export async function sendVehicleLocationByToken(
  token: string,
  lat: number,
  lng: number
): Promise<void> {
  const res = await fetch(apiUrl.vehicleLocations.driver(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, lat, lng }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || 'Erro ao enviar localização');
}
