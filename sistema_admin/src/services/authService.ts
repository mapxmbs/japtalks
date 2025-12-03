import { api } from './api';
import { LoginResponse, User } from '../types/user';

class AuthService {
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await api.post<any>('/auth/login', { email, password });
    // O backend retorna { success: true, data: { user, token } }
    // Retornar apenas o objeto { user, token }
    return response.data.data;
  }

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  }

  async getCurrentUser(): Promise<User> {
    // Usa o endpoint de login tradicional: /api/auth/me
    const response = await api.get<any>('/auth/me');
    // O backend retorna { success: true, data: user }
    // Retornar apenas o objeto user
    return response.data.data;
  }

  async refreshToken(): Promise<LoginResponse | null> {
    // Login tradicional não tem refresh token
    // Retorna null para forçar novo login
    return null;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await api.post('/auth/change-password', {
      currentPassword,
      newPassword
    });
  }

  async resetPassword(email: string): Promise<void> {
    await api.post('/auth/reset-password', { email });
  }

  async confirmResetPassword(token: string, newPassword: string): Promise<void> {
    await api.post('/auth/confirm-reset-password', {
      token,
      newPassword
    });
  }
}

export const authService = new AuthService();
