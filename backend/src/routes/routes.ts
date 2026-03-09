import express, { Request, Response } from 'express';
import { authenticateToken } from '../middleware/auth';
import { prisma } from '../lib/prisma';
import { z } from 'zod';

const router = express.Router();
router.use(authenticateToken);

// ─── Validation Schemas ──────────────────────────────────────────────────────

const RouteStopSchema = z.object({
  sequence: z.number().int().min(1),
  clientName: z.string().min(1).max(200),
  address: z.string().min(1).max(500),
  lat: z.number().optional(),
  lng: z.number().optional(),
  plannedArrival: z.string().datetime({ offset: true }).optional(),
  notes: z.string().max(1000).optional(),
});

const CreateRouteSchema = z.object({
  name: z.string().min(1).max(200),
  vehicleId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  plannedDate: z.string().datetime({ offset: true }),
  status: z.enum(['planned', 'in_progress', 'completed', 'cancelled']).optional(),
  notes: z.string().max(1000).optional(),
  stops: z.array(RouteStopSchema).optional(),
});

const UpdateRouteSchema = CreateRouteSchema.partial();

const UpdateStopSchema = z.object({
  sequence: z.number().int().min(1).optional(),
  clientName: z.string().min(1).max(200).optional(),
  address: z.string().min(1).max(500).optional(),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
  plannedArrival: z.string().datetime({ offset: true }).optional().nullable(),
  actualArrival: z.string().datetime({ offset: true }).optional().nullable(),
  status: z.enum(['pending', 'completed', 'skipped']).optional(),
  receiptPhotoUrl: z.string().url().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

const ReorderStopsSchema = z.object({
  order: z.array(z.object({ id: z.string().uuid(), sequence: z.number().int().min(1) })),
});

const ListRoutesSchema = z.object({
  vehicleId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  status: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
});

// ─── Routes ──────────────────────────────────────────────────────────────────

// GET /api/routes — list
router.get('/', async (req: Request, res: Response) => {
  try {
    const parsed = ListRoutesSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Parâmetros inválidos', errors: parsed.error.flatten() });
    }
    const { vehicleId, driverId, status, from, to, page = 1, limit = 50 } = parsed.data;

    const where: Record<string, unknown> = {};
    if (vehicleId) where['vehicleId'] = vehicleId;
    if (driverId) where['driverId'] = driverId;
    if (status) where['status'] = status;
    if (from || to) {
      where['plannedDate'] = {};
      if (from) (where['plannedDate'] as Record<string, unknown>)['gte'] = new Date(from);
      if (to) {
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        (where['plannedDate'] as Record<string, unknown>)['lte'] = toDate;
      }
    }

    const skip = (page - 1) * limit;
    const [routes, total] = await Promise.all([
      prisma.route.findMany({
        where,
        skip,
        take: limit,
        orderBy: { plannedDate: 'desc' },
        include: {
          vehicle: { select: { id: true, plate: true, brand: true, model: true } },
          driver: { select: { id: true, name: true } },
          stops: { orderBy: { sequence: 'asc' } },
        },
      }),
      prisma.route.count({ where }),
    ]);

    return res.json({ success: true, data: routes, total, page, limit });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao listar rotas';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/routes/:id — detail
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({
      where: { id },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
        stops: { orderBy: { sequence: 'asc' } },
      },
    });
    if (!route) return res.status(404).json({ success: false, message: 'Rota não encontrada' });
    return res.json({ success: true, data: route });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// POST /api/routes — create
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as Request & { user?: { id: string } }).user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Não autenticado' });

    const parsed = CreateRouteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const { name, vehicleId, driverId, plannedDate, status, notes, stops } = parsed.data;

    const stopsData = stops && stops.length > 0
      ? {
          create: stops.map((s) => ({
            sequence: s.sequence,
            clientName: s.clientName,
            address: s.address,
            lat: s.lat ?? null,
            lng: s.lng ?? null,
            plannedArrival: s.plannedArrival ? new Date(s.plannedArrival) : null,
            notes: s.notes ?? null,
          })),
        }
      : null;

    const route = await prisma.route.create({
      data: {
        name,
        vehicleId: vehicleId ?? null,
        driverId: driverId ?? null,
        plannedDate: new Date(plannedDate),
        status: status ?? 'planned',
        notes: notes ?? null,
        createdById: userId,
        ...(stopsData ? { stops: stopsData } : {}),
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
        stops: { orderBy: { sequence: 'asc' } },
      },
    });

    return res.status(201).json({ success: true, data: route });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao criar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// PUT /api/routes/:id — update
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const parsed = UpdateRouteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const { name, vehicleId, driverId, plannedDate, status, notes } = parsed.data;

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData['name'] = name;
    if (vehicleId !== undefined) updateData['vehicleId'] = vehicleId;
    if (driverId !== undefined) updateData['driverId'] = driverId;
    if (plannedDate !== undefined) updateData['plannedDate'] = new Date(plannedDate);
    if (status !== undefined) updateData['status'] = status;
    if (notes !== undefined) updateData['notes'] = notes;

    const route = await prisma.route.update({
      where: { id },
      data: updateData,
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
        stops: { orderBy: { sequence: 'asc' } },
      },
    });

    return res.json({ success: true, data: route });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao atualizar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// DELETE /api/routes/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await prisma.route.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao excluir rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// ─── Stop sub-routes ─────────────────────────────────────────────────────────

// POST /api/routes/:id/stops
router.post('/:id/stops', async (req: Request, res: Response) => {
  try {
    const routeId = req.params['id'] as string;
    const parsed = RouteStopSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    const { sequence, clientName, address, lat, lng, plannedArrival, notes } = parsed.data;

    const stop = await prisma.routeStop.create({
      data: {
        routeId,
        sequence,
        clientName,
        address,
        lat: lat ?? null,
        lng: lng ?? null,
        plannedArrival: plannedArrival ? new Date(plannedArrival) : null,
        notes: notes ?? null,
      },
    });
    return res.status(201).json({ success: true, data: stop });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao adicionar parada';
    return res.status(500).json({ success: false, message: msg });
  }
});

// PUT /api/routes/:id/stops/:stopId
router.put('/:id/stops/:stopId', async (req: Request, res: Response) => {
  try {
    const stopId = req.params['stopId'] as string;
    const parsed = UpdateStopSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }

    const updateData: Record<string, unknown> = {};
    const d = parsed.data;
    if (d.sequence !== undefined) updateData['sequence'] = d.sequence;
    if (d.clientName !== undefined) updateData['clientName'] = d.clientName;
    if (d.address !== undefined) updateData['address'] = d.address;
    if ('lat' in d) updateData['lat'] = d.lat;
    if ('lng' in d) updateData['lng'] = d.lng;
    if ('plannedArrival' in d) updateData['plannedArrival'] = d.plannedArrival ? new Date(d.plannedArrival) : null;
    if ('actualArrival' in d) updateData['actualArrival'] = d.actualArrival ? new Date(d.actualArrival) : null;
    if (d.status !== undefined) updateData['status'] = d.status;
    if ('receiptPhotoUrl' in d) updateData['receiptPhotoUrl'] = d.receiptPhotoUrl;
    if ('notes' in d) updateData['notes'] = d.notes;

    const stop = await prisma.routeStop.update({ where: { id: stopId }, data: updateData });
    return res.json({ success: true, data: stop });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao atualizar parada';
    return res.status(500).json({ success: false, message: msg });
  }
});

// DELETE /api/routes/:id/stops/:stopId
router.delete('/:id/stops/:stopId', async (req: Request, res: Response) => {
  try {
    const stopId = req.params['stopId'] as string;
    await prisma.routeStop.delete({ where: { id: stopId } });
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao remover parada';
    return res.status(500).json({ success: false, message: msg });
  }
});

// PUT /api/routes/:id/stops/reorder
router.put('/:id/stops/reorder', async (req: Request, res: Response) => {
  try {
    const parsed = ReorderStopsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }
    await Promise.all(
      parsed.data.order.map(({ id, sequence }) =>
        prisma.routeStop.update({ where: { id }, data: { sequence } })
      )
    );
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao reordenar paradas';
    return res.status(500).json({ success: false, message: msg });
  }
});

export const routeRoutes = router;
