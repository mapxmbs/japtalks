export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  department?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  token: string;
}

export interface UserCreateRequest {
  email: string;
  name: string;
  password: string;
  role: 'admin' | 'user';
  department?: string;
}

export interface UserUpdateRequest {
  name?: string;
  email?: string;
  role?: 'admin' | 'user';
  department?: string;
  isActive?: boolean;
  changePassword?: boolean;
  newPassword?: string;
}
