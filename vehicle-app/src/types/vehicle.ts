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
  expenseVariationPercent: number
}

export interface FuelStats {
  totalLiters: number
  totalAmount: number
  count: number
  totalSpentMonth: number
  totalSpentPreviousMonth: number
  totalVolumeMonth: number
  monthlyChart: Array<{ month: string; amount: number }>
  vehicleRanking: Array<{ vehicleId: string; plate: string; model: string; kmPerLiter: number }>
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
