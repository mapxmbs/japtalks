import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FleetVehicleCard } from '../fleet/FleetVehicleCard';
import { Vehicle } from '@/types/vehicle';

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
