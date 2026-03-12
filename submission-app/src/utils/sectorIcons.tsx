import type { ComponentType } from 'react'
import {
  Users,
  DollarSign,
  Truck,
  Settings,
  ClipboardList,
  Megaphone,
  Building2,
  FolderOpen,
} from 'lucide-react'

/** Mapa por nome do setor (lowercase) para ícone Lucide */
const iconBySectorName: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  'rh': Users,
  'recursos humanos': Users,
  'departamento pessoal': Users,
  'financeiro': DollarSign,
  'financas': DollarSign,
  'logistica': Truck,
  'logística': Truck,
  'infraestrutura': Settings,
  'inovacao': ClipboardList,
  'inovação': ClipboardList,
  'marketing': Megaphone,
  'comercial': Building2,
  'vendas': Building2,
  'tecnologia': FolderOpen,
  'boa vista': FolderOpen,
}

/** Mapa por ícone do setor (campo icon da API/mock) */
const iconBySectorIcon: Record<string, ComponentType<{ className?: string; strokeWidth?: number }>> = {
  users: Users,
  dollar: DollarSign,
  truck: Truck,
  settings: Settings,
  clipboard: ClipboardList,
  megaphone: Megaphone,
  building: Building2,
  folder: FolderOpen,
}

export type SectorIconComponent = ComponentType<{ className?: string; strokeWidth?: number }>

/**
 * Retorna o componente de ícone para um setor.
 * Usa sector.icon se existir, senão sector.name (normalizado).
 */
export function getSectorIcon(sector: { name: string; icon?: string }): SectorIconComponent {
  const byIcon = sector.icon && iconBySectorIcon[sector.icon.toLowerCase().trim()]
  if (byIcon) return byIcon
  const key = sector.name.toLowerCase().trim()
  return iconBySectorName[key] || FolderOpen
}
