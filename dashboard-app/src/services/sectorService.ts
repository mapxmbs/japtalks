import { ApiClient, ErrorHandler } from '@japhub/shared';

const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  if (envURL) {
    return envURL.endsWith('/api')
      ? envURL
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

function authHeaders(json = true): HeadersInit {
  const h: HeadersInit = {};
  const token = localStorage.getItem('japhub_token');
  if (token) h['Authorization'] = `Bearer ${token}`;
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function request<T>(url: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(url, opts);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `HTTP ${res.status}: ${res.statusText}`);
  }
  const result = await res.json();
  return result.data ?? result;
}

// ─── Interfaces ───

export interface Sector {
  id: string;
  name: string;
  description?: string;
  color: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count?: {
    forms: number;
    members: number;
  };
}

export interface CreateSectorData {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
}

export interface UpdateSectorData {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  isActive?: boolean;
}

export interface SectorMember {
  id: string;
  sectorId: string;
  userId: string;
  role: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    picture?: string | null;
  };
}

export interface SearchUser {
  id: string;
  name: string;
  email: string;
  picture?: string | null;
}

export interface SectorForm {
  id: string;
  title: string;
  isPublished: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface SectorDetail extends Sector {
  forms: SectorForm[];
  members: SectorMember[];
}

// ─── Service ───

class SectorService {
  private apiClient: ApiClient;
  private errorHandler: ErrorHandler;

  constructor() {
    this.apiClient = new ApiClient({
      baseURL: API_BASE_URL,
      timeout: 10000,
      retries: 3,
      retryDelay: 1000,
    });
    this.errorHandler = ErrorHandler.getInstance();
  }

  async getSectors(includeInactive = false): Promise<Sector[]> {
    return request<Sector[]>(
      `${API_BASE_URL}/sectors?includeInactive=${includeInactive}`,
      { headers: authHeaders() }
    );
  }

  async getSector(id: string): Promise<SectorDetail> {
    return request<SectorDetail>(
      `${API_BASE_URL}/sectors/${id}`,
      { headers: authHeaders() }
    );
  }

  async createSector(data: CreateSectorData): Promise<Sector> {
    return request<Sector>(`${API_BASE_URL}/sectors`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
  }

  async updateSector(id: string, data: UpdateSectorData): Promise<Sector> {
    return request<Sector>(`${API_BASE_URL}/sectors/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    });
  }

  async deleteSector(id: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/sectors/${id}`, {
      method: 'DELETE',
      headers: authHeaders(false),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  async toggleSector(id: string): Promise<Sector> {
    return request<Sector>(`${API_BASE_URL}/sectors/${id}/toggle`, {
      method: 'PATCH',
      headers: authHeaders(false),
    });
  }

  // ─── Membros ───

  async getSectorMembers(sectorId: string): Promise<SectorMember[]> {
    return request<SectorMember[]>(
      `${API_BASE_URL}/sectors/${sectorId}/members`,
      { headers: authHeaders() }
    );
  }

  async addSectorMember(sectorId: string, userId: string, role: string): Promise<SectorMember> {
    return request<SectorMember>(`${API_BASE_URL}/sectors/${sectorId}/members`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ userId, role }),
    });
  }

  async removeSectorMember(sectorId: string, userId: string): Promise<void> {
    const res = await fetch(`${API_BASE_URL}/sectors/${sectorId}/members/${userId}`, {
      method: 'DELETE',
      headers: authHeaders(false),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  // ─── Busca de usuários ───

  async searchUsers(query: string): Promise<SearchUser[]> {
    if (query.trim().length < 2) return [];
    return request<SearchUser[]>(
      `${API_BASE_URL}/sectors/users/search?q=${encodeURIComponent(query)}`,
      { headers: authHeaders() }
    );
  }
}

export const sectorService = new SectorService();
