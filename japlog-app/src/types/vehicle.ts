export interface Vehicle {
  id: string
  plate: string
  brand: string
  model: string
  year: number
  color?: string
  chassisNumber?: string
  renavam?: string
  fuelType?: string
  currentMileage: number
  departmentId?: string
  department?: { id: string; name: string }
  notes?: string
  status: 'active' | 'inactive' | 'maintenance'
  state?: string
  city?: string
  region?: string
  profilePhotoId?: string | null
  createdByUser?: { id: string; name: string }
  veloeCardNumber?: string | null
  veloeCardBalance?: number | null
  veloeCardStatus?: string | null
  veloeLinkedAt?: string | null
  createdAt: string
  updatedAt: string
}

export interface VehicleFormData {
  plate: string
  brand: string
  model: string
  year: number
  color?: string
  chassisNumber?: string
  renavam?: string
  fuelType?: string
  currentMileage?: number
  departmentId?: string
  notes?: string
  /** Status operacional: Ativo, Em manutenção ou Inativo */
  status?: 'active' | 'inactive' | 'maintenance'
}

export interface Maintenance {
  id: string
  vehicleId: string
  vehicle?: Vehicle
  date: string
  mileage: number
  type: 'preventive' | 'corrective' | 'inspection' | 'other'
  description: string
  serviceProvider: string
  totalCost: number
  warrantyExpiry?: string
  warrantyMonths?: number
  parts?: MaintenancePart[]
  createdAt: string
  updatedAt: string
  /** Status da manutenção vindo do backend (SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED) */
  status?: string
  /** Status de aprovação derivado do status do backend */
  approvalStatus?: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'
  performedByUser?: { id: string; name: string }
}

export interface MaintenancePart {
  id: string
  maintenanceId: string
  name: string
  partNumber?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  warrantyExpiry?: string
  warrantyMonths?: number
}

export interface MaintenanceFormData {
  vehicleId: string
  date: string
  mileage: number
  type: 'preventive' | 'corrective' | 'inspection' | 'other'
  description: string
  serviceProvider: string
  totalCost: number
  warrantyExpiry?: string
  warrantyMonths?: number
  parts: Omit<MaintenancePart, 'id' | 'maintenanceId'>[]
}

export interface FuelEntry {
  id: string
  vehicleId: string
  refuelDate: string
  liters: number
  amount: number
  stationName?: string
  veloeCardId?: string
  odometerKm?: number
  vehicle?: { id: string; plate: string; brand: string; model: string }
  createdAt: string
  // Campos da integração Veloe Go
  source?: 'manual' | 'veloe'
  fuelType?: string
  gasStationName?: string
  gasStationAddress?: string
  driverName?: string
  driverDocument?: string
  pricePerLiter?: number
  effectiveAverage?: number
  standardAverage?: number
  costPerKm?: number
  consumptionDeviation?: number
  kmTraveled?: number
  veloeStatus?: 'APROVADA' | 'NEGADA'
  createdByUser?: { name: string }
}

export interface FuelEntryFormData {
  vehicleId: string
  refuelDate: string
  liters: number
  amount: number
  stationName?: string
  odometerKm?: number
}

export interface PreventivePlan {
  id: string
  vehicleId: string
  serviceId?: string
  description: string
  intervalKm?: number
  intervalMonths?: number
  lastKm?: number
  lastDate?: string
  nextDueKm?: number
  nextDueDate?: string
  isActive: boolean
  vehicle?: { id: string; plate: string; brand: string; model: string; currentMileage?: number }
  service?: { id: string; name: string }
  createdAt: string
}

export interface PreventivePlanFormData {
  vehicleId: string
  serviceId?: string | null
  description?: string
  intervalKm?: number
  intervalMonths?: number
  lastKm?: number
  lastDate?: string
  nextDueKm?: number
  nextDueDate?: string
}

export interface PreventiveServiceCatalog {
  id: string
  name: string
  createdAt?: string
}

export interface PreventiveRule {
  id: string
  serviceId: string
  service?: { id: string; name: string }
  intervalKm?: number | null
  intervalMonths?: number | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface DashboardStats {
  totalVehicles: number
  inMaintenance: number
  criticalMaintenance: number
  monthlyMaintenanceExpense: number
  monthlyFuelExpense?: number
  expenseVariationPercent: number
}

export interface FuelStats {
  totalLiters: number
  totalAmount: number
  count: number
  totalSpentMonth: number
  totalSpentPreviousMonth: number
  totalVolumeMonth: number
  /** Soma de kmTraveled no período (para consumo médio ponderado: totalKmTraveled / totalLiters) */
  totalKmTraveled?: number
  monthlyChart: Array<{ month: string; amount: number }>
  vehicleRanking: Array<{ vehicleId: string; plate: string; model: string; kmPerLiter: number | null }>
}

export interface ReportsMonthlyCostPoint {
  month: string
  fuel: number
  maintenance: number
  fines: number
  total: number
}

export interface ReportsExpenseDistribution {
  fuel: number
  corrective: number
  preventive: number
  other: number
  fines: number
}

export interface ReportsVehicleProductivity {
  vehicleId: string
  plate: string
  brand: string
  model: string
  totalKm: number
  activeDays: number
  utilizationPct: number | null
}

export interface ReportsVehicleRow {
  vehicleId: string
  plate: string
  brand: string
  model: string
  year: number
  totalCost: number
  fuelCost: number
  maintenanceCost: number
  finesCost: number
  mainProblem: string
  maintenanceCount: number
  avgCostPerKm: number | null
}

/** Resumo financeiro para a página de Relatórios (período, totais, distribuição, ranking por veículo). */
export interface ReportsSummary {
  period: { from: string; to: string }
  totalCost: number
  totalCostChangePercent: number | null
  avgCostPerKm: number | null
  activeAlertsCount: number
  dangerAlertsCount: number
  maintenanceCount: number
  monthlyCosts: ReportsMonthlyCostPoint[]
  expenseDistribution: ReportsExpenseDistribution
  vehicleRanking: ReportsVehicleRow[]
  // New KPIs
  fleetAvailabilityPct: number | null
  checklistCompletionPct: number | null
  avgMaintenanceDowntimeDays: number | null
  avgConsumptionDeviation: number | null
  // Productivity
  totalKmTraveled: number
  vehicleProductivity: ReportsVehicleProductivity[]
}

export interface Alert {
  id: string
  type: 'danger' | 'warning' | 'info'
  title: string
  description: string
  time: string
  alertType?: string
  vehicleId?: string
  referenceId?: string
  isResolved?: boolean
  resolvedBy?: string
  resolvedAt?: string
}

export interface MonthlyTrend {
  month: string
  total: number
}

export type GroupType = 'DRIVER' | 'REGION' | 'VEHICLE_TYPE' | 'CUSTOM'

export type ReviewStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED'

export type ChecklistInspectionType = 'PERIODIC' | 'PRE_DELIVERY' | 'POST_DELIVERY'

export type ChecklistAssignmentStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'

export interface ChecklistTemplate {
  id: string
  name: string
  description?: string
  isActive: boolean
  createdById?: string
  createdAt: string
  updatedAt: string
  sections?: ChecklistSection[]
}

export interface ChecklistGroup {
  id: string
  name: string
  type: GroupType
  metadata?: Record<string, unknown>
  createdAt: string
  updatedAt: string
  _count?: { vehicleGroups: number; driverGroups: number }
}

export interface ChecklistAssignment {
  id: string
  templateId: string
  template?: { id: string; name: string; isActive?: boolean }
  assignedToId?: string | null
  assignedTo?: { id: string; name: string; email: string }
  groupId?: string | null
  group?: { id: string; name: string }
  dueDate?: string | null
  status: ChecklistAssignmentStatus
  recurrenceType?: string // "once" | "recurring"
  recurrenceDays?: number | null
  nextDueDate?: string | null
  isActive?: boolean
  createdById?: string | null
  createdAt: string
  updatedAt: string
}

export interface VehicleDriver {
  id: string
  vehicleId: string
  driverId: string
  vehicle?: { id: string; plate: string; brand: string; model: string }
  driver?: Driver
  createdAt: string
  updatedAt: string
}

export interface Driver {
  id: string
  name: string
  document?: string | null
  phone?: string | null
  userId?: string | null
  state?: string | null
  city?: string | null
  region?: string | null
  createdAt: string
  updatedAt: string
}

export interface Notification {
  id: string
  userId: string
  title: string
  message: string
  type: string
  isRead: boolean
  data?: { resourceType?: string; resourceId?: string; actionUrl?: string }
  createdAt: string
}

export interface ChecklistTemplateItem {
  id: string
  sectionId: string
  name: string
  order?: number
  requiresPhoto: boolean
  isRequired?: boolean
  isDefault: boolean
}

export interface ChecklistSection {
  id: string
  name: string
  order: number
  isDefault: boolean
  templateId?: string | null
  responsibleGroupId?: string | null
  responsibleGroup?: ChecklistGroup
  items: ChecklistTemplateItem[]
}

export interface ChecklistItemResult {
  id: string
  executionId: string
  templateItemId?: string
  sectionId: string
  sectionName?: string
  name: string
  passed: boolean | null
  description?: string
  /** URL de preview da foto de defeito (apenas no wizard) */
  photoUrl?: string
  /** ID do arquivo da foto de defeito após upload (retornado pela API no detalhe) */
  evidenceFileId?: string
}

export interface ChecklistExecutionAttachment {
  id: string
  originalName: string
  mimeType: string
  createdAt: string
  /** Legenda: item/ângulo da inspeção (ex.: "Exterior – Frente") */
  label?: string
}

export interface ChecklistExecution {
  id: string
  vehicleId: string
  vehicle?: { id?: string; plate: string; brand: string; model: string }
  driverName?: string
  startedAt: string
  finishedAt?: string
  score: number
  status: 'in_progress' | 'completed'
  durationSeconds?: number
  items: ChecklistItemResult[]
  notes?: string
  reviewStatus?: ReviewStatus
  reviewedAt?: string
  reviewNotes?: string
  /** Tipo de inspeção (quando disponível no backend) */
  inspectionType?: ChecklistInspectionType
  /** Usuário que realizou a inspeção (quando disponível) */
  performedByUser?: { id: string; name: string }
  attachments?: ChecklistExecutionAttachment[]
  startLocation?: { lat: number; lng: number; address: string }
  endLocation?: { lat: number; lng: number; address: string }
}


export type FineStatus = 'pending' | 'paid' | 'contested'

export interface VehicleFine {
  id: string
  vehicleId: string
  vehicle?: { id: string; plate: string; brand: string; model: string }
  driverId?: string | null
  driver?: { id: string; name: string } | null
  date: string
  description: string
  points?: number | null
  amount: number
  status: FineStatus
  receiptUrl?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
}

export interface VehicleFineFormData {
  vehicleId: string
  driverId?: string | null
  date: string
  description: string
  points?: number | null
  amount: number
  status: FineStatus
  receiptUrl?: string | null
  notes?: string | null
}

// ─── Routes ────────────────────────────────────────────────────────────────

export type RouteStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled'
export type RouteStopStatus = 'pending' | 'completed' | 'skipped'

export interface RouteStop {
  id: string
  routeId: string
  sequence: number
  clientName: string
  address: string
  lat?: number | null
  lng?: number | null
  plannedArrival?: string | null
  actualArrival?: string | null
  status: RouteStopStatus
  receiptPhotoUrl?: string | null
  notes?: string | null
  distanceFromPrevKm?: number | null
  durationFromPrevMin?: number | null
  googleMapsUrl?: string | null
  wazeUrl?: string | null
  priority: boolean
  serviceTimeMin: number
  createdAt: string
  updatedAt: string
}

export interface Route {
  id: string
  name: string
  vehicleId?: string | null
  driverId?: string | null
  plannedDate: string
  status: RouteStatus
  notes?: string | null
  optimizedAt?: string | null
  totalDistanceKm?: number | null
  totalDurationMin?: number | null
  shareToken?: string | null
  shareExpiresAt?: string | null
  createdById: string
  createdAt: string
  updatedAt: string
  vehicle?: { id: string; plate: string; brand: string; model: string } | null
  driver?: { id: string; name: string; phone?: string } | null
  stops: RouteStop[]
}

export interface RouteNavigationData {
  fullRouteUrl: string
  stops: Array<{ id: string; googleMapsUrl: string | null; wazeUrl: string | null }>
}

export interface RouteShareData {
  shareToken: string
  shareUrl: string
  whatsappUrl: string
  expiresAt: string
}

export interface RouteVehiclePosition {
  lat: number
  lng: number
  timestamp: string
  source: 'local'
}

export interface RouteFormData {
  name: string
  vehicleId?: string
  driverId?: string
  plannedDate: string
  status?: RouteStatus
  notes?: string
  stops?: {
    sequence: number
    clientName: string
    address: string
    lat?: number
    lng?: number
    plannedArrival?: string
    notes?: string
    priority?: boolean
    serviceTimeMin?: number
    distanceFromPrevKm?: number | null
    durationFromPrevMin?: number | null
  }[]
}

export interface AIRoutePreviewRequest {
  vehicleId?: string
  driverId?: string
  plannedDate: string // ISO com horário (startTime)
  stops: {
    clientName: string
    address: string
    lat?: number
    lng?: number
    priority?: boolean
    serviceTimeMin?: number
    notes?: string
  }[]
  originAddress?: string
  originLat?: number
  originLng?: number
}

export interface AIRoutePreviewResult {
  stops: AIRoutePreviewStop[]
  totalDistanceKm: number
  totalDurationMin: number
  routeGeometry: [number, number][]
  legGeometries?: [number, number][][]
  origin?: { address: string; lat: number; lng: number }
}

export interface AIRoutePreviewStop {
  sequence: number
  clientName: string
  address: string
  lat: number
  lng: number
  priority: boolean
  serviceTimeMin: number
  plannedArrival: string // ISO
  distanceFromPrevKm: number | null
  durationFromPrevMin: number | null
  googleMapsUrl?: string
  wazeUrl?: string
}

export interface ExtractedInvoiceItem {
  name: string
  quantity: number
  unitPrice: number
  itemType: 'part' | 'service'
}

export interface ExtractedMaintenanceData {
  serviceProvider?: string
  serviceProviderCnpj?: string
  completedDate?: string // YYYY-MM-DD
  totalCost?: number
  laborCost?: number
  description?: string
  maintenanceType?: 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'OTHER'
  items?: ExtractedInvoiceItem[]
}

// ─── Pneus ──────────────────────────────────────────────────────────────────

export type TyrePosition =
  | 'FRONT_LEFT'
  | 'FRONT_RIGHT'
  | 'REAR_LEFT'
  | 'REAR_RIGHT'
  | 'REAR_LEFT_OUTER'
  | 'REAR_LEFT_INNER'
  | 'REAR_RIGHT_OUTER'
  | 'REAR_RIGHT_INNER'
  | 'SPARE'
  | 'STOCK'

export type TyreStatus = 'ACTIVE' | 'WORN' | 'RETIRED' | 'STOCK'

export interface Tyre {
  id: string
  vehicleId?: string | null
  vehicle?: { id: string; plate: string; brand: string; model: string } | null
  position?: TyrePosition | null
  status: TyreStatus
  brand: string
  model: string
  size: string
  dotCode?: string | null
  purchaseDate?: string | null
  purchaseCost?: number | null
  mileageAtInstall?: number | null
  mileageAtRetire?: number | null
  kmAlertThreshold?: number | null
  treadDepthMm?: number | null
  retiredReason?: string | null
  notes?: string | null
  createdAt: string
  updatedAt: string
  rotations?: TyreRotation[]
}

export interface TyreRotation {
  id: string
  tyreId: string
  vehicleId: string
  fromPosition?: TyrePosition | null
  toPosition?: TyrePosition | null
  mileageAtEvent: number
  eventDate: string
  notes?: string | null
  performedBy?: { id: string; name: string } | null
  createdAt: string
}

export interface TyreDashboardKpis {
  totalActive: number
  totalStock: number
  totalNeedingReplacement: number
  avgKmPerTyre: number
  totalCost: number
  costByVehicle: Array<{ vehicleId: string; plate: string; cost: number }>
}

// ─── Auditoria de Combustível ──────────────────────────────────────────────

export type FuelAnomalyType =
  | 'HIGH_PRICE'
  | 'HIGH_VOLUME'
  | 'CONSUMPTION_DEVIATION'
  | 'FREQUENT_REFUEL'
  | 'ODOMETER_INCONSISTENCY'
  | 'DENIED_TRANSACTION'
  | 'UNUSUAL_HOUR'
  | 'MANUAL_NO_ODOMETER'
  | 'ZERO_LITERS'
  | 'AMOUNT_EQUALS_LITERS'
  | 'SUSPICIOUS_LOW_PRICE'

export interface FuelAnomaly {
  type: FuelAnomalyType
  severity: 'low' | 'medium' | 'high'
  label: string
  detail: string
}

export interface FuelAuditEntry {
  id: string
  vehicleId: string
  vehiclePlate: string
  vehicleModel: string
  refuelDate: string
  liters: number
  amount: number
  pricePerLiter: number | null
  odometerKm: number | null
  kmTraveled: number | null
  effectiveAverage: number | null
  standardAverage: number | null
  consumptionDeviation: number | null
  costPerKm: number | null
  source: string
  fuelType: string | null
  stationName: string | null
  gasStationAddress: string | null
  driverName: string | null
  driverDocument: string | null
  veloeStatus: string | null
  createdByUser: string | null
  anomalies: FuelAnomaly[]
}

export interface FuelAuditSummary {
  totalEntries: number
  totalAmount: number
  totalLiters: number
  totalAnomalies: number
  anomalyRate: number
  byAnomalyType: Array<{ type: string; count: number; label: string }>
  avgPricePerLiter: number
  avgConsumption: number
  vehiclesCount: number
  driversCount: number
  availableStates: string[]
}

export interface FuelAuditResponse {
  summary: FuelAuditSummary
  entries: FuelAuditEntry[]
  pagination: { total: number; limit: number; offset: number }
}

export interface FuelAuditFilters {
  from?: string
  to?: string
  vehicleId?: string
  driverName?: string
  source?: string
  fuelType?: string
  stationName?: string
  priceMin?: number
  priceMax?: number
  deviationMin?: number
  deviationMax?: number
  anomalyTypes?: string[]
  gasStationState?: string
  limit?: number
  offset?: number
  sortBy?: string
  sortDir?: 'asc' | 'desc'
}

export interface TyreFormData {
  vehicleId?: string
  position?: TyrePosition
  brand: string
  model: string
  size: string
  dotCode?: string
  purchaseDate?: string
  purchaseCost?: number
  mileageAtInstall?: number
  kmAlertThreshold?: number
  treadDepthMm?: number
  notes?: string
}

