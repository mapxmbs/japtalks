import { ApiClient, ErrorHandler } from '@japhub/shared';

// Função auxiliar para garantir que o baseURL sempre termine com /api
const getApiBaseURL = (): string => {
  const envURL = import.meta.env.VITE_API_BASE_URL;
  
  if (envURL) {
    // Se a variável de ambiente existe, garantir que termine com /api
    return envURL.endsWith('/api') 
      ? envURL 
      : `${envURL.replace(/\/$/, '')}/api`;
  }
  
  // Fallback padrão com /api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiBaseURL();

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

class SectorService {
  private apiClient: ApiClient;
  private errorHandler: ErrorHandler;

  constructor() {
    this.apiClient = new ApiClient({
      baseURL: API_BASE_URL,
      timeout: 10000,
      retries: 3,
      retryDelay: 1000
    });
    
    this.errorHandler = ErrorHandler.getInstance();
  }

  // Listar todos os setores
  async getSectors(includeInactive = false): Promise<Sector[]> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors?includeInactive=${includeInactive}`, {
        headers
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Erro ao buscar setores:', error);
      throw error;
    }
  }

  // Obter setor específico
  async getSector(id: string): Promise<Sector> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json'
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors/${id}`, {
        headers
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Erro ao buscar setor:', error);
      throw error;
    }
  }

  // Criar novo setor
  async createSector(data: CreateSectorData): Promise<Sector> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Erro ao criar setor:', error);
      throw error;
    }
  }

  // Atualizar setor
  async updateSector(id: string, data: UpdateSectorData): Promise<Sector> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors/${id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(data)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Erro ao atualizar setor:', error);
      throw error;
    }
  }

  // Excluir setor
  async deleteSector(id: string): Promise<void> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {};
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors/${id}`, {
        method: 'DELETE',
        headers
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Erro ao excluir setor:', error);
      throw error;
    }
  }

  // Ativar/Desativar setor
  async toggleSector(id: string): Promise<Sector> {
    try {
      const token = localStorage.getItem('japhub_token');
      const headers: HeadersInit = {};
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      
      const response = await fetch(`${API_BASE_URL}/sectors/${id}/toggle`, {
        method: 'PATCH',
        headers
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Erro ao alternar setor:', error);
      throw error;
    }
  }
}

export const sectorService = new SectorService();
