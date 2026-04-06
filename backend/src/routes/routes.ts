import express, { Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { requirePermission } from '../middleware/authorize';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { RouteService } from '../services/vehicle/routeService';
import { forwardGeocode } from '../utils/geocoding';

const router = express.Router();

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

const AIRoutePreviewSchema = z.object({
  vehicleId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  plannedDate: z.string().datetime({ offset: true }),
  stops: z.array(z.object({
    clientName: z.string().min(1),
    address: z.string().min(1),
    lat: z.number().optional(),
    lng: z.number().optional(),
    priority: z.boolean().optional(),
    serviceTimeMin: z.number().int().min(1).optional(),
    notes: z.string().optional(),
  })).min(1),
  originAddress: z.string().min(1).optional(),
  originLat: z.number().optional(),
  originLng: z.number().optional(),
});

// ─── PUBLIC route (no auth required) ─────────────────────────────────────────

// GET /api/routes/public/:token — driver navigation page (no login needed)
router.get('/public/:token', async (req: Request, res: Response) => {
  try {
    const token = req.params['token'] as string;
    const route = await RouteService.verifyShareToken(token);
    if (!route) {
      return res.status(410).json({ success: false, message: 'Link expirado ou inválido' });
    }
    return res.json({ success: true, data: route });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// ─── Authenticated routes ─────────────────────────────────────────────────────

router.use(authenticateToken);

// GET /api/routes — list
router.get('/', requirePermission('vehicle.routes.view'), async (req: Request, res: Response) => {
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

// POST /api/routes/ai-preview — AI route planning preview (must be before /:id routes)
router.post('/ai-preview', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const parsed = AIRoutePreviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Dados inválidos', errors: parsed.error.flatten() });
    }

    const { vehicleId, driverId, plannedDate, stops, originAddress, originLat, originLng } = parsed.data;

    const request: import('../services/vehicle/routeService').AIRoutePreviewRequest = {
      plannedDate,
      stops: stops.map((s) => {
        const stop: import('../services/vehicle/routeService').AIRoutePreviewRequestStop = {
          clientName: s.clientName,
          address: s.address,
        };
        if (s.lat !== undefined) stop.lat = s.lat;
        if (s.lng !== undefined) stop.lng = s.lng;
        if (s.priority !== undefined) stop.priority = s.priority;
        if (s.serviceTimeMin !== undefined) stop.serviceTimeMin = s.serviceTimeMin;
        if (s.notes !== undefined) stop.notes = s.notes;
        return stop;
      }),
    };
    if (vehicleId !== undefined) request.vehicleId = vehicleId;
    if (driverId !== undefined) request.driverId = driverId;
    if (originAddress !== undefined) request.originAddress = originAddress;
    if (originLat !== undefined) request.originLat = originLat;
    if (originLng !== undefined) request.originLng = originLng;

    const result = await RouteService.aiPlanRoute(request);
    return res.json({ success: true, data: result });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao gerar prévia de rota com IA';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/routes/:id — detail
router.get('/:id', requirePermission('vehicle.routes.view'), async (req: Request, res: Response) => {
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
router.post('/', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const userId = (req as AuthRequest).user?.id;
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
router.put('/:id', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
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
router.delete('/:id', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await prisma.route.delete({ where: { id } });
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao excluir rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// ─── Smart Route endpoints ────────────────────────────────────────────────────

// POST /api/routes/:id/optimize — reorder stops by shortest path
router.post('/:id/optimize', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({
      where: { id },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
    if (!route) return res.status(404).json({ success: false, message: 'Rota não encontrada' });

    const stopsWithCoords = route.stops.filter(
      (s) => s.lat !== null && s.lng !== null
    );

    if (stopsWithCoords.length < 2) {
      return res.status(400).json({ success: false, message: 'São necessárias pelo menos 2 paradas com coordenadas para otimizar' });
    }

    const { orderedIds, legs } = await RouteService.optimizeStops(
      stopsWithCoords.map((s) => ({ id: s.id, lat: Number(s.lat), lng: Number(s.lng) }))
    );

    // Update sequences and leg data
    await Promise.all(
      orderedIds.map((stopId, idx) => {
        const leg = legs[idx - 1];
        return prisma.routeStop.update({
          where: { id: stopId },
          data: {
            sequence: idx + 1,
            ...(leg ? {
              distanceFromPrevKm: leg.distanceKm,
              durationFromPrevMin: leg.durationMin,
            } : {
              distanceFromPrevKm: null,
              durationFromPrevMin: null,
            }),
          },
        });
      })
    );

    // Build Google Maps URL + per-stop Waze/Maps URLs
    const orderedStops = orderedIds
      .map((oid) => stopsWithCoords.find((s) => s.id === oid))
      .filter((s): s is NonNullable<typeof s> => s !== undefined);

    await Promise.all(
      orderedStops.map((s) =>
        prisma.routeStop.update({
          where: { id: s.id },
          data: {
            googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${Number(s.lat)},${Number(s.lng)}&travelmode=driving`,
            wazeUrl: RouteService.buildWazeUrl(Number(s.lat), Number(s.lng)),
          },
        })
      )
    );

    const totalDistanceKm = legs.reduce((sum, l) => sum + l.distanceKm, 0);
    const totalDurationMin = legs.reduce((sum, l) => sum + l.durationMin, 0);

    const updatedRoute = await prisma.route.update({
      where: { id },
      data: {
        optimizedAt: new Date(),
        totalDistanceKm,
        totalDurationMin,
      },
      include: {
        vehicle: { select: { id: true, plate: true, brand: true, model: true } },
        driver: { select: { id: true, name: true } },
        stops: { orderBy: { sequence: 'asc' } },
      },
    });

    return res.json({ success: true, data: updatedRoute });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao otimizar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// POST /api/routes/:id/geocode-stops — geocode stops missing coordinates
router.post('/:id/geocode-stops', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({
      where: { id },
      include: { stops: true },
    });
    if (!route) return res.status(404).json({ success: false, message: 'Rota não encontrada' });

    const stopsToGeocode = route.stops.filter((s) => s.lat === null || s.lng === null);

    let geocoded = 0;
    let failed = 0;

    await Promise.all(
      stopsToGeocode.map(async (stop) => {
        const coords = await forwardGeocode(stop.address);
        if (coords) {
          await prisma.routeStop.update({
            where: { id: stop.id },
            data: {
              lat: coords.lat,
              lng: coords.lng,
              googleMapsUrl: `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}&travelmode=driving`,
              wazeUrl: RouteService.buildWazeUrl(coords.lat, coords.lng),
            },
          });
          geocoded++;
        } else {
          failed++;
        }
      })
    );

    return res.json({ success: true, data: { geocoded, failed } });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao geocodificar paradas';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/routes/:id/navigation — get navigation URLs
router.get('/:id/navigation', requirePermission('vehicle.routes.view'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({
      where: { id },
      include: { stops: { orderBy: { sequence: 'asc' } } },
    });
    if (!route) return res.status(404).json({ success: false, message: 'Rota não encontrada' });

    const stopsWithCoords = route.stops.filter((s) => s.lat !== null && s.lng !== null);

    const fullRouteUrl = RouteService.buildGoogleMapsUrl(
      stopsWithCoords.map((s) => ({ lat: Number(s.lat), lng: Number(s.lng), address: s.address }))
    );

    const stops = route.stops.map((s) => ({
      id: s.id,
      googleMapsUrl: s.googleMapsUrl ?? (s.lat && s.lng
        ? `https://www.google.com/maps/dir/?api=1&destination=${Number(s.lat)},${Number(s.lng)}&travelmode=driving`
        : null),
      wazeUrl: s.wazeUrl ?? (s.lat && s.lng
        ? RouteService.buildWazeUrl(Number(s.lat), Number(s.lng))
        : null),
    }));

    return res.json({ success: true, data: { fullRouteUrl, stops } });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar navegação';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/routes/:id/geometry — compute OSRM geometry for saved route
router.get('/:id/geometry', requirePermission('vehicle.routes.view'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const result = await RouteService.getRouteGeometry(id);
    return res.json(result);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao calcular geometria';
    return res.status(500).json({ success: false, message: msg });
  }
});

// POST /api/routes/:id/share — generate share link for driver
router.post('/:id/share', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({ where: { id } });
    if (!route) return res.status(404).json({ success: false, message: 'Rota não encontrada' });

    const { token, expiresAt } = RouteService.generateShareToken(route.plannedDate);

    await prisma.route.update({
      where: { id },
      data: { shareToken: token, shareExpiresAt: expiresAt },
    });

    const baseUrl = process.env['VEHICLE_APP_URL'] ?? 'http://localhost:5178';
    const shareUrl = `${baseUrl}/rotas/publica/${token}`;
    const whatsappText = encodeURIComponent(`🗺️ Sua rota "${route.name}" está pronta! Acesse: ${shareUrl}`);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${whatsappText}`;

    return res.json({ success: true, data: { shareToken: token, shareUrl, whatsappUrl, expiresAt } });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao compartilhar rota';
    return res.status(500).json({ success: false, message: msg });
  }
});

// DELETE /api/routes/:id/share — revoke share link
router.delete('/:id/share', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    await prisma.route.update({
      where: { id },
      data: { shareToken: null, shareExpiresAt: null },
    });
    return res.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao revogar compartilhamento';
    return res.status(500).json({ success: false, message: msg });
  }
});

// GET /api/routes/:id/vehicle-position — real-time vehicle position (local VehicleLocation table)
router.get('/:id/vehicle-position', requirePermission('vehicle.routes.view'), async (req: Request, res: Response) => {
  try {
    const id = req.params['id'] as string;
    const route = await prisma.route.findUnique({ where: { id }, select: { vehicleId: true } });
    if (!route || !route.vehicleId) {
      return res.status(404).json({ success: false, message: 'Rota ou veículo não encontrado' });
    }

    const location = await prisma.vehicleLocation.findFirst({
      where: { vehicleId: route.vehicleId },
      orderBy: { recordedAt: 'desc' },
    });

    if (!location) {
      return res.json({ success: true, data: null });
    }

    return res.json({
      success: true,
      data: {
        lat: Number(location.lat),
        lng: Number(location.lng),
        timestamp: location.recordedAt,
        source: 'local',
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Erro ao buscar posição do veículo';
    return res.status(500).json({ success: false, message: msg });
  }
});

// ─── Stop sub-routes ─────────────────────────────────────────────────────────

// POST /api/routes/:id/stops
router.post('/:id/stops', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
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
router.put('/:id/stops/:stopId', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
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
router.delete('/:id/stops/:stopId', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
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
router.put('/:id/stops/reorder', requirePermission('vehicle.routes.manage'), async (req: Request, res: Response) => {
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
