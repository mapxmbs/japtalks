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

// Mock do vehicleApi para o catálogo de serviços
vi.mock('@/services/vehicleApi', () => ({
  vehicleApi: {
    listPreventiveServices: vi.fn().mockResolvedValue([]),
    createPreventiveService: vi.fn().mockResolvedValue({ id: '1', name: 'Test' }),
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

    expect(screen.getByRole('heading', { name: /registrar manutenção/i })).toBeInTheDocument();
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

    const submitButton = screen.getByRole('button', { name: /^Registrar Manutenção$/i });
    await user.click(submitButton);

    await waitFor(() => {
      const errorMessages = screen.getAllByText('Selecione um veículo');
      expect(errorMessages.length).toBeGreaterThanOrEqual(1);
      const errorP = errorMessages.find((el) => el.getAttribute('class')?.includes('text-red-600'));
      expect(errorP).toBeDefined();
    }, { timeout: 2000 });
    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('deve exibir Total Geral formatado em moeda', () => {
    render(
      <MaintenanceForm
        isOpen={true}
        onClose={mockOnClose}
        onSubmit={mockOnSubmit}
        vehicles={mockVehicles}
      />
    );
    const totalEl = screen.getByTestId('maintenance-total-geral');
    expect(totalEl).toBeInTheDocument();
    expect(totalEl.textContent).toMatch(/R\$\s*[\d.,]+/);
  });
});
