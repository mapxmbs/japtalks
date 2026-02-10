import { getToken } from '@japhub/shared';
import { apiUrl } from '@japhub/shared';
import type { Vehicle, Maintenance, MaintenanceFormData } from '../types/vehicle';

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
    chassis: raw.chassisNumber ?? undefined,
    currentMileage: toNum(raw.currentMileage),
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

export const vehicleApi = {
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
    const body = {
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
        warrantyDays: p.warrantyMonths ?? undefined,
      })),
    };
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
};
