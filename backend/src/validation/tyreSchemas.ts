import { z } from 'zod';

const TyrePositionEnum = z.enum([
  'FRONT_LEFT',
  'FRONT_RIGHT',
  'REAR_LEFT',
  'REAR_RIGHT',
  'REAR_LEFT_OUTER',
  'REAR_LEFT_INNER',
  'REAR_RIGHT_OUTER',
  'REAR_RIGHT_INNER',
  'SPARE',
  'STOCK',
]);

const TyreStatusEnum = z.enum(['ACTIVE', 'WORN', 'RETIRED', 'STOCK']);

export const CreateTyreSchema = z.object({
  vehicleId: z.string().uuid().optional(),
  position: TyrePositionEnum.optional(),
  brand: z.string().min(1).max(100),
  model: z.string().min(1).max(100),
  size: z.string().min(1).max(30),
  dotCode: z.string().max(20).optional(),
  purchaseDate: z.string().datetime({ offset: true }).optional(),
  purchaseCost: z.coerce.number().nonnegative().optional(),
  mileageAtInstall: z.coerce.number().nonnegative().optional(),
  kmAlertThreshold: z.coerce.number().int().positive().optional(),
  treadDepthMm: z.coerce.number().nonnegative().optional(),
  notes: z.string().max(1000).optional(),
});

export const UpdateTyreSchema = CreateTyreSchema.partial().extend({
  status: TyreStatusEnum.optional(),
  mileageAtRetire: z.coerce.number().nonnegative().optional(),
  retiredReason: z.string().max(500).optional(),
  treadDepthMm: z.coerce.number().nonnegative().optional(),
});

const InstallablePositionEnum = TyrePositionEnum.exclude(['STOCK']);

export const InstallTyreSchema = z.object({
  vehicleId: z.string().uuid(),
  position: InstallablePositionEnum,
  mileageNow: z.coerce.number().nonnegative(),
});

export const RotateTyreSchema = z.object({
  toPosition: InstallablePositionEnum,
  mileageNow: z.coerce.number().nonnegative(),
  notes: z.string().max(1000).optional(),
});

export const RetireTyreSchema = z.object({
  mileageNow: z.coerce.number().nonnegative(),
  reason: z.string().min(1).max(500),
});

export const ListTyresSchema = z.object({
  vehicleId: z.string().uuid().optional(),
  status: TyreStatusEnum.optional(),
  position: TyrePositionEnum.optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const ListRotationsSchema = z.object({
  tyreId: z.string().uuid().optional(),
  vehicleId: z.string().uuid().optional(),
});

export type TyrePositionValue = z.infer<typeof TyrePositionEnum>;
export type TyreStatusValue = z.infer<typeof TyreStatusEnum>;
export type CreateTyreInput = z.infer<typeof CreateTyreSchema>;
export type UpdateTyreInput = z.infer<typeof UpdateTyreSchema>;
export type InstallTyreInput = z.infer<typeof InstallTyreSchema>;
export type RotateTyreInput = z.infer<typeof RotateTyreSchema>;
export type RetireTyreInput = z.infer<typeof RetireTyreSchema>;
export type ListTyresInput = z.infer<typeof ListTyresSchema>;
