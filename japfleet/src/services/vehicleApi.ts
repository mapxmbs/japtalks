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
  PreventiveServiceCatalog,
  PreventiveRule,
  DashboardStats,
  FuelStats,
  ReportsSummary,
  Alert,
  MonthlyTrend,
  ChecklistSection,
  ChecklistTemplateItem,
  ChecklistExecution,
  ChecklistItemResult,
  ChecklistTemplate,
  ChecklistGroup,
  ChecklistAssignment,
  VehicleDriver,
  Driver,
  Notification,
  VehicleFine,
  VehicleFineFormData,
  Route,
  RouteFormData,
  RouteStop,
  RouteNavigationData,
  RouteShareData,
  RouteVehiclePosition,
  AIRoutePreviewRequest,
  AIRoutePreviewResult,
  Tyre,
  TyreRotation,
  TyreFormData,
  TyrePosition,
  TyreStatus,
  TyreDashboardKpis,
  FuelAuditResponse,
  FuelAuditFilters,
} from '../types/vehicle';

// Garantir que filesApi sempre tenha todas as funções (apiUrl.files pode ser versão antiga sem signedUrl)
type FilesApi = {
  upload: () => string;
  listByMaintenance: (maintenanceId: string) => string;
  listByVehicle: (vehicleId: string) => string;
  download: (id: string) => string;
  signedUrl: (id: string) => string;
  delete: (id: string) => string;
};
const filesApi: FilesApi = {
  upload: (apiUrl.files as FilesApi | undefined)?.upload ?? (() => apiUrl.build('/files/upload')),
  listByMaintenance: (apiUrl.files as FilesApi | undefined)?.listByMaintenance ?? ((maintenanceId: string) => apiUrl.build(`/files/maintenance/${maintenanceId}`)),
  listByVehicle: (apiUrl.files as FilesApi | undefined)?.listByVehicle ?? ((vehicleId: string) => apiUrl.build(`/files/vehicle/${vehicleId}`)),
  download: (apiUrl.files as FilesApi | undefined)?.download ?? ((id: string) => apiUrl.build(`/files/${id}/download`)),
  signedUrl: (apiUrl.files as FilesApi | undefined)?.signedUrl ?? ((id: string) => apiUrl.build(`/files/${id}/signed-url`)),
  delete: (apiUrl.files as FilesApi | undefined)?.delete ?? ((id: string) => apiUrl.build(`/files/${id}`)),
};

// Cache de URLs assinadas (4 min) para visualizar/baixar instantâneo após prefetch ou segundo clique
const SIGNED_URL_CACHE_TTL_MS = 4 * 60 * 1000;
const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
function getCachedSignedUrl(fileId: string): string | null {
  const entry = signedUrlCache.get(fileId);
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.url;
}
function setCachedSignedUrl(fileId: string, url: string): void {
  signedUrlCache.set(fileId, { url, expiresAt: Date.now() + SIGNED_URL_CACHE_TTL_MS });
}

const authHeader = () => {
  const token = getToken();
  return { Authorization: token ? `Bearer ${token}` : '', 'Content-Type': 'application/json' };
};

/** Converte erro de rede (Failed to fetch, etc.) em mensagem clara para o usuário */
function normalizeFetchError(err: unknown, fallback: string): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg === 'Failed to fetch' || msg.includes('NetworkError') || err instanceof TypeError) {
    return new Error('Não foi possível conectar ao servidor. Verifique sua conexão e se o backend está no ar.');
  }
  return err instanceof Error ? err : new Error(fallback);
}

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
    status: raw.isActive === false ? 'inactive' : (raw.inMaintenance ? 'maintenance' : 'active'),
    veloeCardNumber: raw.veloeCardNumber ?? undefined,
    veloeCardBalance: raw.veloeCardBalance != null ? Number(raw.veloeCardBalance) : undefined,
    veloeCardStatus: raw.veloeCardStatus ?? undefined,
    veloeLinkedAt: raw.veloeLinkedAt ?? undefined,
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
  const statusToApproval = (s?: string): 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' => {
    if (s === 'CANCELLED') return 'REJECTED';
    if (s === 'SCHEDULED') return 'PENDING_APPROVAL';
    return 'APPROVED';
  };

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
    status: raw.status,
    approvalStatus: statusToApproval(raw.status),
    performedByUser: raw.performedByUser ?? undefined,
  };
}

function mapApiFuelEntry(raw: any): FuelEntry {
  return {
    id:           raw.id,
    vehicleId:    raw.vehicleId,
    refuelDate:   raw.refuelDate,
    liters:       toNum(raw.liters),
    amount:       toNum(raw.amount),
    stationName:  raw.stationName  ?? undefined,
    veloeCardId:  raw.veloeCardId  ?? undefined,
    odometerKm:   raw.odometerKm  != null ? toNum(raw.odometerKm)  : undefined,
    vehicle:      raw.vehicle
      ? { id: raw.vehicle.id, plate: raw.vehicle.plate, brand: raw.vehicle.brand, model: raw.vehicle.model }
      : undefined,
    createdAt: raw.createdAt,
    // Campos Veloe Go
    source:              raw.source              ?? undefined,
    fuelType:            raw.fuelType            ?? undefined,
    gasStationName:      raw.gasStationName      ?? undefined,
    gasStationAddress:   raw.gasStationAddress   ?? undefined,
    driverName:          raw.driverName          ?? undefined,
    driverDocument:      raw.driverDocument      ?? undefined,
    pricePerLiter:       raw.pricePerLiter       != null ? toNum(raw.pricePerLiter)       : undefined,
    effectiveAverage:    raw.effectiveAverage    != null ? toNum(raw.effectiveAverage)    : undefined,
    standardAverage:     raw.standardAverage     != null ? toNum(raw.standardAverage)     : undefined,
    costPerKm:           raw.costPerKm           != null ? toNum(raw.costPerKm)           : undefined,
    consumptionDeviation:raw.consumptionDeviation!= null ? toNum(raw.consumptionDeviation): undefined,
    kmTraveled:          raw.kmTraveled          != null ? toNum(raw.kmTraveled)          : undefined,
    veloeStatus:         raw.veloeStatus         ?? undefined,
    createdByUser:       raw.createdByUser ? { name: raw.createdByUser.name } : undefined,
  };
}

function mapApiPreventivePlan(raw: any): PreventivePlan {
  return {
    id: raw.id,
    vehicleId: raw.vehicleId,
    serviceId: raw.serviceId ?? undefined,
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
    service: raw.service ? { id: raw.service.id, name: raw.service.name } : undefined,
    createdAt: raw.createdAt,
  };
}

export const vehicleApi = {
  // ─── Vehicles ───────────────────────────────────────────────

  async listVehicles(params?: { search?: string; page?: number; limit?: number; isActive?: boolean; groupId?: string }): Promise<Vehicle[]> {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit));
    if (params?.groupId) q.set('groupId', params.groupId);
    if (params?.isActive !== undefined) q.set('isActive', String(params.isActive));
    else q.set('isActive', 'true');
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
    if (data.status !== undefined) {
      body.isActive = data.status !== 'inactive';
      body.inMaintenance = data.status === 'maintenance';
    }

    try {
      const res = await fetch(apiUrl.vehicles.create(), {
        method: 'POST',
        headers: authHeader(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { message?: string; error?: string }).message ?? (err as { message?: string; error?: string }).error ?? 'Erro ao criar veículo');
      }
      const json = await res.json();
      if (!json.success || !json.data) throw new Error('Resposta inválida');
      return mapApiVehicle(json.data);
    } catch (e) {
      throw normalizeFetchError(e, 'Erro ao criar veículo');
    }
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
    if (data.status !== undefined) {
      body.isActive = data.status !== 'inactive';
      body.inMaintenance = data.status === 'maintenance';
    }

    try {
      const res = await fetch(apiUrl.vehicles.update(id), {
        method: 'PUT',
        headers: authHeader(),
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { message?: string; error?: string }).message ?? (err as { message?: string; error?: string }).error ?? 'Erro ao atualizar veículo');
      }
      const json = await res.json();
      if (!json.success || !json.data) throw new Error('Resposta inválida');
      return mapApiVehicle(json.data);
    } catch (e) {
      throw normalizeFetchError(e, 'Erro ao atualizar veículo');
    }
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
      monthlyFuelExpense: toNum(d.monthlyFuelExpense),
      expenseVariationPercent: toNum(d.expenseVariationPercent),
    };
  },

  /** Resumo financeiro para relatórios (período from/to em YYYY-MM-DD). */
  async getReportsSummary(from?: string, to?: string): Promise<ReportsSummary> {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const qs = params.toString();
    const res = await fetch(apiUrl.vehicles.reportsStats(qs), { headers: authHeader() });
    if (!res.ok) {
      throw new Error('Erro ao carregar relatório');
    }
    const json = await res.json();
    if (!json.success || !json.data) {
      throw new Error('Resposta inválida do relatório');
    }
    return json.data as ReportsSummary;
  },

  async getPendencyCounts(): Promise<{ pendingChecklists: number; openMaintenances: number }> {
    const res = await fetch(apiUrl.vehicles.pendencyCounts(), { headers: authHeader() });
    if (!res.ok) return { pendingChecklists: 0, openMaintenances: 0 };
    const json = await res.json();
    return json.data ?? { pendingChecklists: 0, openMaintenances: 0 };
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

  async listMaintenances(params?: { vehicleId?: string; page?: number; limit?: number; sourceType?: 'registered' | 'requested'; maintenanceType?: string; startDate?: string; endDate?: string; search?: string }): Promise<Maintenance[]> {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.page) q.set('page', String(params.page));
    if (params?.limit) q.set('limit', String(params.limit ?? 100));
    if (params?.sourceType) q.set('sourceType', params.sourceType);
    if (params?.maintenanceType) q.set('maintenanceType', params.maintenanceType);
    if (params?.startDate) q.set('startDate', params.startDate);
    if (params?.endDate) q.set('endDate', params.endDate);
    if (params?.search) q.set('search', params.search);
    q.set('sortBy', 'completedDate');
    q.set('sortOrder', 'desc');
    const res = await fetch(apiUrl.maintenances.list(q.toString()), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar manutenções');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((m: any) => {
      const maintenance = mapApiMaintenance(m, m.vehicle ? mapApiVehicle(m.vehicle) : undefined);
      const serviceWarranty = Array.isArray(m.warranties) && m.warranties.find((w: any) => w.warrantyType === 'service');
      if (serviceWarranty) {
        maintenance.warrantyExpiry = serviceWarranty.endDate;
        maintenance.warrantyMonths = serviceWarranty.warrantyDays != null ? Math.round(Number(serviceWarranty.warrantyDays) / 30) : undefined;
      }
      return maintenance;
    });
  },

  async getMaintenance(id: string): Promise<Maintenance> {
    const res = await fetch(apiUrl.maintenances.get(id), { headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao buscar manutenção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Manutenção não encontrada');
    const raw = json.data;
    const maintenance = mapApiMaintenance(raw, raw.vehicle ? mapApiVehicle(raw.vehicle) : undefined);
    const serviceWarranty = Array.isArray(raw.warranties) && raw.warranties.find((w: any) => w.warrantyType === 'service');
    if (serviceWarranty) {
      maintenance.warrantyExpiry = serviceWarranty.endDate;
      maintenance.warrantyMonths = serviceWarranty.warrantyDays != null ? Math.round(Number(serviceWarranty.warrantyDays) / 30) : undefined;
    }
    return maintenance;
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
      description: data.description || undefined,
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

  async deleteMaintenance(id: string): Promise<void> {
    const res = await fetch(apiUrl.maintenances.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir manutenção');
    }
  },

  async updateMaintenance(id: string, data: { description?: string; serviceProvider?: string; totalCost?: number; mileageAtService?: number; completedDate?: string }): Promise<Maintenance> {
    const res = await fetch(apiUrl.maintenances.update(id), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    const err = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(err.message || 'Erro ao atualizar manutenção');
    return mapApiMaintenance(err.data, err.data?.vehicle ? mapApiVehicle(err.data.vehicle) : undefined);
  },

  async approveMaintenance(id: string): Promise<Maintenance> {
    const res = await fetch(apiUrl.maintenances.approve(id), {
      method: 'POST',
      headers: authHeader(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao aprovar manutenção');
    return mapApiMaintenance(json.data, json.data?.vehicle ? mapApiVehicle(json.data.vehicle) : undefined);
  },

  async rejectMaintenance(id: string): Promise<Maintenance> {
    const res = await fetch(apiUrl.maintenances.reject(id), {
      method: 'POST',
      headers: authHeader(),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao rejeitar manutenção');
    return mapApiMaintenance(json.data, json.data?.vehicle ? mapApiVehicle(json.data.vehicle) : undefined);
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

  // ─── Anexos (manutenção: nota fiscal, documentos) ──────────

  async listMaintenanceFiles(maintenanceId: string): Promise<Array<{ id: string; originalName: string; mimeType: string; size: number; createdAt: string }>> {
    const res = await fetch(filesApi.listByMaintenance(maintenanceId), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar anexos');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((f: any) => ({
      id: f.id,
      originalName: f.originalName,
      mimeType: f.mimeType,
      size: Number(f.size),
      createdAt: typeof f.createdAt === 'string' ? f.createdAt : (f.createdAt ? new Date(f.createdAt).toISOString() : ''),
    }));
  },

  async listVehicleFiles(vehicleId: string): Promise<Array<{ id: string; originalName: string; mimeType: string; size: number; createdAt: string }>> {
    const res = await fetch(filesApi.listByVehicle(vehicleId), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar documentos do veículo');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((f: any) => ({
      id: f.id,
      originalName: f.originalName,
      mimeType: f.mimeType,
      size: Number(f.size),
      createdAt: typeof f.createdAt === 'string' ? f.createdAt : (f.createdAt ? new Date(f.createdAt).toISOString() : ''),
    }));
  },

  async extractMaintenanceFromInvoice(file: File): Promise<import('../types/vehicle').ExtractedMaintenanceData> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(apiUrl.build('/api/vehicle-import/maintenance-from-invoice'), {
      method: 'POST',
      headers: { Authorization: token ? `Bearer ${token}` : '' },
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao processar nota fiscal');
    }
    const json = await res.json();
    if (!json.success) throw new Error('Resposta inválida');
    return json.data as import('../types/vehicle').ExtractedMaintenanceData;
  },

  async uploadMaintenanceFile(maintenanceId: string, file: File): Promise<{ id: string; originalName: string; size: number }> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('maintenanceId', maintenanceId);
    const res = await fetch(filesApi.upload(), {
      method: 'POST',
      headers: { Authorization: token ? `Bearer ${token}` : '' },
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      let message = 'Erro ao enviar arquivo';
      try {
        const err = JSON.parse(text);
        if (err?.message) message = err.message;
      } catch {
        if (res.status === 413) message = 'Arquivo muito grande (máx. 10 MB)';
        else if (res.status === 401) message = 'Faça login novamente';
      }
      throw new Error(message);
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return { id: json.data.id, originalName: json.data.originalName, size: json.data.size };
  },

  async uploadVehicleFile(vehicleId: string, file: File): Promise<{ id: string; originalName: string; size: number }> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('vehicleId', vehicleId);
    const res = await fetch(filesApi.upload(), {
      method: 'POST',
      headers: { Authorization: token ? `Bearer ${token}` : '' },
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      let message = 'Erro ao enviar arquivo';
      try {
        const err = JSON.parse(text);
        if (err?.message) message = err.message;
      } catch {
        if (res.status === 413) message = 'Arquivo muito grande (máx. 10 MB)';
        else if (res.status === 401) message = 'Faça login novamente';
      }
      throw new Error(message);
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return { id: json.data.id, originalName: json.data.originalName, size: json.data.size };
  },

  async uploadFuelEntryFile(fuelEntryId: string, file: File): Promise<{ id: string; originalName: string; size: number }> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fuelEntryId', fuelEntryId);
    const res = await fetch(filesApi.upload(), {
      method: 'POST',
      headers: { Authorization: token ? `Bearer ${token}` : '' },
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      let message = 'Erro ao enviar arquivo';
      try { const err = JSON.parse(text); if (err?.message) message = err.message; } catch {
        if (res.status === 413) message = 'Arquivo muito grande (máx. 10 MB)';
        else if (res.status === 401) message = 'Faça login novamente';
      }
      throw new Error(message);
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return { id: json.data.id, originalName: json.data.originalName, size: json.data.size };
  },

  async listFuelEntryFiles(fuelEntryId: string): Promise<Array<{ id: string; originalName: string; mimeType: string; size: number; label?: string; createdAt: string }>> {
    const res = await fetch(apiUrl.build(`/files/fuel-entry/${fuelEntryId}`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar anexos');
    const json = await res.json();
    return json.data ?? [];
  },

  async uploadVehicleProfilePhoto(vehicleId: string, file: File): Promise<Vehicle> {
    const token = getToken();
    const formData = new FormData();
    formData.append('file', file);
    const url = (apiUrl.vehicles as { profilePhoto?: (id: string) => string }).profilePhoto?.(vehicleId) ?? apiUrl.build(`/vehicles/${vehicleId}/profile-photo`);
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: token ? `Bearer ${token}` : '' },
      body: formData,
    });
    if (!res.ok) {
      const text = await res.text();
      let message = 'Erro ao enviar foto';
      try {
        const err = JSON.parse(text);
        if (err?.message) message = err.message;
      } catch {
        if (res.status === 413) message = 'Arquivo muito grande (máx. 5 MB)';
        else if (res.status === 401) message = 'Faça login novamente';
      }
      throw new Error(message);
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiVehicle(json.data);
  },

  async clearVehicleProfilePhoto(vehicleId: string): Promise<Vehicle> {
    const url = (apiUrl.vehicles as { profilePhoto?: (id: string) => string }).profilePhoto?.(vehicleId) ?? apiUrl.build(`/vehicles/${vehicleId}/profile-photo`);
    const res = await fetch(url, { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || 'Erro ao remover foto');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiVehicle(json.data);
  },

  async deleteFile(fileId: string): Promise<void> {
    const res = await fetch(filesApi.delete(fileId), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir arquivo');
    }
  },

  /** Obtém URL assinada para visualizar/baixar (null se arquivo local ou erro). Usa cache de 4 min. */
  async getSignedUrl(fileId: string): Promise<string | null> {
    const cached = getCachedSignedUrl(fileId);
    if (cached) return cached;
    try {
      const res = await fetch(filesApi.signedUrl(fileId), { headers: authHeader() });
      if (!res.ok) return null;
      const json = await res.json().catch(() => null);
      if (!json?.success || !json?.data?.url) return null;
      const url = json.data.url as string;
      setCachedSignedUrl(fileId, url);
      return url;
    } catch {
      return null;
    }
  },

  /** Obtém várias URLs assinadas em uma requisição (ex.: galeria). Preenche o cache. Retorna Record<fileId, url>. */
  async getSignedUrls(fileIds: string[]): Promise<Record<string, string>> {
    const ids = Array.from(new Set(fileIds)).filter(Boolean);
    if (ids.length === 0) return {};
    const fromCache: Record<string, string> = {};
    const toFetch: string[] = [];
    for (const id of ids) {
      const cached = getCachedSignedUrl(id);
      if (cached) fromCache[id] = cached;
      else toFetch.push(id);
    }
    if (toFetch.length === 0) return fromCache;
    try {
      const res = await fetch(apiUrl.build('/files/signed-urls'), {
        method: 'POST',
        headers: { ...authHeader(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: toFetch }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || typeof json?.data !== 'object') return fromCache;
      const data = json.data as Record<string, string>;
      for (const [id, url] of Object.entries(data)) {
        if (url) setCachedSignedUrl(id, url);
      }
      return { ...fromCache, ...data };
    } catch {
      return fromCache;
    }
  },

  /** Prefetch da URL assinada no hover do botão (visualizar/baixar) para clique instantâneo. */
  prefetchSignedUrl(fileId: string): void {
    if (getCachedSignedUrl(fileId)) return;
    fetch(filesApi.signedUrl(fileId), { headers: authHeader() })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json?.data?.url) setCachedSignedUrl(fileId, json.data.url);
      })
      .catch(() => {});
  },

  /** Baixa o arquivo (usa URL assinada quando disponível, senão fetch + blob). Para signed URL cross-origin o navegador ignora "download", então buscamos o blob e disparamos o download. */
  async downloadFile(fileId: string, suggestedName?: string): Promise<void> {
    const signedUrl = await this.getSignedUrl(fileId);
    if (signedUrl) {
      const name = suggestedName || 'arquivo';
      const res = await fetch(signedUrl);
      if (!res.ok) throw new Error('Erro ao baixar arquivo');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = decodeURIComponent(name);
      a.rel = 'noopener noreferrer';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const res = await fetch(filesApi.download(fileId), { headers: authHeader() });
    if (!res.ok) {
      const msg = await res.json().catch(() => ({})).then((j: { message?: string }) => j?.message);
      throw new Error(msg || 'Erro ao baixar arquivo');
    }
    const blob = await res.blob();
    const name = suggestedName || res.headers.get('Content-Disposition')?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1] || 'arquivo';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = decodeURIComponent(name);
    a.click();
    URL.revokeObjectURL(url);
  },

  /** Abre o documento em nova aba. Se a URL já estiver em cache, abre na hora; senão abre aba do viewer (feedback imediato) e o documento carrega lá. */
  async viewFile(fileId: string): Promise<void> {
    const cached = getCachedSignedUrl(fileId);
    if (cached) {
      window.open(cached, '_blank', 'noopener,noreferrer');
      return;
    }
    // Abre a aba na hora; a página do viewer busca a URL e redireciona (evita 1–2s de espera na tela atual)
    window.open(this.getDocumentViewerUrl(fileId), '_blank', 'noopener,noreferrer');
  },

  /** URL da página que exibe o documento (usada para abertura imediata da aba). */
  getDocumentViewerUrl(fileId: string): string {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/japfleet/document/${fileId}`;
  },

  /**
   * Carrega o documento e redireciona a janela atual para ele (para uso na página do viewer em nova aba).
   * Usa signed URL se disponível; senão faz fetch e redireciona para object URL.
   */
  async loadDocumentAndRedirect(fileId: string): Promise<void> {
    const url = await this.getSignedUrl(fileId);
    if (url) {
      window.location.href = url;
      return;
    }
    const res = await fetch(filesApi.download(fileId), { headers: authHeader() });
    if (!res.ok) {
      const msg = await res.json().catch(() => ({})).then((j: { message?: string }) => j?.message);
      throw new Error(msg || 'Erro ao abrir arquivo');
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    window.location.href = objectUrl;
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
  },

  // ─── Fuel Entries ──────────────────────────────────────────

  async listFuelEntries(params?: { vehicleId?: string; from?: string; to?: string; source?: string; limit?: number }): Promise<FuelEntry[]> {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.from) q.set('from', params.from);
    if (params?.to) q.set('to', params.to);
    if (params?.source) q.set('source', params.source);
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

  async updateFuelEntry(id: string, data: Partial<FuelEntryFormData>): Promise<FuelEntry> {
    const res = await fetch(apiUrl.fuelEntries.delete(id), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao atualizar abastecimento');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return mapApiFuelEntry(json.data);
  },

  async deleteFuelEntry(id: string): Promise<void> {
    const res = await fetch(apiUrl.fuelEntries.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir abastecimento');
    }
  },

  async getFuelStats(vehicleId?: string, from?: string, to?: string): Promise<FuelStats> {
    const params = new URLSearchParams();
    if (vehicleId) params.set('vehicleId', vehicleId);
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const q = params.toString();
    const url = apiUrl.build('/fuel-entries/stats') + (q ? `?${q}` : '');
    const res = await fetch(url, { headers: authHeader() });
    const empty: FuelStats = {
      totalLiters: 0,
      totalAmount: 0,
      count: 0,
      totalSpentMonth: 0,
      totalSpentPreviousMonth: 0,
      totalVolumeMonth: 0,
      totalKmTraveled: 0,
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
      totalKmTraveled: d.totalKmTraveled != null ? toNum(d.totalKmTraveled) : undefined,
      monthlyChart: Array.isArray(d.monthlyChart)
        ? d.monthlyChart.map((c: any) => ({ month: c.month, amount: toNum(c.amount) }))
        : [],
      vehicleRanking: Array.isArray(d.vehicleRanking)
        ? d.vehicleRanking.map((r: any) => ({
            vehicleId: r.vehicleId,
            plate: r.plate,
            model: r.model,
            kmPerLiter: r.kmPerLiter != null ? toNum(r.kmPerLiter) : null,
          }))
        : [],
    };
  },

  /** Auditoria de combustível com detecção de anomalias. */
  async getFuelAudit(filters?: FuelAuditFilters): Promise<FuelAuditResponse> {
    const q = new URLSearchParams();
    if (filters?.from) q.set('from', filters.from);
    if (filters?.to) q.set('to', filters.to);
    if (filters?.vehicleId) q.set('vehicleId', filters.vehicleId);
    if (filters?.driverName) q.set('driverName', filters.driverName);
    if (filters?.source) q.set('source', filters.source);
    if (filters?.fuelType) q.set('fuelType', filters.fuelType);
    if (filters?.stationName) q.set('stationName', filters.stationName);
    if (filters?.priceMin !== undefined) q.set('priceMin', String(filters.priceMin));
    if (filters?.priceMax !== undefined) q.set('priceMax', String(filters.priceMax));
    if (filters?.deviationMin !== undefined) q.set('deviationMin', String(filters.deviationMin));
    if (filters?.deviationMax !== undefined) q.set('deviationMax', String(filters.deviationMax));
    if (filters?.anomalyTypes && filters.anomalyTypes.length > 0) q.set('anomalyTypes', filters.anomalyTypes.join(','));
    if (filters?.gasStationState) q.set('gasStationState', filters.gasStationState);
    if (filters?.limit) q.set('limit', String(filters.limit));
    if (filters?.offset !== undefined) q.set('offset', String(filters.offset));
    if (filters?.sortBy) q.set('sortBy', filters.sortBy);
    if (filters?.sortDir) q.set('sortDir', filters.sortDir);
    const qs = q.toString();
    const url = apiUrl.build('/fuel-entries/audit') + (qs ? `?${qs}` : '');
    const res = await fetch(url, { headers: authHeader() });
    const empty: FuelAuditResponse = {
      summary: { totalEntries: 0, totalAmount: 0, totalLiters: 0, totalAnomalies: 0, anomalyRate: 0, byAnomalyType: [], avgPricePerLiter: 0, avgConsumption: 0, vehiclesCount: 0, driversCount: 0, availableStates: [] },
      entries: [],
      pagination: { total: 0, limit: 50, offset: 0 },
    };
    if (!res.ok) return empty;
    const json = await res.json();
    if (!json.success || !json.data) return empty;
    return json.data as FuelAuditResponse;
  },

  /** Gastos mensais de combustível por veículo (mês atual). */
  async getMonthlyFuelByVehicle(): Promise<Array<{ vehicleId: string; amount: number }>> {
    const res = await fetch(apiUrl.fuelEntries.monthlyByVehicle(), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((x: { vehicleId: string; amount: number }) => ({
      vehicleId: x.vehicleId,
      amount: toNum(x.amount),
    }));
  },

  async getVeloeConfigured(): Promise<{ configured: boolean }> {
    try {
      const res = await fetch(apiUrl.fuelEntries.veloeConfigured(), { headers: authHeader() });
      if (!res.ok) return { configured: false };
      const json = await res.json();
      return { configured: json.data?.configured === true };
    } catch {
      return { configured: false };
    }
  },

  async getVeloeCardsSummary(): Promise<{ totalCards: number; activeCards: number; totalBalance: number }> {
    try {
      const res = await fetch(apiUrl.fuelEntries.veloeCardsSummary(), { headers: authHeader() });
      if (!res.ok) return { totalCards: 0, activeCards: 0, totalBalance: 0 };
      const json = await res.json();
      return json.data ?? { totalCards: 0, activeCards: 0, totalBalance: 0 };
    } catch {
      return { totalCards: 0, activeCards: 0, totalBalance: 0 };
    }
  },

  async veloeImportVehicles(): Promise<{ linked: number; created: number; message: string }> {
    const res = await fetch(apiUrl.fuelEntries.veloeImportVehicles(), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Erro ao importar veículos da Veloe');
    return json.data;
  },

  async syncVeloe(): Promise<{ synced: number; skipped: number; status: string }> {
    const res = await fetch(apiUrl.fuelEntries.veloeSync(), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Erro ao sincronizar Veloe');
    return json.data;
  },

  /** Lista detalhada de cartões Veloe com gastos e último abastecimento. */
  async getVeloeCardsDetail(): Promise<any[]> {
    try {
      const res = await fetch(apiUrl.build('/fuel-entries/veloe/cards-detail'), { headers: authHeader() });
      if (!res.ok) return [];
      const json = await res.json();
      return json.success && Array.isArray(json.data) ? json.data : [];
    } catch {
      return [];
    }
  },

  // ─── Preventive Plans ─────────────────────────────────────

  async listPreventivePlans(vehicleId?: string, search?: string): Promise<PreventivePlan[]> {
    const q = new URLSearchParams();
    if (vehicleId) q.set('vehicleId', vehicleId);
    if (search) q.set('search', search);
    const qs = q.toString();
    const res = await fetch(apiUrl.build(`/preventive-plans${qs ? `?${qs}` : ''}`), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map(mapApiPreventivePlan);
  },

  async createPreventivePlan(data: PreventivePlanFormData): Promise<PreventivePlan> {
    const body: Record<string, unknown> = {
      vehicleId: data.vehicleId,
    };
    if (data.serviceId !== undefined && data.serviceId !== null) body.serviceId = data.serviceId;
    if (data.description !== undefined && data.description !== '') body.description = data.description;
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
    if (data.serviceId !== undefined) body.serviceId = data.serviceId;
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

  // ─── Preventive Services (catálogo) ─────────────────────────

  async listPreventiveServices(): Promise<PreventiveServiceCatalog[]> {
    const res = await fetch(apiUrl.preventiveServices.list(), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((raw: any) => ({ id: raw.id, name: raw.name, createdAt: raw.createdAt }));
  },

  async createPreventiveService(name: string): Promise<PreventiveServiceCatalog> {
    const res = await fetch(apiUrl.preventiveServices.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ name: name.trim() }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar serviço');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return { id: json.data.id, name: json.data.name, createdAt: json.data.createdAt };
  },

  async deletePreventiveService(id: string): Promise<void> {
    const res = await fetch(apiUrl.preventiveServices.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir serviço');
    }
  },

  // ─── Preventive Rules (regras gerais) ───────────────────────

  async listPreventiveRules(activeOnly?: boolean): Promise<PreventiveRule[]> {
    const res = await fetch(apiUrl.preventiveRules.list(activeOnly), { headers: authHeader() });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((raw: any) => ({
      id: raw.id,
      serviceId: raw.serviceId,
      service: raw.service ? { id: raw.service.id, name: raw.service.name } : undefined,
      intervalKm: raw.intervalKm ?? undefined,
      intervalMonths: raw.intervalMonths ?? undefined,
      isActive: raw.isActive !== false,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    }));
  },

  async createPreventiveRule(data: {
    serviceId: string;
    intervalKm?: number | null;
    intervalMonths?: number | null;
  }): Promise<PreventiveRule> {
    const res = await fetch(apiUrl.preventiveRules.create(), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao criar regra');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    const raw = json.data;
    return {
      id: raw.id,
      serviceId: raw.serviceId,
      service: raw.service ? { id: raw.service.id, name: raw.service.name } : undefined,
      intervalKm: raw.intervalKm ?? undefined,
      intervalMonths: raw.intervalMonths ?? undefined,
      isActive: raw.isActive !== false,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  },

  async updatePreventiveRule(
    id: string,
    data: { serviceId?: string; intervalKm?: number | null; intervalMonths?: number | null; isActive?: boolean }
  ): Promise<PreventiveRule> {
    const res = await fetch(apiUrl.preventiveRules.update(id), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao atualizar regra');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    const raw = json.data;
    return {
      id: raw.id,
      serviceId: raw.serviceId,
      service: raw.service ? { id: raw.service.id, name: raw.service.name } : undefined,
      intervalKm: raw.intervalKm ?? undefined,
      intervalMonths: raw.intervalMonths ?? undefined,
      isActive: raw.isActive !== false,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  },

  async deletePreventiveRule(id: string): Promise<void> {
    const res = await fetch(apiUrl.preventiveRules.delete(id), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao excluir regra');
    }
  },

  async applyPreventiveRule(ruleId: string, vehicleIds?: string[]): Promise<{ created: number; message?: string }> {
    const res = await fetch(apiUrl.preventiveRules.apply(ruleId), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(vehicleIds != null ? { vehicleIds } : {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || 'Erro ao aplicar regra');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return { created: json.data.created ?? 0, message: json.data.message };
  },

  // ─── Checklist ────────────────────────────────────────────────

  async listChecklistSections(): Promise<ChecklistSection[]> {
    try {
      const res = await fetch(apiUrl.build('/checklist/sections'), { headers: authHeader() });
      if (!res.ok) return [];
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) return [];
      return json.data as ChecklistSection[];
    } catch {
      return [];
    }
  },

  async createChecklistSection(name: string): Promise<ChecklistSection> {
    const res = await fetch(apiUrl.build('/checklist/sections'), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar seção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistSection;
  },

  async createChecklistItem(sectionId: string, name: string): Promise<ChecklistTemplateItem> {
    const res = await fetch(apiUrl.build(`/checklist/sections/${sectionId}/items`), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar item');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistTemplateItem;
  },

  async deleteChecklistItem(itemId: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist/items/${itemId}`), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir item');
    }
  },

  async deleteChecklistSection(sectionId: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist/sections/${sectionId}`), {
      method: 'DELETE',
      headers: authHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir seção');
    }
  },

  async listChecklistExecutions(params?: {
    vehicleId?: string;
    templateId?: string;
    reviewStatus?: string;
    from?: string;
    to?: string;
    limit?: number;
  }): Promise<ChecklistExecution[]> {
    try {
      const q = new URLSearchParams();
      if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
      if (params?.templateId) q.set('templateId', params.templateId);
      if (params?.reviewStatus) q.set('reviewStatus', params.reviewStatus);
      if (params?.from) q.set('from', params.from);
      if (params?.to) q.set('to', params.to);
      if (params?.limit) q.set('limit', String(params.limit));
      const qs = q.toString();
      const res = await fetch(apiUrl.build(`/checklist/executions${qs ? `?${qs}` : ''}`), { headers: authHeader() });
      if (!res.ok) return [];
      const json = await res.json();
      if (!json.success || !Array.isArray(json.data)) return [];
      return json.data as ChecklistExecution[];
    } catch {
      return [];
    }
  },

  async getChecklistAnalytics(params?: { days?: number; vehicleId?: string }): Promise<{
    period: { days: number; from: string };
    overview: { total: number; approved: number; rejected: number; pendingReview: number; avgScore: number; assignmentComplianceRate: number | null };
    dailyTrend: { date: string; count: number }[];
    byTemplate: { templateId: string | null; templateName: string; total: number; approved: number; complianceRate: number }[];
    topFailedItems: { name: string; count: number }[];
  }> {
    const q = new URLSearchParams();
    if (params?.days !== undefined) q.set('days', String(params.days));
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    const res = await fetch(apiUrl.build(`/checklist/analytics${q.toString() ? `?${q}` : ''}`), { headers: authHeader() });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar analytics de checklist');
    return json.data;
  },

  async getChecklistMyResources(): Promise<{ vehicles: Array<{ id: string; plate: string; brand: string; model: string }>; drivers: Array<{ id: string; name: string; document?: string; phone?: string }> }> {
    const res = await fetch(apiUrl.build('/checklist/my-resources'), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao carregar recursos');
    const json = await res.json();
    return json.data ?? { vehicles: [], drivers: [] };
  },

  async createChecklistExecution(data: {
    vehicleId: string;
    driverName?: string;
    driverId?: string;
    items: Array<Pick<ChecklistItemResult, 'sectionId' | 'sectionName' | 'name' | 'templateItemId' | 'passed' | 'description'>>;
    notes?: string;
    durationSeconds?: number;
    startLatitude?: number;
    startLongitude?: number;
    endLatitude?: number;
    endLongitude?: number;
  }): Promise<ChecklistExecution> {
    const body: Record<string, unknown> = {
      vehicleId: data.vehicleId,
      items: data.items,
      finishedAt: new Date().toISOString(),
    };
    if (data.driverName !== undefined) body.driverName = data.driverName;
    if (data.driverId !== undefined) body.driverId = data.driverId;
    if (data.notes !== undefined) body.notes = data.notes;
    if (data.durationSeconds !== undefined) body.durationSeconds = data.durationSeconds;
    if (data.startLatitude !== undefined) body.startLatitude = data.startLatitude;
    if (data.startLongitude !== undefined) body.startLongitude = data.startLongitude;
    if (data.endLatitude !== undefined) body.endLatitude = data.endLatitude;
    if (data.endLongitude !== undefined) body.endLongitude = data.endLongitude;
    const res = await fetch(apiUrl.build('/checklist/executions'), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao salvar checklist');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async getChecklistExecution(id: string): Promise<ChecklistExecution | null> {
    try {
      const res = await fetch(apiUrl.build(`/checklist/executions/${id}`), { headers: authHeader() });
      if (!res.ok) return null;
      const json = await res.json();
      if (!json.success || !json.data) return null;
      return json.data as ChecklistExecution;
    } catch {
      return null;
    }
  },

  async createChecklistDraft(vehicleId: string, stepsData?: { items: Array<{ sectionId: string; name: string; passed: boolean | null; description?: string }>; requiredPhotos?: Record<string, string> }): Promise<ChecklistExecution> {
    const res = await fetch(apiUrl.build('/checklist/executions/draft'), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify({ vehicleId, stepsData }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar rascunho');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async updateChecklistDraft(
    id: string,
    data: { stepsData?: { items: unknown[]; requiredPhotos?: Record<string, string> }; durationSeconds?: number; notes?: string }
  ): Promise<ChecklistExecution> {
    const res = await fetch(apiUrl.build(`/checklist/executions/${id}`), {
      method: 'PUT',
      headers: authHeader(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar rascunho');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async completeChecklistExecution(id: string, data?: { signatureFileId?: string; finalNotes?: string }): Promise<ChecklistExecution> {
    const res = await fetch(apiUrl.build(`/checklist/executions/${id}/complete`), {
      method: 'POST',
      headers: authHeader(),
      body: JSON.stringify(data ?? {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao finalizar checklist');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async createMaintenanceFromChecklist(executionId: string): Promise<Maintenance> {
    const res = await fetch(apiUrl.build(`/checklist/executions/${executionId}/create-maintenance`), { method: 'POST', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar ordem de serviço');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as Maintenance;
  },

  async updateChecklistExecutionStepsData(
    executionId: string,
    stepsData: { items: Array<{ sectionId: string; name: string; templateItemId?: string; passed: boolean | null; description?: string; evidenceFileId?: string }>; requiredPhotos?: Record<string, string> }
  ): Promise<ChecklistExecution> {
    const res = await fetch(apiUrl.build(`/checklist/executions/${executionId}/steps-data`), {
      method: 'PATCH',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ stepsData }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar inspeção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async reviewChecklistExecution(
    executionId: string,
    params: {
      action: 'approve' | 'reject';
      notes?: string;
      items?: Array<{ sectionId: string; name: string; passed: boolean | null; description?: string }>;
    }
  ): Promise<ChecklistExecution> {
    const res = await fetch(apiUrl.build(`/checklist/executions/${executionId}/review`), {
      method: 'PATCH',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: params.action, notes: params.notes ?? undefined, items: params.items }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao revisar inspeção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistExecution;
  },

  async listChecklistTemplates(includeInactive = false): Promise<ChecklistTemplate[]> {
    const qs = includeInactive ? '?includeInactive=true' : '';
    const res = await fetch(apiUrl.build(`/checklist-templates${qs}`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar templates');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as ChecklistTemplate[];
  },

  async getChecklistTemplate(id: string): Promise<ChecklistTemplate | null> {
    const res = await fetch(apiUrl.build(`/checklist-templates/${id}`), { headers: authHeader() });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return json.data as ChecklistTemplate;
  },

  async createChecklistTemplate(data: { name: string; description?: string; isActive?: boolean }): Promise<ChecklistTemplate> {
    const res = await fetch(apiUrl.build('/checklist-templates'), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar template');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistTemplate;
  },

  async updateChecklistTemplate(id: string, data: { name?: string; description?: string; isActive?: boolean }): Promise<ChecklistTemplate> {
    const res = await fetch(apiUrl.build(`/checklist-templates/${id}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar template');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistTemplate;
  },

  async deleteChecklistTemplate(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist-templates/${id}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir template');
    }
  },

  async listChecklistTemplateSections(templateId: string): Promise<ChecklistSection[]> {
    const res = await fetch(apiUrl.build(`/checklist-templates/${templateId}/sections`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar seções');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as ChecklistSection[];
  },

  async createChecklistTemplateSection(
    templateId: string,
    data: { name: string; order?: number; responsibleGroupId?: string }
  ): Promise<ChecklistSection> {
    const res = await fetch(apiUrl.build(`/checklist-templates/${templateId}/sections`), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar seção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistSection;
  },

  async updateChecklistTemplateSection(
    sectionId: string,
    data: { name?: string; order?: number; responsibleGroupId?: string | null }
  ): Promise<ChecklistSection> {
    const res = await fetch(apiUrl.build(`/checklist-templates/sections/${sectionId}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar seção');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistSection;
  },

  async deleteChecklistTemplateSection(sectionId: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist-templates/sections/${sectionId}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir seção');
    }
  },

  async createChecklistTemplateItem(
    sectionId: string,
    data: { name: string; order?: number; isRequired?: boolean; requiresPhoto?: boolean }
  ): Promise<ChecklistTemplateItem> {
    const res = await fetch(apiUrl.build(`/checklist-templates/sections/${sectionId}/items`), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar item');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistTemplateItem;
  },

  async updateChecklistTemplateItem(
    itemId: string,
    data: { name?: string; order?: number; isRequired?: boolean; requiresPhoto?: boolean }
  ): Promise<ChecklistTemplateItem> {
    const res = await fetch(apiUrl.build(`/checklist-templates/items/${itemId}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar item');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistTemplateItem;
  },

  async deleteChecklistTemplateItem(itemId: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist-templates/items/${itemId}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir item');
    }
  },

  async listGroups(): Promise<ChecklistGroup[]> {
    const res = await fetch(apiUrl.build('/groups'), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar grupos');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as ChecklistGroup[];
  },

  async getGroup(id: string): Promise<ChecklistGroup | null> {
    const res = await fetch(apiUrl.build(`/groups/${id}`), { headers: authHeader() });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return json.data as ChecklistGroup;
  },

  async createGroup(data: { name: string; type?: string; metadata?: Record<string, unknown> }): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build('/groups'), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar grupo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async updateGroup(id: string, data: { name?: string; type?: string; metadata?: Record<string, unknown> | null }): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build(`/groups/${id}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar grupo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async deleteGroup(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/groups/${id}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir grupo');
    }
  },

  async addVehicleToGroup(groupId: string, vehicleId: string): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build(`/groups/${groupId}/vehicles/${vehicleId}`), { method: 'POST', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao adicionar veículo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async removeVehicleFromGroup(groupId: string, vehicleId: string): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build(`/groups/${groupId}/vehicles/${vehicleId}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao remover veículo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async addDriverToGroup(groupId: string, driverId: string): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build(`/groups/${groupId}/drivers/${driverId}`), { method: 'POST', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao adicionar motorista');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async removeDriverFromGroup(groupId: string, driverId: string): Promise<ChecklistGroup> {
    const res = await fetch(apiUrl.build(`/groups/${groupId}/drivers/${driverId}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao remover motorista');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistGroup;
  },

  async listChecklistAssignments(params?: {
    assignedToId?: string;
    templateId?: string;
    groupId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ items: ChecklistAssignment[]; total: number }> {
    const q = new URLSearchParams();
    if (params?.assignedToId) q.set('assignedToId', params.assignedToId);
    if (params?.templateId) q.set('templateId', params.templateId);
    if (params?.groupId) q.set('groupId', params.groupId);
    if (params?.status) q.set('status', params.status);
    if (params?.limit != null) q.set('limit', String(params.limit));
    if (params?.offset != null) q.set('offset', String(params.offset));
    const qs = q.toString();
    const res = await fetch(apiUrl.build(`/checklist-assignments${qs ? `?${qs}` : ''}`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar designações');
    const json = await res.json();
    if (!json.success) return { items: [], total: 0 };
    return { items: (json.data ?? []) as ChecklistAssignment[], total: json.total ?? json.data?.length ?? 0 };
  },

  async getMyChecklistAssignments(): Promise<ChecklistAssignment[]> {
    const res = await fetch(apiUrl.build('/checklist-assignments/my'), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar minhas designações');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as ChecklistAssignment[];
  },

  async getMyPendingAssignments(): Promise<ChecklistAssignment[]> {
    const res = await fetch(apiUrl.build('/checklist-assignments/my-pending'), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar designações pendentes');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as ChecklistAssignment[];
  },

  async getChecklistAssignment(id: string): Promise<ChecklistAssignment | null> {
    const res = await fetch(apiUrl.build(`/checklist-assignments/${id}`), { headers: authHeader() });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return json.data as ChecklistAssignment;
  },

  async createChecklistAssignment(data: {
    templateId: string;
    assignedToId?: string | null;
    groupId?: string | null;
    dueDate?: string | null;
    recurrenceType?: string;
    recurrenceDays?: number | null;
  }): Promise<ChecklistAssignment> {
    const res = await fetch(apiUrl.build('/checklist-assignments'), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar designação');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistAssignment;
  },

  async updateChecklistAssignment(
    id: string,
    data: { assignedToId?: string | null; groupId?: string | null; dueDate?: string | null; status?: string }
  ): Promise<ChecklistAssignment> {
    const res = await fetch(apiUrl.build(`/checklist-assignments/${id}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar designação');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as ChecklistAssignment;
  },

  async deleteChecklistAssignment(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/checklist-assignments/${id}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir designação');
    }
  },

  async listVehicleDrivers(params?: { vehicleId?: string; driverId?: string }): Promise<VehicleDriver[]> {
    const q = new URLSearchParams();
    if (params?.vehicleId) q.set('vehicleId', params.vehicleId);
    if (params?.driverId) q.set('driverId', params.driverId);
    const qs = q.toString();
    const res = await fetch(apiUrl.build(`/vehicle-drivers${qs ? `?${qs}` : ''}`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar vínculos');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as VehicleDriver[];
  },

  async createVehicleDriver(vehicleId: string, driverId: string): Promise<VehicleDriver> {
    const res = await fetch(apiUrl.build('/vehicle-drivers'), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ vehicleId, driverId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar vínculo');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as VehicleDriver;
  },

  async deleteVehicleDriver(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/vehicle-drivers/${id}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir vínculo');
    }
  },

  async listDrivers(): Promise<Driver[]> {
    const res = await fetch(apiUrl.build('/drivers'), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar motoristas');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as Driver[];
  },

  async getDriver(id: string): Promise<Driver | null> {
    const res = await fetch(apiUrl.build(`/drivers/${id}`), { headers: authHeader() });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return json.data as Driver;
  },

  async createDriver(data: {
    name: string;
    document?: string | null;
    phone?: string | null;
    userId?: string | null;
    state?: string | null;
    city?: string | null;
    region?: string | null;
  }): Promise<Driver> {
    const res = await fetch(apiUrl.build('/drivers'), {
      method: 'POST',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao criar motorista');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as Driver;
  },

  async updateDriver(
    id: string,
    data: {
      name?: string;
      document?: string | null;
      phone?: string | null;
      userId?: string | null;
      state?: string | null;
      city?: string | null;
      region?: string | null;
    }
  ): Promise<Driver> {
    const res = await fetch(apiUrl.build(`/drivers/${id}`), {
      method: 'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao atualizar motorista');
    }
    const json = await res.json();
    if (!json.success || !json.data) throw new Error('Resposta inválida');
    return json.data as Driver;
  },

  async deleteDriver(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/drivers/${id}`), { method: 'DELETE', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao excluir motorista');
    }
  },

  async listNotifications(params?: { isRead?: boolean; type?: string; limit?: number; offset?: number }): Promise<Notification[]> {
    const q = new URLSearchParams();
    if (params?.isRead !== undefined) q.set('isRead', String(params.isRead));
    if (params?.type) q.set('type', params.type);
    if (params?.limit != null) q.set('limit', String(params.limit));
    if (params?.offset != null) q.set('offset', String(params.offset));
    const qs = q.toString();
    const res = await fetch(apiUrl.build(`/notifications${qs ? `?${qs}` : ''}`), { headers: authHeader() });
    if (!res.ok) throw new Error('Erro ao listar notificações');
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data as Notification[];
  },

  async getNotificationsUnreadCount(): Promise<number> {
    const res = await fetch(apiUrl.build('/notifications/unread-count'), { headers: authHeader() });
    if (!res.ok) return 0;
    const json = await res.json();
    return typeof json.data === 'number' ? json.data : (json.count ?? 0);
  },

  async markNotificationRead(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/notifications/${id}/read`), { method: 'PATCH', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao marcar como lida');
    }
  },

  async markAllNotificationsRead(): Promise<void> {
    const res = await fetch(apiUrl.build('/notifications/read-all'), { method: 'PATCH', headers: authHeader() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao marcar todas como lidas');
    }
  },

  async uploadFileForInspection(file: File, vehicleInspectionId: string, label?: string): Promise<{ id: string }> {
    const form = new FormData();
    form.append('file', file);
    form.append('vehicleInspectionId', vehicleInspectionId);
    if (label?.trim()) form.append('label', label.trim());
    const token = getToken();
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(filesApi.upload(), { method: 'POST', headers, body: form });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { message?: string }).message || 'Erro ao enviar arquivo');
    }
    const json = await res.json();
    if (!json.success || !json.data?.id) throw new Error('Resposta inválida');
    return { id: json.data.id };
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

// ─── Fines API ─────────────────────────────────────────────────────────────

export const finesApi = {
  async list(params: {
    vehicleId?: string;
    driverId?: string;
    status?: string;
    from?: string;
    to?: string;
    limit?: number;
  } = {}): Promise<VehicleFine[]> {
    const qs = new URLSearchParams();
    if (params.vehicleId) qs.set('vehicleId', params.vehicleId);
    if (params.driverId) qs.set('driverId', params.driverId);
    if (params.status) qs.set('status', params.status);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    const res = await fetch(`${apiUrl.build('/fines')}?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao listar multas');
    return json.data as VehicleFine[];
  },

  async getSummary(): Promise<{ pendingAmount: number; pendingCount: number; totalAmount: number; totalCount: number }> {
    const res = await fetch(apiUrl.build('/fines/summary'), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar resumo de multas');
    return json.data;
  },

  async create(data: VehicleFineFormData): Promise<VehicleFine> {
    const res = await fetch(apiUrl.build('/fines'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao criar multa');
    return json.data as VehicleFine;
  },

  async update(id: string, data: Partial<VehicleFineFormData>): Promise<VehicleFine> {
    const res = await fetch(apiUrl.build(`/fines/${id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao atualizar multa');
    return json.data as VehicleFine;
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/fines/${id}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao excluir multa');
  },
};

// ─── Routes API ─────────────────────────────────────────────────────────────

export const routesApi = {
  async list(params: {
    vehicleId?: string;
    driverId?: string;
    status?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ data: Route[]; total: number; page: number; limit: number }> {
    const qs = new URLSearchParams();
    if (params.vehicleId) qs.set('vehicleId', params.vehicleId);
    if (params.driverId) qs.set('driverId', params.driverId);
    if (params.status) qs.set('status', params.status);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    if (params.page !== undefined) qs.set('page', String(params.page));
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    const res = await fetch(`${apiUrl.build('/routes')}?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao listar rotas');
    return { data: json.data, total: json.total, page: json.page, limit: json.limit };
  },

  async get(id: string): Promise<Route> {
    const res = await fetch(apiUrl.build(`/routes/${id}`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar rota');
    return json.data as Route;
  },

  async create(data: RouteFormData): Promise<Route> {
    const res = await fetch(apiUrl.build('/routes'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao criar rota');
    return json.data as Route;
  },

  async update(id: string, data: Partial<RouteFormData>): Promise<Route> {
    const res = await fetch(apiUrl.build(`/routes/${id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao atualizar rota');
    return json.data as Route;
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/routes/${id}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao excluir rota');
  },

  async addStop(routeId: string, stop: {
    sequence: number;
    clientName: string;
    address: string;
    lat?: number;
    lng?: number;
    plannedArrival?: string;
    notes?: string;
  }): Promise<RouteStop> {
    const res = await fetch(apiUrl.build(`/routes/${routeId}/stops`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(stop),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao adicionar parada');
    return json.data as RouteStop;
  },

  async updateStop(routeId: string, stopId: string, data: Partial<RouteStop>): Promise<RouteStop> {
    const res = await fetch(apiUrl.build(`/routes/${routeId}/stops/${stopId}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao atualizar parada');
    return json.data as RouteStop;
  },

  async deleteStop(routeId: string, stopId: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/routes/${routeId}/stops/${stopId}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao remover parada');
  },

  async reorderStops(routeId: string, order: { id: string; sequence: number }[]): Promise<void> {
    const res = await fetch(apiUrl.build(`/routes/${routeId}/stops/reorder`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ order }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao reordenar paradas');
  },

  async optimizeRoute(id: string): Promise<Route> {
    const res = await fetch(apiUrl.build(`/routes/${id}/optimize`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao otimizar rota');
    return json.data as Route;
  },

  async geocodeStops(id: string): Promise<{ geocoded: number; failed: number }> {
    const res = await fetch(apiUrl.build(`/routes/${id}/geocode-stops`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao geocodificar paradas');
    return json.data as { geocoded: number; failed: number };
  },

  async getNavigation(id: string): Promise<RouteNavigationData> {
    const res = await fetch(apiUrl.build(`/routes/${id}/navigation`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar navegação');
    return json.data as RouteNavigationData;
  },

  async shareRoute(id: string): Promise<RouteShareData> {
    const res = await fetch(apiUrl.build(`/routes/${id}/share`), {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao compartilhar rota');
    return json.data as RouteShareData;
  },

  async unshareRoute(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/routes/${id}/share`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao revogar compartilhamento');
  },

  async getPublicRoute(token: string): Promise<Route> {
    const res = await fetch(apiUrl.build(`/routes/public/${token}`));
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Link inválido ou expirado');
    return json.data as Route;
  },

  async getVehiclePosition(id: string): Promise<RouteVehiclePosition | null> {
    const res = await fetch(apiUrl.build(`/routes/${id}/vehicle-position`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar posição');
    return json.data as RouteVehiclePosition | null;
  },

  async getGeometry(id: string): Promise<{ geometry: [number, number][]; legGeometries: [number, number][][] }> {
    const res = await fetch(apiUrl.build(`/routes/${id}/geometry`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (!res.ok) return { geometry: [], legGeometries: [] };
    return res.json() as Promise<{ geometry: [number, number][]; legGeometries: [number, number][][] }>;
  },

  async aiPreview(data: AIRoutePreviewRequest): Promise<AIRoutePreviewResult> {
    const res = await fetch(apiUrl.build('/api/routes/ai-preview'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao gerar preview de rota com IA');
    return json.data as AIRoutePreviewResult;
  },
};

export const tyresApi = {
  async list(params: {
    vehicleId?: string;
    status?: TyreStatus;
    position?: TyrePosition;
    page?: number;
    limit?: number;
  } = {}): Promise<{ data: Tyre[]; total: number }> {
    const qs = new URLSearchParams();
    if (params.vehicleId) qs.set('vehicleId', params.vehicleId);
    if (params.status) qs.set('status', params.status);
    if (params.position) qs.set('position', params.position);
    if (params.page !== undefined) qs.set('page', String(params.page));
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    const res = await fetch(`${apiUrl.build('/tyres')}?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao listar pneus');
    return { data: json.data, total: json.total };
  },

  async get(id: string): Promise<Tyre> {
    const res = await fetch(apiUrl.build(`/tyres/${id}`), {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar pneu');
    return json.data as Tyre;
  },

  async create(data: TyreFormData): Promise<Tyre> {
    const res = await fetch(apiUrl.build('/tyres'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao criar pneu');
    return json.data as Tyre;
  },

  async update(id: string, data: Partial<TyreFormData> & { status?: TyreStatus; mileageAtRetire?: number; retiredReason?: string; treadDepthMm?: number }): Promise<Tyre> {
    const res = await fetch(apiUrl.build(`/tyres/${id}`), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(data),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao atualizar pneu');
    return json.data as Tyre;
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(apiUrl.build(`/tyres/${id}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao excluir pneu');
  },

  async install(id: string, params: { vehicleId: string; position: TyrePosition; mileageNow: number }): Promise<Tyre> {
    const res = await fetch(apiUrl.build(`/tyres/${id}/install`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao instalar pneu');
    return json.data as Tyre;
  },

  async rotate(id: string, params: { toPosition: TyrePosition; mileageNow: number; notes?: string }): Promise<TyreRotation> {
    const res = await fetch(apiUrl.build(`/tyres/${id}/rotate`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao registrar rotação');
    return json.data as TyreRotation;
  },

  async retire(id: string, params: { mileageNow: number; reason: string }): Promise<Tyre> {
    const res = await fetch(apiUrl.build(`/tyres/${id}/retire`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify(params),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao aposentar pneu');
    return json.data as Tyre;
  },

  async getDashboard(vehicleId?: string): Promise<TyreDashboardKpis> {
    const qs = vehicleId ? `?vehicleId=${vehicleId}` : '';
    const res = await fetch(`${apiUrl.build('/tyres/dashboard')}${qs}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar KPIs de pneus');
    return json.data as TyreDashboardKpis;
  },

  async getNeedingReplacement(vehicleId?: string): Promise<Tyre[]> {
    const qs = vehicleId ? `?vehicleId=${vehicleId}` : '';
    const res = await fetch(`${apiUrl.build('/tyres/needs-replacement')}${qs}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao buscar pneus a substituir');
    return json.data as Tyre[];
  },

  async listRotations(params: { tyreId?: string; vehicleId?: string } = {}): Promise<TyreRotation[]> {
    const qs = new URLSearchParams();
    if (params.tyreId) qs.set('tyreId', params.tyreId);
    if (params.vehicleId) qs.set('vehicleId', params.vehicleId);
    const res = await fetch(`${apiUrl.build('/tyres/rotations')}?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao listar rotações');
    return json.data as TyreRotation[];
  },

  async generateAlerts(): Promise<{ created: number }> {
    const res = await fetch(apiUrl.build('/tyres/generate-alerts'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.message || 'Erro ao gerar alertas');
    return json.data as { created: number };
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
