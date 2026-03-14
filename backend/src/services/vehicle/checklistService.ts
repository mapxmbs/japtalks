import { prisma } from '../../lib/prisma';
import { MaintenanceService } from './maintenanceService';
import { CreateMaintenanceInput } from '../../validation/vehicleSchemas';
import { Prisma } from '@prisma/client';
import { reverseGeocode } from '../../utils/geocoding';

export type StepsData = {
  items: Array<{
    id?: string;
    sectionId: string;
    sectionName?: string;
    name: string;
    templateItemId?: string;
    passed: boolean | null;
    description?: string;
    evidenceFileId?: string;
  }>;
  requiredPhotos?: Record<string, string>;
};

export type InspectionTypeValue = 'PERIODIC' | 'PRE_DELIVERY' | 'POST_DELIVERY';

function calculateScore(items: StepsData['items']): number {
  if (items.length === 0) return 0;
  const passed = items.filter((i) => i.passed === true).length;
  return Math.round((passed / items.length) * 100);
}

export class ChecklistService {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static get prismaChecklist(): any {
    return prisma;
  }

  static async listSections() {
    try {
      const sections = await this.prismaChecklist.checklistSection.findMany({
        orderBy: { order: 'asc' },
        include: { items: { orderBy: { createdAt: 'asc' } } },
      });
      return sections.map((s: { id: string; name: string; order: number; isDefault: boolean; items: Array<{ id: string; sectionId: string; name: string; requiresPhoto: boolean; isDefault: boolean }> }) => ({
        id: s.id,
        name: s.name,
        order: s.order,
        isDefault: s.isDefault,
        items: s.items.map((i: { id: string; sectionId: string; name: string; requiresPhoto: boolean; isDefault: boolean }) => ({
          id: i.id,
          sectionId: i.sectionId,
          name: i.name,
          requiresPhoto: i.requiresPhoto,
          isDefault: i.isDefault,
        })),
      }));
    } catch (error: any) {
      // Compatibilidade com bancos legados sem colunas novas (ex.: checklist_sections.template_id).
      if (error?.code === 'P2022' || error?.code === 'P2021') {
        const sections = await prisma.$queryRawUnsafe<Array<{ id: string; name: string; "order": number; is_default: boolean }>>(
          'SELECT id::text AS id, name, "order", is_default FROM checklist_sections ORDER BY "order" ASC'
        );
        const items = await prisma.$queryRawUnsafe<Array<{ id: string; section_id: string; name: string; requires_photo: boolean; is_default: boolean }>>(
          'SELECT id::text AS id, section_id::text AS section_id, name, requires_photo, is_default FROM checklist_template_items ORDER BY created_at ASC'
        );
        const itemsBySection = new Map<string, Array<{ id: string; sectionId: string; name: string; requiresPhoto: boolean; isDefault: boolean }>>();
        for (const item of items) {
          const current = itemsBySection.get(item.section_id) ?? [];
          current.push({
            id: item.id,
            sectionId: item.section_id,
            name: item.name,
            requiresPhoto: Boolean(item.requires_photo),
            isDefault: Boolean(item.is_default),
          });
          itemsBySection.set(item.section_id, current);
        }
        return sections.map((section) => ({
          id: section.id,
          name: section.name,
          order: Number(section.order ?? 0),
          isDefault: Boolean(section.is_default),
          items: itemsBySection.get(section.id) ?? [],
        }));
      }
      throw error;
    }
  }

  static async createSection(name: string) {
    const count = await this.prismaChecklist.checklistSection.count();
    const section = await this.prismaChecklist.checklistSection.create({
      data: { name, order: count, isDefault: false },
    });
    return { id: section.id, name: section.name, order: section.order, isDefault: section.isDefault, items: [] };
  }

  static async createSectionItem(sectionId: string, name: string) {
    const item = await this.prismaChecklist.checklistTemplateItem.create({
      data: { sectionId, name, requiresPhoto: false, isDefault: false },
    });
    return {
      id: item.id,
      sectionId: item.sectionId,
      name: item.name,
      requiresPhoto: item.requiresPhoto,
      isDefault: item.isDefault,
    };
  }

  static async deleteSectionItem(itemId: string) {
    await this.prismaChecklist.checklistTemplateItem.delete({ where: { id: itemId } });
  }

  static async deleteSection(sectionId: string) {
    await this.prismaChecklist.checklistSection.delete({ where: { id: sectionId } });
  }

  static async listExecutions(params: {
    vehicleId?: string;
    limit?: number;
    inspectionType?: InspectionTypeValue;
    templateId?: string;
    reviewStatus?: string;
    from?: string;
    to?: string;
    performedByUserId?: string;
  }) {
    const limit = Math.min(params.limit ?? 50, 200);
    const where: any = {};
    if (params.vehicleId) where.vehicleId = params.vehicleId;
    if (params.reviewStatus) where.reviewStatus = params.reviewStatus;
    if (params.templateId) where.templateId = params.templateId;
    if (params.performedByUserId) where.userId = params.performedByUserId;
    if (params.from || params.to) {
      where.inspectedAt = {};
      if (params.from) where.inspectedAt.gte = new Date(params.from);
      if (params.to) {
        const toDate = new Date(params.to);
        toDate.setUTCHours(23, 59, 59, 999);
        where.inspectedAt.lte = toDate;
      }
    }
    try {
      const list = await prisma.vehicleInspection.findMany({
        where,
        orderBy: { inspectedAt: 'desc' },
        take: limit,
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
          user: { select: { id: true, name: true } },
        },
      });
      return list.map((e) => mapInspectionToExecution(e as InspectionForMapping));
    } catch (error: any) {
      // Compatibilidade com bancos legados sem colunas novas (ex.: vehicle_inspections.template_id).
      if (error?.code === 'P2022' || error?.code === 'P2021') {
        const clauses: string[] = [];
        const values: unknown[] = [];
        if (params.vehicleId) {
          values.push(params.vehicleId);
          clauses.push(`vi.vehicle_id = $${values.length}`);
        }
        if (params.from) {
          values.push(new Date(params.from));
          clauses.push(`vi.inspected_at >= $${values.length}`);
        }
        if (params.to) {
          const toDate = new Date(params.to);
          toDate.setUTCHours(23, 59, 59, 999);
          values.push(toDate);
          clauses.push(`vi.inspected_at <= $${values.length}`);
        }
        values.push(limit);
        const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
        const rows = await prisma.$queryRawUnsafe<Array<{
          id: string;
          vehicle_id: string;
          user_id: string;
          inspected_at: Date;
          notes: string | null;
          score: string | number | null;
          completed_at: Date | null;
          steps_data: unknown;
          v_id: string | null;
          v_plate: string | null;
          v_brand: string | null;
          v_model: string | null;
          u_id: string | null;
          u_name: string | null;
        }>>(
          `
            SELECT
              vi.id::text AS id,
              vi.vehicle_id::text AS vehicle_id,
              vi.user_id::text AS user_id,
              vi.inspected_at,
              vi.notes,
              vi.score,
              vi.completed_at,
              vi.steps_data,
              v.id::text AS v_id,
              v.plate AS v_plate,
              v.brand AS v_brand,
              v.model AS v_model,
              u.id::text AS u_id,
              u.name AS u_name
            FROM vehicle_inspections vi
            LEFT JOIN vehicles v ON v.id = vi.vehicle_id
            LEFT JOIN users u ON u.id = vi.user_id
            ${whereSql}
            ORDER BY vi.inspected_at DESC
            LIMIT $${values.length}
          `,
          ...values
        );
        return rows.map((row) => {
          const inspection: InspectionForMapping = {
            id: row.id,
            vehicleId: row.vehicle_id,
            userId: row.user_id,
            inspectedAt: new Date(row.inspected_at),
            notes: row.notes,
            score: row.score != null ? new Prisma.Decimal(row.score) : null,
            completedAt: row.completed_at ? new Date(row.completed_at) : null,
            stepsData: row.steps_data,
            status: row.completed_at ? 'COMPLETED' : null,
          };
          if (row.v_id && row.v_plate && row.v_brand && row.v_model) {
            inspection.vehicle = {
              id: row.v_id,
              plate: row.v_plate,
              brand: row.v_brand,
              model: row.v_model,
            };
          }
          if (row.u_id && row.u_name) {
            inspection.user = { id: row.u_id, name: row.u_name };
          }
          return mapInspectionToExecution(inspection);
        });
      }
      throw error;
    }
  }

  static async getExecution(id: string) {
    // Select sem 'label': o Prisma Client da raiz não tem o campo File.label; inspeções antigas abrem normalmente
    const inspection = await prisma.vehicleInspection.findUnique({
      where: { id },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        user: { select: { id: true, name: true } },
        attachments: {
          select: { id: true, originalName: true, mimeType: true, createdAt: true },
        },
      },
    });
    if (!inspection) return null;
    // Buscar labels dos anexos via raw (coluna pode não existir ou client desatualizado)
    const attachmentLabels = await prisma.$queryRaw<Array<{ id: string; label: string | null }>>`
      SELECT id, label FROM files WHERE vehicle_inspection_id = ${id}
    `.catch(() => [] as Array<{ id: string; label: string | null }>);
    const labelByFileId = new Map(attachmentLabels.map((r) => [r.id, r.label ?? undefined]));
    const enrichedAttachments = inspection.attachments.map((a: { id: string; originalName: string; mimeType: string; createdAt: Date }) => ({
      ...a,
      label: labelByFileId.get(a.id),
    }));

    // Buscar campos de localização via raw (root Prisma client não conhece essas colunas)
    const locationRow = await prisma.$queryRaw<Array<{
      start_latitude: string | null;
      start_longitude: string | null;
      start_address: string | null;
      end_latitude: string | null;
      end_longitude: string | null;
      end_address: string | null;
    }>>`
      SELECT start_latitude, start_longitude, start_address, end_latitude, end_longitude, end_address
      FROM vehicle_inspections WHERE id = ${id}
    `.catch(() => []);
    const loc = locationRow[0];

    const inspectionWithLabels = {
      ...inspection,
      attachments: enrichedAttachments,
      ...(loc ? {
        startLatitude: loc.start_latitude ? new Prisma.Decimal(loc.start_latitude) : null,
        startLongitude: loc.start_longitude ? new Prisma.Decimal(loc.start_longitude) : null,
        startAddress: loc.start_address,
        endLatitude: loc.end_latitude ? new Prisma.Decimal(loc.end_latitude) : null,
        endLongitude: loc.end_longitude ? new Prisma.Decimal(loc.end_longitude) : null,
        endAddress: loc.end_address,
      } : {}),
    };

    // Enriquecer sectionName nos itens quando ausente (inspeções antigas)
    const steps = (inspection.stepsData as StepsData) ?? { items: [] };
    const itemsMissingName = steps.items.filter((i) => !i.sectionName);
    const missingSectionIds = [...new Set(itemsMissingName.map((i) => i.sectionId))];
    let sectionNameMap = new Map<string, string>();
    if (missingSectionIds.length > 0) {
      // Lookup direto por sectionId — tagged template para Prisma serializar o array corretamente
      const sections = await prisma.$queryRaw<Array<{ id: string; name: string }>>`
        SELECT id, name FROM checklist_sections WHERE id = ANY(${missingSectionIds}::uuid[])
      `.catch(() => [] as Array<{ id: string; name: string }>);
      sections.forEach((s) => sectionNameMap.set(s.id, s.name));

      // Fallback: buscar via templateItemId → checklist_template_items → checklist_sections
      const stillMissing = missingSectionIds.filter((sid) => !sectionNameMap.has(sid));
      if (stillMissing.length > 0) {
        const templateItemIds = [...new Set(
          itemsMissingName
            .filter((i) => stillMissing.includes(i.sectionId) && i.templateItemId)
            .map((i) => i.templateItemId!)
        )];
        if (templateItemIds.length > 0) {
          const viaTemplate = await prisma.$queryRaw<Array<{ section_id: string; section_name: string }>>`
            SELECT DISTINCT cti.section_id, cs.name AS section_name
            FROM checklist_template_items cti
            JOIN checklist_sections cs ON cs.id = cti.section_id
            WHERE cti.id = ANY(${templateItemIds}::uuid[])
          `.catch(() => [] as Array<{ section_id: string; section_name: string }>);
          viaTemplate.forEach((r) => sectionNameMap.set(r.section_id, r.section_name));
        }
      }
    }
    return mapInspectionToExecution(inspectionWithLabels as unknown as InspectionForMapping, sectionNameMap);
  }

  static async createDraft(vehicleId: string, userId: string, stepsData?: StepsData) {
    const inspection = await ChecklistService.prismaChecklist.vehicleInspection.create({
      data: {
        vehicleId,
        userId,
        status: 'DRAFT',
        stepsData: (stepsData ?? { items: [], requiredPhotos: {} }) as Prisma.InputJsonValue,
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        user: { select: { id: true, name: true } },
      },
    });
    return mapInspectionToExecution(inspection as InspectionForMapping);
  }

  static async updateDraft(
    id: string,
    data: { stepsData?: StepsData; durationSeconds?: number; notes?: string }
  ) {
    const inspection = await prisma.vehicleInspection.findUnique({ where: { id } }) as InspectionForMapping | null;
    if (!inspection || inspection.status !== 'DRAFT') return null;
    const updateData: Record<string, unknown> = {};
    if (data.stepsData) updateData['stepsData'] = data.stepsData as object;
    if (data.durationSeconds != null) updateData['durationSeconds'] = data.durationSeconds;
    if (data.notes != null) updateData['notes'] = data.notes;
    const updated = await prisma.vehicleInspection.update({
      where: { id },
      data: updateData,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        user: { select: { id: true, name: true } },
      },
    });
    return mapInspectionToExecution(updated as InspectionForMapping);
  }

  static async completeExecution(
    id: string,
    data: { signatureFileId?: string; finalNotes?: string }
  ) {
    const inspection = await prisma.vehicleInspection.findUnique({ where: { id } }) as InspectionForMapping | null;
    if (!inspection || inspection.status !== 'DRAFT') return null;
    const steps = (inspection.stepsData as StepsData) ?? { items: [] };
    const score = calculateScore(steps.items);
    const updateData = {
      status: 'COMPLETED' as const,
      score,
      completedAt: new Date(),
      reviewStatus: 'PENDING_REVIEW' as const,
      ...(data.signatureFileId && { signatureFileId: data.signatureFileId }),
      ...(data.finalNotes != null && { finalNotes: data.finalNotes, notes: data.finalNotes }),
    };
    const updated = await ChecklistService.prismaChecklist.vehicleInspection.update({
      where: { id },
      data: updateData,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        user: { select: { id: true, name: true } },
        assignment: { select: { createdById: true } },
      },
    });
    // Notificar revisor (criador da designação) que a inspeção aguarda revisão
    try {
      const updatedWithAssignment = updated as InspectionForMapping & {
        vehicle?: { plate?: string };
        user?: { name?: string };
        assignment?: { createdById?: string | null } | null;
      };
      const reviewerUserId = updatedWithAssignment.assignment?.createdById;
      if (reviewerUserId) {
        const { ChecklistNotificationService } = await import('./checklistNotificationService');
        const plate = updatedWithAssignment.vehicle?.plate;
        const name = updatedWithAssignment.user?.name;
        await ChecklistNotificationService.notifyInspectionPendingReview({
          inspectionId: id,
          reviewerUserId,
          ...(plate !== undefined ? { vehiclePlate: plate } : {}),
          ...(name !== undefined ? { performedByName: name } : {}),
        });
      }
    } catch (_err) {
      // ignore notification errors
    }
    return mapInspectionToExecution(updated as InspectionForMapping);
  }

  static async createExecution(
    vehicleId: string,
    userId: string,
    data: {
      items: Array<{ sectionId: string; sectionName?: string; name: string; templateItemId?: string; passed: boolean | null; description?: string }>;
      notes?: string;
      driverName?: string;
      driverId?: string;
      durationSeconds?: number;
      startLatitude?: number;
      startLongitude?: number;
      endLatitude?: number;
      endLongitude?: number;
    }
  ) {
    const stepsData: StepsData = {
      items: data.items.map((i) => {
        const item: StepsData['items'][0] = { sectionId: i.sectionId, name: i.name, passed: i.passed };
        if (i.sectionName !== undefined) item.sectionName = i.sectionName;
        if (i.templateItemId !== undefined) item.templateItemId = i.templateItemId;
        if (i.description !== undefined) item.description = i.description;
        return item;
      }),
      requiredPhotos: {},
    };
    const score = calculateScore(stepsData.items);
    const completedAt = new Date();
    const notes = data.notes ?? null;
    const durationSeconds = data.durationSeconds ?? null;
    const stepsDataJson = JSON.stringify(stepsData);

    const driverId = data.driverId ?? null;

    // Inserção via raw SQL para funcionar mesmo quando o Prisma client da raiz está desatualizado (sem status/stepsData)
    const rows = await prisma.$queryRawUnsafe<{ id: string }[]>(
      `INSERT INTO vehicle_inspections (id, vehicle_id, user_id, driver_id, notes, status, score, duration_seconds, steps_data, completed_at)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, 'COMPLETED'::"InspectionStatus", $5, $6, $7::jsonb, $8)
       RETURNING id`,
      vehicleId,
      userId,
      driverId,
      notes,
      score,
      durationSeconds,
      stepsDataJson,
      completedAt
    );
    const id = rows[0]?.id;
    if (!id) throw new Error('Falha ao criar inspeção');

    // Geocode and persist location if provided
    if (data.startLatitude != null && data.startLongitude != null) {
      const [startAddress, endAddress] = await Promise.all([
        reverseGeocode(data.startLatitude, data.startLongitude),
        data.endLatitude != null && data.endLongitude != null
          ? reverseGeocode(data.endLatitude, data.endLongitude)
          : Promise.resolve(null),
      ]);
      const locationUpdate: Record<string, unknown> = {
        startLatitude: data.startLatitude,
        startLongitude: data.startLongitude,
      };
      if (startAddress) locationUpdate['startAddress'] = startAddress;
      if (data.endLatitude != null) locationUpdate['endLatitude'] = data.endLatitude;
      if (data.endLongitude != null) locationUpdate['endLongitude'] = data.endLongitude;
      if (endAddress) locationUpdate['endAddress'] = endAddress;
      await prisma.$executeRawUnsafe(
        `UPDATE vehicle_inspections SET
          start_latitude = $1, start_longitude = $2, start_address = $3,
          end_latitude = $4, end_longitude = $5, end_address = $6
        WHERE id = $7`,
        data.startLatitude,
        data.startLongitude,
        startAddress,
        data.endLatitude ?? null,
        data.endLongitude ?? null,
        endAddress,
        id
      );
    }

    const inspection = await prisma.vehicleInspection.findUnique({
      where: { id },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        user: { select: { id: true, name: true } },
      },
    });
    return mapInspectionToExecution(inspection as InspectionForMapping);
  }

  /** Atualiza apenas steps_data da inspeção (ex.: para incluir evidenceFileId após upload de fotos de defeito). */
  static async updateExecutionStepsData(id: string, stepsData: StepsData) {
    const stepsDataJson = JSON.stringify(stepsData);
    await prisma.$executeRawUnsafe(
      'UPDATE vehicle_inspections SET steps_data = $1::jsonb WHERE id = $2',
      stepsDataJson,
      id
    );
    return this.getExecution(id);
  }

  static async reviewExecution(
    id: string,
    params: {
      action: 'approve' | 'reject';
      notes?: string | null;
      performedByUserId: string;
      items?: Array<{ sectionId: string; name: string; passed: boolean | null; description?: string }>;
    }
  ) {
    const inspection = await prisma.vehicleInspection.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true } } },
    });
    if (!inspection || inspection.status !== 'COMPLETED') return null;
    const reviewStatus = params.action === 'approve' ? 'APPROVED' : 'REJECTED';
    const reviewedAt = new Date();

    let stepsDataUpdate: Prisma.InputJsonValue | undefined;
    let scoreUpdate: number | undefined;

    if (params.items && params.items.length > 0) {
      const currentSteps = (inspection.stepsData as StepsData) ?? { items: [] };
      const updatedItems = currentSteps.items.map((existing) => {
        const reviewed = params.items!.find(
          (r) => r.sectionId === existing.sectionId && r.name === existing.name
        );
        if (reviewed) {
          return { ...existing, passed: reviewed.passed };
        }
        return existing;
      });
      const updatedSteps: StepsData = { ...currentSteps, items: updatedItems };
      stepsDataUpdate = JSON.parse(JSON.stringify(updatedSteps)) as Prisma.InputJsonValue;
      scoreUpdate = calculateScore(updatedItems);
    }

    await prisma.vehicleInspection.update({
      where: { id },
      data: {
        reviewStatus,
        reviewedById: params.performedByUserId,
        reviewedAt,
        reviewNotes: params.notes ?? null,
        ...(stepsDataUpdate !== undefined ? { stepsData: stepsDataUpdate } : {}),
        ...(scoreUpdate !== undefined ? { score: scoreUpdate } : {}),
      },
    });
    try {
      const { ChecklistNotificationService } = await import('./checklistNotificationService');
      await ChecklistNotificationService.notifyInspectionReviewed({
        inspectionId: id,
        performedByUserId: inspection.userId,
        approved: params.action === 'approve',
        reviewNotes: params.notes ?? null,
      });
    } catch (_err) {
      // ignore notification errors
    }
    return this.getExecution(id);
  }

  static async createMaintenanceFromFailures(inspectionId: string, performedBy: string) {
    const inspection = await prisma.vehicleInspection.findUnique({
      where: { id: inspectionId },
      include: { vehicle: true },
    }) as InspectionForMapping & { vehicle: { id: string } } | null;
    if (!inspection || inspection.status !== 'COMPLETED') return null;
    const steps = (inspection.stepsData as StepsData) ?? { items: [] };
    const failures = steps.items.filter((i) => i.passed === false);
    if (failures.length === 0) return null;
    const description = failures.map((i) => `${i.name}${i.description ? `: ${i.description}` : ''}`).join('\n');
    const payload: CreateMaintenanceInput = {
      vehicleId: inspection.vehicleId,
      maintenanceType: 'CORRECTIVE',
      status: 'SCHEDULED',
      totalCost: 0,
      description: `Falhas da inspeção (${inspection.inspectedAt.toISOString().slice(0, 10)}):\n${description}`,
      notes: `Gerado a partir do checklist de inspeção ${inspectionId}`,
      source: 'CHECKLIST',
    };
    const maintenance = await MaintenanceService.createMaintenance(payload, performedBy);
    return maintenance;
  }
}

interface InspectionForMapping {
  id: string;
  vehicleId: string;
  userId: string;
  inspectedAt: Date;
  notes: string | null;
  status?: string | null;
  score?: Prisma.Decimal | null;
  durationSeconds?: number | null;
  completedAt?: Date | null;
  stepsData?: unknown;
  reviewStatus?: string | null;
  reviewedAt?: Date | null;
  reviewNotes?: string | null;
  startLatitude?: Prisma.Decimal | null;
  startLongitude?: Prisma.Decimal | null;
  startAddress?: string | null;
  endLatitude?: Prisma.Decimal | null;
  endLongitude?: Prisma.Decimal | null;
  endAddress?: string | null;
  vehicle?: { id: string; plate: string; brand: string; model: string };
  user?: { id: string; name: string };
  attachments?: Array<{ id: string; originalName: string; mimeType: string; createdAt: Date; label?: string | null }>;
}

function mapInspectionToExecution(inspection: InspectionForMapping, sectionNameMap?: Map<string, string>) {
  const steps = (inspection.stepsData as StepsData) ?? { items: [] };
  return {
    id: inspection.id,
    vehicleId: inspection.vehicleId,
    vehicle: inspection.vehicle,
    driverName: inspection.user?.name ?? undefined,
    performedByUser: inspection.user ? { id: inspection.user.id, name: inspection.user.name } : undefined,
    startedAt: inspection.inspectedAt.toISOString(),
    finishedAt: inspection.completedAt?.toISOString(),
    score: inspection.score != null ? Number(inspection.score) : calculateScore(steps.items),
    status: inspection.status === 'COMPLETED' ? 'completed' : 'in_progress',
    durationSeconds: inspection.durationSeconds ?? undefined,
    items: steps.items.map((i, idx) => ({
      id: `item-${inspection.id}-${idx}`,
      executionId: inspection.id,
      sectionId: i.sectionId,
      sectionName: i.sectionName ?? sectionNameMap?.get(i.sectionId),
      name: i.name,
      templateItemId: i.templateItemId,
      passed: i.passed,
      description: i.description,
      evidenceFileId: i.evidenceFileId ?? undefined,
    })),
    notes: inspection.notes ?? undefined,
    reviewStatus: inspection.reviewStatus ?? undefined,
    reviewedAt: inspection.reviewedAt?.toISOString() ?? undefined,
    reviewNotes: inspection.reviewNotes ?? undefined,
    startLocation: inspection.startLatitude != null && inspection.startLongitude != null
      ? {
          lat: Number(inspection.startLatitude),
          lng: Number(inspection.startLongitude),
          address: inspection.startAddress ?? '',
        }
      : undefined,
    endLocation: inspection.endLatitude != null && inspection.endLongitude != null
      ? {
          lat: Number(inspection.endLatitude),
          lng: Number(inspection.endLongitude),
          address: inspection.endAddress ?? '',
        }
      : undefined,
    attachments: inspection.attachments?.map((a) => ({
      id: a.id,
      originalName: a.originalName,
      mimeType: a.mimeType,
      createdAt: a.createdAt.toISOString(),
      label: a.label ?? undefined,
    })),
  };
}
