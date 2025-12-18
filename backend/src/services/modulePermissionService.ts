import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

// Cache simples em memória para permissões (pode ser substituído por Redis em produção)
const permissionCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

// Limpar cache expirado periodicamente
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of permissionCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) {
      permissionCache.delete(key);
    }
  }
}, 60 * 1000); // Limpar a cada 1 minuto

export interface ModulePermissionData {
  userId: string;
  moduleName: 'japfinance' | 'jappay';
  canAccess?: boolean;
  canCreateRequests?: boolean;
  canViewAllCostCenters?: boolean;
  canViewAllRequests?: boolean;
  canApprove?: boolean;
  canExecutePayments?: boolean;
  departmentIds?: string[];
}

export class ModulePermissionService {
  /**
   * Obter permissões de módulo de um usuário (com cache)
   */
  static async getUserModulePermissions(userId: string, moduleName: 'japfinance' | 'jappay') {
    const cacheKey = `${userId}:${moduleName}`;
    const cached = permissionCache.get(cacheKey);
    
    // Retornar do cache se ainda válido
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      logger.info('📦 DEBUG: Retornando do cache', { userId, moduleName, permission: cached.data });
      return cached.data;
    }

    try {
      logger.info('🔎 DEBUG: Buscando permissão no banco', { userId, moduleName });
      const permission = await prisma.modulePermission.findUnique({
        where: {
          userId_moduleName: {
            userId,
            moduleName,
          },
        },
      });

      logger.info('💾 DEBUG: Permissão encontrada no banco', { 
        userId, 
        moduleName, 
        permission,
        hasPermission: !!permission 
      });

      // Armazenar no cache
      permissionCache.set(cacheKey, { data: permission, timestamp: Date.now() });
      
      return permission;
    } catch (error: any) {
      // Se for erro de tabela não encontrada ou modelo não existe, retornar null
      if (error?.code === 'P2021' || error?.code === 'P2001' || error?.message?.includes('does not exist')) {
        logger.warn('Tabela module_permissions não encontrada ou modelo não existe:', {
          userId,
          moduleName,
          error: error?.message,
        });
        return null;
      }
      
      logger.error('Erro ao buscar permissões de módulo do usuário:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
        stack: error?.stack,
      });
      throw error;
    }
  }

  /**
   * Invalidar cache de permissões para um usuário
   */
  static invalidateCache(userId: string, moduleName?: 'japfinance' | 'jappay') {
    if (moduleName) {
      permissionCache.delete(`${userId}:${moduleName}`);
    } else {
      // Invalidar todos os módulos do usuário
      permissionCache.delete(`${userId}:japfinance`);
      permissionCache.delete(`${userId}:jappay`);
    }
  }

  /**
   * Verificar se usuário tem acesso ao módulo
   */
  static async hasModuleAccess(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        return permission.canAccess ?? false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin tem acesso por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar acesso ao módulo:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      // Em caso de erro, retornar false para segurança
      return false;
    }
  }

  /**
   * Verificar se usuário pode criar solicitações
   */
  static async canCreateRequests(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        return permission.canCreateRequests ?? false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin pode criar solicitações por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de criar solicitações:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode aprovar (compliance)
   */
  static async canApprove(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        return permission.canApprove ?? false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin tem acesso por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de aprovação:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode executar pagamentos (scheduling)
   */
  static async canExecutePayments(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        return permission.canExecutePayments ?? false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin tem acesso por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de executar pagamentos:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode ver todos os centros de custo
   */
  static async canViewAllCostCenters(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        return permission.canViewAllCostCenters ?? false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin tem acesso por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de ver todos os centros de custo:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode ver todas as solicitações (não apenas as próprias)
   */
  static async canViewAllRequests(userId: string, moduleName: 'japfinance' | 'jappay'): Promise<boolean> {
    try {
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Se tem permissão explícita, usar ela
      if (permission) {
        // Se tem canViewAllRequests, retornar true
        if (permission.canViewAllRequests) {
          return true;
        }
        // Se tem canApprove ou canExecutePayments, também pode ver todas (compliance/programação)
        if (permission.canApprove || permission.canExecutePayments) {
          return true;
        }
        return false;
      }
      
      // Se não tem permissão explícita, verificar se é admin
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Admin tem acesso por padrão
      return user?.role === 'admin';
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de ver todas as solicitações:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      return false;
    }
  }

  /**
   * Obter IDs dos departamentos que o usuário pode gerenciar
   * OTIMIZADO: Aceita permission como parâmetro opcional para evitar queries duplicadas
   */
  static async getUserDepartmentIds(
    userId: string, 
    moduleName: 'japfinance' | 'jappay',
    permission?: any,
    userRole?: string
  ): Promise<string[]> {
    try {
      // OTIMIZAÇÃO: Se já temos a permissão e o role, não precisamos buscar o usuário completo
      if (permission && userRole) {
        // Se é admin e não tem permissão explícita, pode ver todos
        if (userRole === 'admin' && !permission) {
          return []; // Admin sem permissão explícita vê todos
        }

        // Se pode ver todos, retorna vazio (sem filtro)
        const canViewAll = permission?.canViewAllCostCenters ?? (userRole === 'admin');
        if (canViewAll) {
          return [];
        }

        // Buscar apenas os IDs necessários (queries mais leves)
        const [managedDepartments, departmentUsers] = await Promise.all([
          prisma.department.findMany({
            where: { managerId: userId },
            select: { id: true }
          }),
          prisma.departmentUser.findMany({
            where: { userId },
            select: { departmentId: true }
          })
        ]);

        const managedDepartmentIds = managedDepartments.map((d: { id: string }) => d.id);
        const memberDepartmentIds = departmentUsers.map((du: { departmentId: string }) => du.departmentId);
        const permissionDepartmentIds = permission?.departmentIds ?? [];

        // Combinar todos os IDs únicos
        const allDepartmentIds = [
          ...managedDepartmentIds,
          ...memberDepartmentIds,
          ...permissionDepartmentIds,
        ];

        return Array.from(new Set(allDepartmentIds));
      }

      // Fallback: buscar tudo se não tivermos os dados
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          role: true,
          managedDepartments: {
            select: { id: true }
          },
          departmentUsers: {
            select: { departmentId: true }
          }
        },
      });

      if (!user) return [];

      // Se é admin e não tem permissão explícita, pode ver todos
      const permissionData = permission || await this.getUserModulePermissions(userId, moduleName);
      if (user.role === 'admin' && !permissionData) {
        return []; // Admin sem permissão explícita vê todos
      }

      // Se pode ver todos, retorna vazio (sem filtro)
      const canViewAll = permissionData?.canViewAllCostCenters ?? (user.role === 'admin');
      if (canViewAll) {
        return [];
      }

      // Buscar departamentos do gestor
      const managedDepartmentIds = user.managedDepartments.map((d: { id: string }) => d.id);

      // Buscar departamentos onde o usuário é membro
      const memberDepartmentIds = user.departmentUsers.map((du: { departmentId: string }) => du.departmentId);

      // Buscar departamentos específicos da permissão
      const permissionDepartmentIds = permissionData?.departmentIds ?? [];

      // Combinar todos os IDs únicos
      const allDepartmentIds = [
        ...managedDepartmentIds,
        ...memberDepartmentIds,
        ...permissionDepartmentIds,
      ];

      return Array.from(new Set(allDepartmentIds));
    } catch (error: any) {
      logger.error('Erro ao buscar IDs de departamentos do usuário:', {
        userId,
        moduleName,
        error: error?.message,
        code: error?.code,
      });
      // Retornar array vazio em caso de erro para não quebrar o fluxo
      return [];
    }
  }

  /**
   * Criar ou atualizar permissões de módulo
   */
  static async upsertModulePermission(data: ModulePermissionData) {
    // Invalidar cache antes de atualizar
    this.invalidateCache(data.userId, data.moduleName);
    
    const permission = await prisma.modulePermission.upsert({
      where: {
        userId_moduleName: {
          userId: data.userId,
          moduleName: data.moduleName,
        },
      },
      update: {
        canAccess: data.canAccess ?? false,
        canCreateRequests: data.canCreateRequests ?? false,
        canViewAllCostCenters: data.canViewAllCostCenters ?? false,
        canViewAllRequests: (data as any).canViewAllRequests ?? false,
        canApprove: data.canApprove ?? false,
        canExecutePayments: data.canExecutePayments ?? false,
        departmentIds: data.departmentIds ?? [],
      },
      create: {
        userId: data.userId,
        moduleName: data.moduleName,
        canAccess: data.canAccess ?? false,
        canCreateRequests: data.canCreateRequests ?? false,
        canViewAllCostCenters: data.canViewAllCostCenters ?? false,
        canViewAllRequests: (data as any).canViewAllRequests ?? false,
        canApprove: data.canApprove ?? false,
        canExecutePayments: data.canExecutePayments ?? false,
        departmentIds: data.departmentIds ?? [],
      },
    });

    logger.info('Permissão de módulo atualizada', {
      userId: data.userId,
      moduleName: data.moduleName,
    });

    return permission;
  }

  /**
   * Listar todas as permissões de módulo
   */
  static async listModulePermissions(moduleName?: 'japfinance' | 'jappay') {
    const where = moduleName ? { moduleName } : {};

    const permissions = await prisma.modulePermission.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        user: {
          name: 'asc',
        },
      },
    });

    return permissions;
  }

  /**
   * Deletar permissão de módulo
   */
  static async deleteModulePermission(userId: string, moduleName: 'japfinance' | 'jappay') {
    await prisma.modulePermission.delete({
      where: {
        userId_moduleName: {
          userId,
          moduleName,
        },
      },
    });

    logger.info('Permissão de módulo deletada', { userId, moduleName });
  }
}

