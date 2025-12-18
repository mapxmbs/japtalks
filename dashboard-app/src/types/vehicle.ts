export interface Vehicle {
  id: string
  plate: string
  brand: string
  model: string
  year: number
  color?: string
  chassis?: string
  currentMileage: number
  status: 'active' | 'inactive' | 'maintenance'
  createdAt: string
  updatedAt: string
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


