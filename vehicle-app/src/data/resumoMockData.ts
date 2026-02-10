// Mock data for Resumo Dashboard - isolado para fácil remoção quando backend suportar

export const mockResumoKpis = {
  totalVehicles: 142,
  newVehiclesThisMonth: 4,
  inMaintenance: 8,
  criticalMaintenance: 2,
  avgConsumption: 2.4,
  consumptionChange: -1.2,
  monthlyExpense: 45000,
  budgetStatus: 'within' as const, // 'within' | 'over'
};

export const mockMaintenanceCostData = [
  { month: 'Jan', amount: 32000 },
  { month: 'Fev', amount: 41000 },
  { month: 'Mar', amount: 38000 },
  { month: 'Abr', amount: 45000 },
  { month: 'Mai', amount: 42000 },
  { month: 'Jun', amount: 45000 },
];

export const mockFuelEfficiencyData = [
  { week: 'Sem 1', avg: 2.2 },
  { week: 'Sem 2', avg: 2.3 },
  { week: 'Sem 3', avg: 2.4 },
  { week: 'Sem 4', avg: 2.4 },
];

export const mockAlerts = [
  {
    id: '1',
    type: 'danger' as const,
    title: 'Manutenção Atrasada - Veículo B-44',
    description: 'Troca de óleo vencida há 2 dias',
    time: 'Hoje, 09:30',
  },
  {
    id: '2',
    type: 'warning' as const,
    title: 'Consumo Elevado - Rota SP-RJ',
    description: 'Média 15% acima do esperado',
    time: 'Ontem, 16:45',
  },
];

export const mockFleetVehicles = [
  { id: 'v1', label: 'Veículo A-102', color: 'green' as const, top: '25%', left: '25%', animate: true },
  { id: 'v2', label: 'Veículo C-78', color: 'blue' as const, top: '50%', left: '50%', animate: false },
  { id: 'v3', label: 'Veículo D-15', color: 'yellow' as const, top: '66%', left: '75%', animate: false },
];
