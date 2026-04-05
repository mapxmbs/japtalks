import { z } from 'zod';

// Enums
const maintenanceTypeEnum = z.enum(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'OTHER']);
const maintenanceStatusEnum = z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
const itemTypeEnum = z.enum(['part', 'service']);
const warrantyTypeEnum = z.enum(['service', 'part']);

// Schema para criar veículo
export const CreateVehicleSchema = z.object({
  plate: z.string()
    .min(7, 'Placa deve ter no mínimo 7 caracteres')
    .max(8, 'Placa deve ter no máximo 8 caracteres')
    .regex(/^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$|^[A-Z]{3}[0-9]{4}$/, {
      message: 'Placa inválida. Use formato ABC1234 ou ABC1D23'
    })
    .transform((val) => val.toUpperCase().replace(/\s/g, '')),
  brand: z.string()
    .min(2, 'Marca deve ter no mínimo 2 caracteres')
    .max(50, 'Marca deve ter no máximo 50 caracteres')
    .trim(),
  model: z.string()
    .min(2, 'Modelo deve ter no mínimo 2 caracteres')
    .max(100, 'Modelo deve ter no máximo 100 caracteres')
    .trim(),
  year: z.number()
    .int('Ano deve ser um número inteiro')
    .min(1900, 'Ano deve ser maior ou igual a 1900')
    .max(new Date().getFullYear() + 1, `Ano não pode ser maior que ${new Date().getFullYear() + 1}`),
  color: z.string().max(50, 'Cor deve ter no máximo 50 caracteres').trim().optional(),
  chassisNumber: z.string()
    .max(50, 'Número do chassi deve ter no máximo 50 caracteres')
    .regex(/^[A-HJ-NPR-Z0-9]{17}$/, 'Chassi inválido (deve ter 17 caracteres alfanuméricos)')
    .optional()
    .or(z.literal('')),
  renavam: z.string()
    .max(11, 'RENAVAM deve ter no máximo 11 caracteres')
    .regex(/^\d{9,11}$/, 'RENAVAM deve conter apenas números (9 a 11 dígitos)')
    .optional()
    .or(z.literal('')),
  fuelType: z.enum(['gasolina', 'diesel', 'flex', 'elétrico', 'híbrido', 'GNV', 'etanol'], {
    errorMap: () => ({ message: 'Tipo de combustível inválido' })
  }).optional(),
  currentMileage: z.coerce.number()
    .nonnegative('Quilometragem não pode ser negativa')
    .max(9999999.99, 'Quilometragem muito alta')
    .optional(),
  departmentId: z.string().uuid('ID de departamento inválido').optional(),
  notes: z.string().max(1000, 'Observações devem ter no máximo 1000 caracteres').trim().optional(),
  isActive: z.boolean().optional(),
  inMaintenance: z.boolean().optional(),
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
  inMaintenance: z.boolean().optional(),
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
  name: z.string()
    .min(1, 'Nome do item é obrigatório')
    .max(200, 'Nome do item deve ter no máximo 200 caracteres')
    .trim(),
  description: z.string()
    .max(500, 'Descrição deve ter no máximo 500 caracteres')
    .trim()
    .optional(),
  quantity: z.coerce.number()
    .positive('Quantidade deve ser maior que zero')
    .max(9999, 'Quantidade muito alta')
    .default(1),
  unitPrice: z.coerce.number()
    .nonnegative('Preço unitário não pode ser negativo')
    .max(999999999999.99, 'Preço muito alto'),
  partNumber: z.string()
    .max(100, 'Número da peça deve ter no máximo 100 caracteres')
    .trim()
    .optional(),
  brand: z.string()
    .max(50, 'Marca deve ter no máximo 50 caracteres')
    .trim()
    .optional(),
  warrantyDays: z.number()
    .int('Dias de garantia devem ser um número inteiro')
    .nonnegative('Dias de garantia não podem ser negativos')
    .max(3650, 'Garantia não pode exceder 10 anos')
    .optional(),
});

// Schema para criar manutenção
export const CreateMaintenanceSchema = z.object({
  vehicleId: z.string().uuid('ID de veículo inválido'),
  maintenanceType: maintenanceTypeEnum,
  scheduledDate: z.coerce.date()
    .max(new Date(new Date().getFullYear() + 1, 11, 31), 'Data agendada não pode ser muito no futuro')
    .optional(),
  startDate: z.coerce.date()
    .max(new Date(new Date().getFullYear() + 1, 11, 31), 'Data de início não pode ser muito no futuro')
    .optional(),
  completedDate: z.coerce.date()
    .max(new Date(), 'Data de conclusão não pode ser no futuro')
    .max(new Date(new Date().getFullYear() + 1, 11, 31), 'Data de conclusão não pode ser muito no futuro')
    .optional(),
  status: maintenanceStatusEnum.optional(),
  mileageAtService: z.coerce.number()
    .nonnegative('Quilometragem não pode ser negativa')
    .max(9999999.99, 'Quilometragem muito alta')
    .optional(),
  serviceProvider: z.string()
    .max(200, 'Nome do prestador deve ter no máximo 200 caracteres')
    .trim()
    .optional(),
  serviceProviderCnpj: z.string()
    .refine((val) => {
      if (!val) return true;
      const digitsOnly = val.replace(/[^\d]/g, '');
      return digitsOnly.length === 14;
    }, 'CNPJ deve ter 14 dígitos')
    .optional(),
  totalCost: z.coerce.number()
    .nonnegative('Custo total não pode ser negativo')
    .max(999999999999.99, 'Custo muito alto'),
  laborCost: z.coerce.number()
    .nonnegative('Custo de mão de obra não pode ser negativo')
    .max(999999999999.99, 'Custo muito alto')
    .optional(),
  partsCost: z.coerce.number()
    .nonnegative('Custo de peças não pode ser negativo')
    .max(999999999999.99, 'Custo muito alto')
    .optional(),
  description: z.string()
    .max(2000, 'Descrição deve ter no máximo 2000 caracteres')
    .trim()
    .optional(),
  notes: z.string()
    .max(1000, 'Observações devem ter no máximo 1000 caracteres')
    .trim()
    .optional(),
  inspectionId: z.string().uuid().optional(), // Preenchido quando criado a partir da OS do checklist
  source: z.enum(['MANUAL', 'CHECKLIST']).default('MANUAL'), // Origem da manutenção
  approvalStatus: z.enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED']).optional(),
  items: z.array(MaintenanceItemSchema)
    .max(100, 'Máximo de 100 itens por manutenção')
    .optional(),
  warrantyDays: z.number()
    .int('Dias de garantia devem ser um número inteiro')
    .nonnegative('Dias de garantia não podem ser negativos')
    .max(3650, 'Garantia não pode exceder 10 anos')
    .optional(), // Garantia de serviço em dias
}).refine((data) => {
  // Validar que completedDate não é anterior a startDate
  if (data.completedDate && data.startDate && data.completedDate < data.startDate) {
    return false;
  }
  return true;
}, {
  message: 'Data de conclusão não pode ser anterior à data de início',
  path: ['completedDate'],
}).refine((data) => {
  // Validar que totalCost é consistente com laborCost + partsCost
  if (data.laborCost !== undefined && data.partsCost !== undefined) {
    const expectedTotal = Number(data.laborCost) + Number(data.partsCost);
    const tolerance = 0.01; // Tolerância para arredondamento
    if (Math.abs(Number(data.totalCost) - expectedTotal) > tolerance) {
      return false;
    }
  }
  return true;
}, {
  message: 'Custo total deve ser igual à soma de mão de obra e peças',
  path: ['totalCost'],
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
  limit: z.coerce.number().int().positive().max(500).default(20),
  search: z.string().max(100).optional(),
  departmentId: z.string().uuid().optional(),
  groupId: z.string().uuid().optional(),
  isActive: z.preprocess((val) => {
    if (val === 'true' || val === true) return true;
    if (val === 'false' || val === false) return false;
    return undefined;
  }, z.boolean().optional()),
  sortBy: z.enum(['plate', 'brand', 'model', 'year', 'currentMileage', 'createdAt']).default('plate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

// Schema para listar manutenções
export const ListMaintenancesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(500).default(20),
  vehicleId: z.string().uuid().optional(),
  maintenanceType: maintenanceTypeEnum.optional(),
  status: maintenanceStatusEnum.optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  search: z.string().max(100).optional(),
  sortBy: z.enum(['scheduledDate', 'completedDate', 'totalCost', 'createdAt']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  sourceType: z.enum(['registered', 'requested']).optional(), // registered = não veio do checklist; requested = ordem de serviço
});

// Schema para histórico de manutenção de um veículo
export const VehicleMaintenanceHistorySchema = z.object({
  vehicleId: z.string().uuid(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// Normaliza string YYYY-MM-DD (ou ISO com data) para meio-dia UTC para evitar mudança de dia ao exibir em outros fusos
function parseDateOnlyToNoonUTC(val: unknown): unknown {
  if (typeof val === 'string') {
    const dateOnly = val.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
      const parts = dateOnly.split('-').map(Number);
      const y = parts[0], m = parts[1], d = parts[2];
      if (y !== undefined && m !== undefined && d !== undefined) {
        return new Date(Date.UTC(y, m - 1, d, 12, 0, 0, 0));
      }
    }
  }
  return val;
}

// Schema para criar entrada de combustível
export const CreateFuelEntrySchema = z.object({
  vehicleId: z.string().uuid('ID de veículo inválido'),
  refuelDate: z.preprocess(
    parseDateOnlyToNoonUTC,
    z.coerce.date()
      .max(new Date(), 'Data de abastecimento não pode ser no futuro')
      .min(new Date(new Date().getFullYear() - 1, 0, 1), 'Data muito antiga'),
  ),
  liters: z.coerce.number()
    .positive('Litros devem ser maiores que zero')
    .max(10000, 'Quantidade de litros muito alta'),
  amount: z.coerce.number()
    .nonnegative('Valor não pode ser negativo')
    .max(999999.99, 'Valor muito alto'),
  stationName: z.string()
    .max(200, 'Nome do posto deve ter no máximo 200 caracteres')
    .trim()
    .optional(),
  veloeCardId: z.string()
    .max(100, 'ID do cartão Veloe deve ter no máximo 100 caracteres')
    .trim()
    .optional(),
  odometerKm: z.coerce.number()
    .nonnegative('Quilometragem não pode ser negativa')
    .max(9999999.99, 'Quilometragem muito alta')
    .optional(),
}).refine((data) => {
  // Validar que o valor por litro é razoável (entre R$ 0,50 e R$ 30)
  if (data.liters > 0 && data.amount >= 0) {
    const pricePerLiter = data.amount / data.liters;
    if (pricePerLiter < 0.5 || pricePerLiter > 30) {
      return false;
    }
  }
  return true;
}, {
  message: 'Preço por litro deve estar entre R$ 0,50 e R$ 30,00',
  path: ['amount'],
});

// Schema para listar entradas de combustível
export const ListFuelEntriesSchema = z.object({
  vehicleId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  source: z.enum(['manual', 'veloe']).optional(),
  limit: z.coerce.number().int().positive().max(500).default(100),
  page: z.coerce.number().int().positive().default(1),
});

// Schema para criar plano preventivo
export const CreatePreventivePlanSchema = z
  .object({
    vehicleId: z.string().uuid(),
    serviceId: z.string().uuid().optional().nullable(),
    description: z.string().max(500).optional(),
    intervalKm: z.coerce.number().positive().optional(),
    intervalMonths: z.coerce.number().int().positive().optional(),
    lastKm: z.coerce.number().nonnegative().optional(),
    lastDate: z.coerce.date().optional(),
    nextDueKm: z.coerce.number().nonnegative().optional(),
    nextDueDate: z.coerce.date().optional(),
  })
  .refine((d) => (d.description != null && d.description.trim().length > 0) || !!d.serviceId, {
    message: 'Informe o serviço ou a descrição',
  });

// Schema para atualizar plano preventivo
export const UpdatePreventivePlanSchema = z.object({
  serviceId: z.string().uuid().optional().nullable(),
  description: z.string().min(1).max(500).optional(),
  intervalKm: z.coerce.number().positive().optional().nullable(),
  intervalMonths: z.coerce.number().int().positive().optional().nullable(),
  lastKm: z.coerce.number().nonnegative().optional().nullable(),
  lastDate: z.coerce.date().optional().nullable(),
  nextDueKm: z.coerce.number().nonnegative().optional().nullable(),
  nextDueDate: z.coerce.date().optional().nullable(),
  isActive: z.boolean().optional(),
});

// Catálogo de serviços preventivos
export const CreatePreventiveServiceSchema = z.object({
  name: z.string().min(1).max(200).transform((s) => s.trim()),
});

// Regras gerais preventivas
export const CreatePreventiveRuleSchema = z.object({
  serviceId: z.string().uuid(),
  intervalKm: z.coerce.number().positive().optional().nullable(),
  intervalMonths: z.coerce.number().int().positive().optional().nullable(),
});

export const UpdatePreventiveRuleSchema = z.object({
  serviceId: z.string().uuid().optional(),
  intervalKm: z.coerce.number().positive().optional().nullable(),
  intervalMonths: z.coerce.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const ApplyPreventiveRuleSchema = z.object({
  vehicleIds: z.array(z.string().uuid()).optional(),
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
export type CreateFuelEntryInput = z.infer<typeof CreateFuelEntrySchema>;
export type ListFuelEntriesInput = z.infer<typeof ListFuelEntriesSchema>;
export type CreatePreventivePlanInput = z.infer<typeof CreatePreventivePlanSchema>;
export type UpdatePreventivePlanInput = z.infer<typeof UpdatePreventivePlanSchema>;
export type CreatePreventiveServiceInput = z.infer<typeof CreatePreventiveServiceSchema>;
export type CreatePreventiveRuleInput = z.infer<typeof CreatePreventiveRuleSchema>;
export type UpdatePreventiveRuleInput = z.infer<typeof UpdatePreventiveRuleSchema>;
export type ApplyPreventiveRuleInput = z.infer<typeof ApplyPreventiveRuleSchema>;

