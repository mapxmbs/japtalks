export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  role: UserRole;
  domain: string;
  createdAt: string;
  updatedAt: string;
}

export enum UserRole {
  ADMIN = 'admin',
  USER = 'user'
}

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
}

export interface GoogleAuthResponse {
  user: User;
  token: string;
  refreshToken: string;
}
