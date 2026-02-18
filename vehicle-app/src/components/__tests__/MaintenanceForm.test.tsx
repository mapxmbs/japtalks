import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MaintenanceForm } from '../vehicles/MaintenanceForm';
import { Vehicle } from '@/types/vehicle';

// Mock do toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('MaintenanceForm', () => {
  const mockVehicles: Vehicle[] = [
    {
      id: 'vehicle-1',
      plate: 'ABC1234',
      brand: 'Volvo',
      model: 'FH',
      year: 2023,
      currentMileage: 50000,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const mockOnSubmit = vi.fn();
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve renderizar formulário quando aberto', () => {
    render(
      <MaintenanceForm
        isOpen={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        vehicles={mockVehicles}
      />
    );

    expect(screen.getByText(/registrar manutenção/i)).toBeInTheDocument();
  });

  it('não deve renderizar quando fechado', () => {
    const { container } = render(
      <MaintenanceForm
        isOpen={false}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        vehicles={mockVehicles}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('deve validar campos obrigatórios', async () => {
    const user = userEvent.setup();

    render(
      <MaintenanceForm
        isOpen={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        vehicles={mockVehicles}
      />
    );

    const submitButton = screen.getByRole('button', { name: /registrar manutenção/i });
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/selecione um veículo/i)).toBeInTheDocument();
    });
  });
});
