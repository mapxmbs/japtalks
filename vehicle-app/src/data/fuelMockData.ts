// Mock data for Fuel Dashboard - isolado para fácil remoção quando backend suportar

export const mockFuelKpis = {
  totalSpentMonth: 14250.0,
  totalSpentPreviousMonth: 12723.21,
  averageConsumption: 3.8,
  previousAverageConsumption: 3.6,
  totalVolume: 2450,
  predominantFuel: 'Diesel S10',
  veloeStatus: 'online' as const,
};

export const mockFuelChartData = [
  { month: 'Set', amount: 9800 },
  { month: 'Out', amount: 11200 },
  { month: 'Nov', amount: 10500 },
  { month: 'Dez', amount: 12800 },
  { month: 'Jan', amount: 13100 },
  { month: 'Fev', amount: 14250 },
];

export const mockVehicleConsumption = [
  { plate: 'ABC-1234', model: 'Volvo FH 540', kmPerLiter: 2.9, status: 'below' as const },
  { plate: 'XYZ-9876', model: 'Scania R450', kmPerLiter: 4.1, status: 'efficient' as const },
  { plate: 'JAP-5555', model: 'Mercedes Actros', kmPerLiter: 3.5, status: 'average' as const },
];
