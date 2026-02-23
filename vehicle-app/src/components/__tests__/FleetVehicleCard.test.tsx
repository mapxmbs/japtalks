import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FleetVehicleCard, calculateHealth, getHealthColor } from '../fleet/FleetVehicleCard';
import { Vehicle, Maintenance } from '@/types/vehicle';

describe('FleetVehicleCard', () => {
  const mockVehicle: Vehicle = {
    id: 'vehicle-1',
    plate: 'ABC1234',
    brand: 'Volvo',
    model: 'FH',
    year: 2023,
    currentMileage: 50000,
    status: 'active',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  it('deve renderizar informações do veículo', () => {
    render(
      <FleetVehicleCard
        vehicle={mockVehicle}
        onViewDetails={() => {}}
        onNewLog={() => {}}
      />
    );

    expect(screen.getByText('ABC1234')).toBeInTheDocument();
    expect(screen.getByText(/volvo.*fh.*2023/i)).toBeInTheDocument();
  });

  it('deve exibir botões de ação', () => {
    render(
      <FleetVehicleCard
        vehicle={mockVehicle}
        onViewDetails={() => {}}
        onNewLog={() => {}}
      />
    );

    expect(screen.getByText(/ver detalhes/i)).toBeInTheDocument();
    expect(screen.getByText(/registrar manutenção/i)).toBeInTheDocument();
  });
});

describe('calculateHealth', () => {
  it('deve retornar null quando não há manutenção', () => {
    const vehicle: Vehicle = {
      id: 'vehicle-1',
      plate: 'ABC1234',
      brand: 'Volvo',
      model: 'FH',
      year: 2023,
      currentMileage: 50000,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const health = calculateHealth(vehicle);
    expect(health).toBeNull();
  });

  it('deve calcular saúde baseado em dias desde última manutenção', () => {
    const vehicle: Vehicle = {
      id: 'vehicle-1',
      plate: 'ABC1234',
      brand: 'Volvo',
      model: 'FH',
      year: 2023,
      currentMileage: 50000,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const maintenance: Maintenance = {
      id: 'maintenance-1',
      vehicleId: 'vehicle-1',
      date: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 dias atrás
      mileage: 49000,
      type: 'preventive',
      description: 'Revisão',
      serviceProvider: 'Oficina',
      totalCost: 1000,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const health = calculateHealth(vehicle, maintenance);
    expect(health).toBeGreaterThan(0);
    expect(health).toBeLessThanOrEqual(100);
  });
});

describe('getHealthColor', () => {
  it('deve retornar cor verde para saúde >= 70', () => {
    expect(getHealthColor(95)).toBe('bg-green-500');
    expect(getHealthColor(70)).toBe('bg-green-500');
  });

  it('deve retornar cor amarela para saúde entre 40 e 69', () => {
    expect(getHealthColor(65)).toBe('bg-yellow-500');
    expect(getHealthColor(40)).toBe('bg-yellow-500');
  });

  it('deve retornar cor vermelha para saúde < 40', () => {
    expect(getHealthColor(35)).toBe('bg-red-500');
    expect(getHealthColor(10)).toBe('bg-red-500');
  });
});
