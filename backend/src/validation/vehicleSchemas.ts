import { z } from 'zod';

// Enums
const maintenanceTypeEnum = z.enum(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER']);
const maintenanceStatusEnum = z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
const itemTypeEnum = z.enum(['part', 'service']);
const warrantyTypeEnum = z.enum(['service', 'part']);

// Schema para criar veículo
export const CreateVehicleSchema = z.object({
  plate: z.string().min(7).max(8).regex(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$|^[A-Z]{3}[0-9]{4}$/, {
    message: 'Placa inválida. Use formato ABC1234 ou ABC1D23'
  }),
  brand: z.string().min(2).max(50),
  model: z.string().min(2).max(100),
  year: z.number().int().min(1900).max(new Date().getFullYear() + 1),
  color: z.string().max(50).optional(),
  chassisNumber: z.string().max(50).optional(),
  renavam: z.string().max(11).optional(),
  fuelType: z.string().max(20).optional(),
  currentMileage: z.coerce.number().nonnegative().optional(),
  departmentId: z.string().uuid().optional(),
  notes: z.string().max(1000).optional(),
});

// Schema para atualizar veículo
export const UpdateVehicleSchema = z.object({
  plate: z.string().min(7).max(8).regex(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$|^[A-Z]{3}[0-9]{4}$/).optional(),
  brand: z.string().min(2).max(50).optional(),
  model: z.string().min(2).max(100).optional(),
  year: z.number().int().min(1900).max(new Date().getFullYear() + 1).optional(),
  color: z.string().max(50).optional(),
  chassisNumber: z.string().max(50).optional(),
  renavam: z.string().max(11).optional(),
  fuelType: z.string().max(20).optional(),
  currentMileage: z.coerce.number().nonnegative().optional(),
  departmentId: z.string().uuid().optional().nullable(),
  isActive: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

// Schema para atualizar quilometragem
export const UpdateMileageSchema = z.object({
  mileage: z.coerce.number().nonnegative(),
  updateDate: z.coerce.date().optional(),
});

// Schema para item de manutenção
export const MaintenanceItemSchema = z.object({
  itemType: itemTypeEnum,
  name: z.string().min(1).max(200),
  description: z.string().max(500).optional(),
  quantity: z.coerce.number().positive().default(1),
  unitPrice: z.coerce.number().nonnegative(),
  partNumber: z.string().max(100).optional(),
  brand: z.string().max(50).optional(),
  warrantyDays: z.number().int().nonnegative().optional(),
});

// Schema para criar manutenção
export const CreateMaintenanceSchema = z.object({
  vehicleId: z.string().uuid(),
  maintenanceType: maintenanceTypeEnum,
  scheduledDate: z.coerce.date().optional(),
  startDate: z.coerce.date().optional(),
  completedDate: z.coerce.date().optional(),
  status: maintenanceStatusEnum.optional(),
  mileageAtService: z.coerce.number().nonnegative().optional(),
  serviceProvider: z.string().max(200).optional(),
  serviceProviderCnpj: z.string().refine((val) => {
    if (!val) return true;
    const digitsOnly = val.replace(/[^\d]/g, '');
    return digitsOnly.length === 14;
  }, 'CNPJ deve ter 14 dígitos').optional(),
  totalCost: z.coerce.number().nonnegative(),
  laborCost: z.coerce.number().nonnegative().optional(),
  partsCost: z.coerce.number().nonnegative().optional(),
  description: z.string().max(2000).optional(),
  notes: z.string().max(1000).optional(),
  items: z.array(MaintenanceItemSchema).optional(),
});

// Schema para atualizar manutenção
export const UpdateMaintenanceSchema = z.object({
  maintenanceType: maintenanceTypeEnum.optional(),
  status: maintenanceStatusEnum.optional(),
  scheduledDate: z.coerce.date().optional().nullable(),
  startDate: z.coerce.date().optional().nullable(),
  completedDate: z.coerce.date().optional().nullable(),
  mileageAtService: z.coerce.number().nonnegative().optional(),
  serviceProvider: z.string().max(200).optional().nullable(),
  serviceProviderCnpj: z.string().refine((val) => {
    if (!val) return true;
    const digitsOnly = val.replace(/[^\d]/g, '');
    return digitsOnly.length === 14;
  }, 'CNPJ deve ter 14 dígitos').optional().nullable(),
  totalCost: z.coerce.number().nonnegative().optional(),
  laborCost: z.coerce.number().nonnegative().optional().nullable(),
  partsCost: z.coerce.number().nonnegative().optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

// Schema para criar garantia
export const CreateWarrantySchema = z.object({
  maintenanceId: z.string().uuid(),
  itemId: z.string().uuid().optional(),
  warrantyType: warrantyTypeEnum,
  description: z.string().max(500).optional(),
  startDate: z.coerce.date(),
  warrantyDays: z.number().int().positive(),
  notes: z.string().max(1000).optional(),
});

// Schema para atualizar garantia
export const UpdateWarrantySchema = z.object({
  warrantyType: warrantyTypeEnum.optional(),
  description: z.string().max(500).optional().nullable(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  warrantyDays: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().max(1000).optional().nullable(),
});

// Schema para listar veículos
export const ListVehiclesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().max(100).optional(),
  departmentId: z.string().uuid().optional(),
  isActive: z.coerce.boolean().optional(),
  sortBy: z.enum(['plate', 'brand', 'model', 'year', 'currentMileage', 'createdAt']).default('plate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

// Schema para listar manutenções
export const ListMaintenancesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  vehicleId: z.string().uuid().optional(),
  maintenanceType: maintenanceTypeEnum.optional(),
  status: maintenanceStatusEnum.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  sortBy: z.enum(['scheduledDate', 'completedDate', 'totalCost', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Schema para histórico de manutenção de um veículo
export const VehicleMaintenanceHistorySchema = z.object({
  vehicleId: z.string().uuid(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// Tipos TypeScript derivados dos schemas
export type CreateVehicleInput = z.infer<typeof CreateVehicleSchema>;
export type UpdateVehicleInput = z.infer<typeof UpdateVehicleSchema>;
export type UpdateMileageInput = z.infer<typeof UpdateMileageSchema>;
export type CreateMaintenanceInput = z.infer<typeof CreateMaintenanceSchema>;
export type UpdateMaintenanceInput = z.infer<typeof UpdateMaintenanceSchema>;
export type CreateWarrantyInput = z.infer<typeof CreateWarrantySchema>;
export type UpdateWarrantyInput = z.infer<typeof UpdateWarrantySchema>;
export type ListVehiclesInput = z.infer<typeof ListVehiclesSchema>;
export type ListMaintenancesInput = z.infer<typeof ListMaintenancesSchema>;
export type VehicleMaintenanceHistoryInput = z.infer<typeof VehicleMaintenanceHistorySchema>;
export type MaintenanceItemInput = z.infer<typeof MaintenanceItemSchema>;

