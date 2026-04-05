import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { RecentAlerts } from '../resumo/RecentAlerts';
import { vehicleApi } from '@/services/vehicleApi';

// Mock do vehicleApi
vi.mock('@/services/vehicleApi', () => ({
  vehicleApi: {
    getAlerts: vi.fn(),
    resolveAlert: vi.fn(),
    resolveAllAlerts: vi.fn(),
  },
}));

// Mock do toast
vi.mock('react-hot-toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('RecentAlerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deve exibir loading inicial e chamar getAlerts ao montar', () => {
    (vehicleApi.getAlerts as any).mockImplementation(() => new Promise(() => {}));
    
    render(<RecentAlerts />);
    
    expect(screen.getByText(/alertas recentes/i)).toBeInTheDocument();
    expect(vehicleApi.getAlerts).toHaveBeenCalledTimes(1);
  });

  it('deve exibir lista de alertas quando carregados', async () => {
    const mockAlerts = [
      {
        id: 'alert-1',
        type: 'danger' as const,
        title: 'Alerta de teste',
        description: 'Descrição do alerta',
        time: new Date().toISOString(),
      },
    ];

    (vehicleApi.getAlerts as any).mockResolvedValue(mockAlerts);

    render(<RecentAlerts />);

    await waitFor(() => {
      expect(screen.getByText('Alerta de teste')).toBeInTheDocument();
    });
  });

  it('deve exibir mensagem quando não há alertas', async () => {
    (vehicleApi.getAlerts as any).mockResolvedValue([]);

    render(<RecentAlerts />);

    await waitFor(() => {
      expect(screen.getByText(/nenhum alerta recente/i)).toBeInTheDocument();
    });
  });
});
