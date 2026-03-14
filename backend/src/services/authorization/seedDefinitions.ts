import { prisma } from '../../lib/prisma';

/** Prisma client com modelos do sistema de permissões */
const db = prisma as typeof prisma & {
  permissionDefinition: { upsert: (args: { where: { key: string }; create: Record<string, unknown>; update: Record<string, unknown> }) => Promise<unknown> };
};

/** Definições padrão do módulo vehicle (JapFleet) para permission_definitions */
export const VEHICLE_PERMISSION_DEFINITIONS = [
  { key: 'vehicle.fleet.view', module: 'vehicle', section: 'fleet', action: 'view', description: 'Ver frota de veículos' },
  { key: 'vehicle.fleet.create', module: 'vehicle', section: 'fleet', action: 'create', description: 'Incluir veículo' },
  { key: 'vehicle.fleet.edit', module: 'vehicle', section: 'fleet', action: 'edit', description: 'Editar veículo' },
  { key: 'vehicle.fleet.delete', module: 'vehicle', section: 'fleet', action: 'delete', description: 'Excluir veículo' },
  { key: 'vehicle.maintenance.view', module: 'vehicle', section: 'maintenance', action: 'view', description: 'Ver manutenções' },
  { key: 'vehicle.maintenance.create', module: 'vehicle', section: 'maintenance', action: 'create', description: 'Registrar manutenção' },
  { key: 'vehicle.maintenance.edit', module: 'vehicle', section: 'maintenance', action: 'edit', description: 'Editar manutenção' },
  { key: 'vehicle.maintenance.delete', module: 'vehicle', section: 'maintenance', action: 'delete', description: 'Excluir manutenção' },
  { key: 'vehicle.fuel.view', module: 'vehicle', section: 'fuel', action: 'view', description: 'Ver abastecimentos' },
  { key: 'vehicle.fuel.create', module: 'vehicle', section: 'fuel', action: 'create', description: 'Registrar abastecimento' },
  { key: 'vehicle.fuel.edit', module: 'vehicle', section: 'fuel', action: 'edit', description: 'Editar abastecimento' },
  { key: 'vehicle.fuel.delete', module: 'vehicle', section: 'fuel', action: 'delete', description: 'Excluir abastecimento' },
  { key: 'vehicle.checklist.view', module: 'vehicle', section: 'checklist', action: 'view', description: 'Acessar seção checklist' },
  { key: 'vehicle.checklist.perform', module: 'vehicle', section: 'checklist', action: 'perform', description: 'Realizar checklist' },
  { key: 'vehicle.checklist.view_history', module: 'vehicle', section: 'checklist', action: 'view_history', description: 'Ver histórico de checklists' },
  { key: 'vehicle.checklist.view_all', module: 'vehicle', section: 'checklist', action: 'view_all', description: 'Ver todos os checklists' },
  { key: 'vehicle.checklist.create', module: 'vehicle', section: 'checklist', action: 'create', description: 'Gerenciar templates/configs' },
  { key: 'vehicle.checklist.edit', module: 'vehicle', section: 'checklist', action: 'edit', description: 'Editar configurações checklist' },
  { key: 'vehicle.checklist.delete', module: 'vehicle', section: 'checklist', action: 'delete', description: 'Excluir configurações checklist' },
  { key: 'vehicle.reports.view', module: 'vehicle', section: 'reports', action: 'view', description: 'Ver relatórios' },
  { key: 'vehicle.map.view', module: 'vehicle', section: 'map', action: 'view', description: 'Acessar mapa' },
  { key: 'vehicle.settings.manage', module: 'vehicle', section: 'settings', action: 'manage', description: 'Gerenciar permissões do JapFleet' },
  { key: 'vehicle.routes.view', module: 'vehicle', section: 'routes', action: 'view', description: 'Ver rotas' },
  { key: 'vehicle.routes.create', module: 'vehicle', section: 'routes', action: 'create', description: 'Criar rota' },
  { key: 'vehicle.routes.edit', module: 'vehicle', section: 'routes', action: 'edit', description: 'Editar rota' },
  { key: 'vehicle.routes.delete', module: 'vehicle', section: 'routes', action: 'delete', description: 'Excluir rota' },
  { key: 'vehicle.dashboard.view', module: 'vehicle', section: 'dashboard', action: 'view', description: 'Ver resumo/dashboard' },
  { key: 'vehicle.alerts.view', module: 'vehicle', section: 'alerts', action: 'view', description: 'Ver alertas' },
  { key: 'vehicle.alerts.manage', module: 'vehicle', section: 'alerts', action: 'manage', description: 'Confirmar/resolver alertas' },
  { key: 'vehicle.audit.view', module: 'vehicle', section: 'audit', action: 'view', description: 'Ver auditoria de combustível' },
  { key: 'vehicle.distribution.access', module: 'vehicle', section: 'distribution', action: 'access', description: 'Acessar módulo JapDistribution' },
  { key: 'vehicle.dock.access', module: 'vehicle', section: 'dock', action: 'access', description: 'Acessar módulo JapDock' },
  { key: 'vehicle.load.access', module: 'vehicle', section: 'load', action: 'access', description: 'Acessar módulo JapLoad' },
];

export async function seedVehiclePermissionDefinitions(): Promise<void> {
  for (const def of VEHICLE_PERMISSION_DEFINITIONS) {
    await db.permissionDefinition.upsert({
      where: { key: def.key },
      create: { ...def, isActive: true },
      update: { description: def.description, module: def.module, section: def.section, action: def.action },
    });
  }
}
