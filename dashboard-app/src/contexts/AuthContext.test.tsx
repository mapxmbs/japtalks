import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';

// ─── Mocks externos ────────────────────────────────────────────────────────
vi.mock('../services/googleAuth', () => ({
  googleAuthService: {
    initialize: vi.fn(),
    signOut: vi.fn(),
    renderButton: vi.fn(),
    getAccessToken: vi.fn().mockReturnValue(null),
  },
}));

vi.mock('../services/sharedApiClient', () => ({
  sharedApiClient: {
    get: vi.fn(),
    post: vi.fn(),
    setAuthToken: vi.fn(),
    clearAuthToken: vi.fn(),
  },
}));

// Mock das funções utilitárias do shared que o AuthContext usa
vi.mock('@japhub/shared', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@japhub/shared')>();
  return {
    ...actual,
    redirectTo: { login: vi.fn(), dashboard: vi.fn() },
    getToken: vi.fn().mockReturnValue(null),
    getUser: vi.fn().mockReturnValue(null),
    clearAuth: vi.fn(),
    isTokenExpired: vi.fn().mockReturnValue(false),
  };
});

import { AuthProvider, useAuth } from './AuthContext';

// ─── Componente auxiliar ───────────────────────────────────────────────────
const AuthConsumer: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div data-testid="loading">Carregando...</div>;
  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'autenticado' : 'não autenticado'}</div>
      {user && <div data-testid="user-name">{user.name}</div>}
    </div>
  );
};

// ─── Testes ────────────────────────────────────────────────────────────────
describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disponibiliza isLoading=true no estado inicial', () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    // No primeiro render o estado é de carregamento
    expect(screen.getByTestId('loading')).toBeInTheDocument();
  });

  it('sem token: fica não autenticado após inicialização', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.queryByTestId('loading')).not.toBeInTheDocument();
    }, { timeout: 2000 });

    expect(screen.getByTestId('auth-status')).toHaveTextContent('não autenticado');
  });

  it('lança erro quando useAuth é usado fora do AuthProvider', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<AuthConsumer />);
    }).toThrow('useAuth deve ser usado dentro de um AuthProvider');

    consoleError.mockRestore();
  });

  it('o contexto expõe as propriedades esperadas', async () => {
    const receivedProps: string[] = [];

    const PropsInspector: React.FC = () => {
      const ctx = useAuth();
      receivedProps.push(...Object.keys(ctx));
      return null;
    };

    render(
      <AuthProvider>
        <PropsInspector />
      </AuthProvider>
    );

    const required = ['user', 'isAuthenticated', 'isLoading', 'logout'];
    for (const prop of required) {
      expect(receivedProps).toContain(prop);
    }
  });
});
