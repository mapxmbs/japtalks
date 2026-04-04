import type { ModulePermission } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

// Cache simples em memória para permissões (pode ser substituído por Redis em produção)
const permissionCache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 1 * 60 * 1000; // 1 minuto — após admin alterar permissões, o usuário vê a mudança ao recarregar em até 1 min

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
  moduleName: SupportedModuleName;
  canAccess?: boolean;
  canCreateRequests?: boolean;
  canViewAllCostCenters?: boolean;
  canViewAllRequests?: boolean;
  canApprove?: boolean;
  canExecutePayments?: boolean;
  // Permissões específicas por rota do JAPPAY
  canAccessDashboard?: boolean;
  canAccessCompliance?: boolean;
  canAccessScheduling?: boolean;
  canAccessAccountsPayable?: boolean;
  canAccessAccountsPaid?: boolean;
  canAccessCardExpenses?: boolean;
  canAccessSubscriptions?: boolean;
  canViewAllSubscriptions?: boolean;
  departmentIds?: string[];

  // Permissões específicas do módulo JAPReceive (Cobrança)
  canAccessJapReceive?: boolean;
  canAccessJapReceiveAdmin?: boolean;
  canAccessJapReceiveDashboard?: boolean;
  canAccessJapReceiveTitulos?: boolean;
  canAccessJapReceiveRecebiveis?: boolean;
  canAccessJapReceiveConciliacao?: boolean;
  canAccessJapReceiveBaixas?: boolean;
  canAccessJapReceiveSerasa?: boolean;
  canAccessJapReceiveJuridico?: boolean;
  canAccessJapReceiveAuditoria?: boolean;

  canAccessJapDailyExecutive?: boolean;
  canAccessJapDailyTeam?: boolean;
  canAccessJapDailyMeetings?: boolean;
  canAccessJapDailyOrganizer?: boolean;
  // Campos de escopo para Gestão de Assinaturas / tabelas
  allowedSectors?: string[]; // Setores permitidos para ver assinaturas (legado)
  allowedDepartmentIds?: string[]; // IDs dos departamentos que pode ver nas assinaturas
}

export type SupportedModuleName = 'japfinance' | 'jappay' | 'japreceive' | 'japdaily';

/**
 * Serviço de permissões por módulo (japfinance, jappay, japreceive, japdaily).
 */
export class ModulePermissionService {
  /**
   * Obter permissões de módulo de um usuário (com cache)
   */
  static async getUserModulePermissions(userId: string, moduleName: SupportedModuleName) {
    if (!userId || !moduleName) {
      logger.warn('getUserModulePermissions chamado com userId ou moduleName inválido', { userId, moduleName });
      return null;
    }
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
      if (
        error?.code === 'P2021' || error?.code === 'P2001' || error?.code === 'P2022' ||
        error?.message?.includes('does not exist') || error?.message?.includes('column')
      ) {
        logger.warn('Erro de schema em module_permissions (coluna ou tabela ausente):', {
          userId,
          moduleName,
          error: error?.message,
          code: error?.code,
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
  static invalidateCache(userId: string, moduleName?: SupportedModuleName) {
    if (moduleName) {
      const cacheKey = `${userId}:${moduleName}`;
      const deleted = permissionCache.delete(cacheKey);
      logger.info('🗑️ Cache invalidado', {
        userId,
        moduleName,
        cacheKey,
        wasDeleted: deleted,
        cacheSize: permissionCache.size,
      });
    } else {
      // Invalidar todos os módulos do usuário
      const japfinanceKey = `${userId}:japfinance`;
      const jappayKey = `${userId}:jappay`;
      const japreceiveKey = `${userId}:japreceive`;
      const japdailyKey = `${userId}:japdaily`;
      const deleted1 = permissionCache.delete(japfinanceKey);
      const deleted2 = permissionCache.delete(jappayKey);
      const deleted3 = permissionCache.delete(japreceiveKey);
      const deleted4 = permissionCache.delete(japdailyKey);
      logger.info('🗑️ Cache invalidado (todos os módulos)', {
        userId,
        japfinanceDeleted: deleted1,
        jappayDeleted: deleted2,
        japreceiveDeleted: deleted3,
        japdailyDeleted: deleted4,
        cacheSize: permissionCache.size,
      });
    }
  }

  /**
   * Verificar se usuário tem acesso ao módulo
   */
  static async hasModuleAccess(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre tem acesso)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccess || false;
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
  static async canCreateRequests(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre pode criar)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canCreateRequests || false;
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
  static async canApprove(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre pode aprovar)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canApprove || false;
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
  static async canExecutePayments(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre pode executar pagamentos)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canExecutePayments || false;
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
  static async canViewAllCostCenters(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre pode ver todos os centros de custo)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canViewAllCostCenters || false;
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
  static async canViewAllRequests(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      // Verificar se é admin primeiro (sempre pode ver todas as solicitações)
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      // Se não é admin, verificar permissão explícita
      const permission = await this.getUserModulePermissions(userId, moduleName);
      
      // Pode ver todas se tem a permissão explícita OU se pode aprovar/executar
      return permission?.canViewAllRequests || permission?.canApprove || permission?.canExecutePayments || false;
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
    moduleName: SupportedModuleName,
    permission?: any,
    userRole?: string
  ): Promise<string[]> {
    try {
      // JAPBudget e JAPReceive: usar apenas departmentIds da permissão (sem lógica de gestor/membro)
      if (moduleName === 'japfinance' || moduleName === 'japreceive' || moduleName === 'japdaily') {
        // Se já temos a permissão, usar diretamente
        if (permission) {
          return permission.departmentIds ?? [];
        }
        
        // Buscar permissão do módulo
        const permissionData = await this.getUserModulePermissions(userId, moduleName);
        return permissionData?.departmentIds ?? [];
      }

      // Módulo JAPPay: manter lógica atual com canViewAllCostCenters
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

        // Se tem departmentIds configurados na permissão, usar apenas esses (não combinar com gestor/membro)
        // Isso permite controle granular: se admin configurou departamentos específicos, usar apenas esses
        const permissionDepartmentIds = permission?.departmentIds ?? [];
        if (permissionDepartmentIds.length > 0) {
          logger.info('🔍 [DEBUG] Usando apenas departmentIds da permissão (não combinando com gestor/membro)', {
            userId,
            moduleName,
            permissionDepartmentIds,
          });
          return permissionDepartmentIds;
        }

        // Se não tem departmentIds configurados, buscar departamentos onde é gestor ou membro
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

        // Combinar gestor e membro
        const allDepartmentIds = [
          ...managedDepartmentIds,
          ...memberDepartmentIds,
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

      // Se tem departmentIds configurados na permissão, usar apenas esses (não combinar com gestor/membro)
      // Isso permite controle granular: se admin configurou departamentos específicos, usar apenas esses
      const permissionDepartmentIds = permissionData?.departmentIds ?? [];
      if (permissionDepartmentIds.length > 0) {
        logger.info('🔍 [DEBUG] Usando apenas departmentIds da permissão (não combinando com gestor/membro)', {
          userId,
          moduleName,
          permissionDepartmentIds,
        });
        return permissionDepartmentIds;
      }

      // Se não tem departmentIds configurados, buscar departamentos onde é gestor ou membro
      const managedDepartmentIds = user.managedDepartments.map((d: { id: string }) => d.id);
      const memberDepartmentIds = user.departmentUsers.map((du: { departmentId: string }) => du.departmentId);

      // Combinar gestor e membro
      const allDepartmentIds = [
        ...managedDepartmentIds,
        ...memberDepartmentIds,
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
   * Obter setores permitidos para o usuário ver assinaturas
   * Se retornar array vazio [], significa que pode ver todos os setores
   * Se retornar array com setores, só pode ver esses setores específicos
   */
  static async getAllowedSectors(
    userId: string,
    moduleName: SupportedModuleName,
    permission?: any,
    userRole?: string
  ): Promise<string[]> {
    try {
      // Se é admin e não tem permissão explícita, pode ver todos (retorna [])
      if (userRole === 'admin' && !permission) {
        return [];
      }

      const permissionData = permission || await this.getUserModulePermissions(userId, moduleName);
      
      // Se é admin, pode ver todos
      if (userRole === 'admin') {
        return [];
      }

      // Se tem allowedSectors configurado, usar apenas esses
      const allowedSectors = permissionData?.allowedSectors ?? [];
      
      // Se está vazio, significa que pode ver todos (mas vamos retornar [] para indicar isso)
      return allowedSectors;
    } catch (error: any) {
      logger.error('Erro ao buscar setores permitidos:', error);
      return [];
    }
  }

  /**
   * Retorna os IDs de departamentos cujas assinaturas o usuário pode ver.
   * - Admin ou canViewAllSubscriptions: retorna 'all' (sem filtro).
   * - Caso contrário: departamentos onde é gestor + departamentos onde é membro + allowedDepartmentIds.
   */
  static async getAllowedDepartmentIdsForSubscriptions(
    userId: string,
    moduleName: SupportedModuleName,
    permission?: ModulePermission | null,
    userRole?: string
  ): Promise<'all' | string[]> {
    try {
      if (userRole === 'admin') return 'all';
      const perm = permission ?? (await this.getUserModulePermissions(userId, moduleName));
      if (perm?.canViewAllSubscriptions) return 'all';

      const managed = await prisma.department.findMany({
        where: { managerId: userId },
        select: { id: true },
      });
      const member = await prisma.departmentUser.findMany({
        where: { userId },
        select: { departmentId: true },
      });
      // Ler departamentos extras da permissão (camelCase do Prisma ou snake_case do DB)
      const rawExtra = (perm as Record<string, unknown>)['allowedDepartmentIds']
        ?? (perm as Record<string, unknown>)['allowed_department_ids']
        ?? [];
      const extra = Array.isArray(rawExtra)
        ? (rawExtra as unknown[]).filter((id): id is string => typeof id === 'string' && id.length > 0)
        : [];
      // Incluir também departmentIds da permissão (Departamentos Permitidos do JAPPay) para assinaturas
      const permDeptIds = Array.isArray((perm as Record<string, unknown>)['departmentIds'])
        ? ((perm as Record<string, unknown>)['departmentIds'] as unknown[]).filter((id): id is string => typeof id === 'string' && id.length > 0)
        : [];
      const ids = [
        ...managed.map((d) => d.id),
        ...member.map((m) => m.departmentId),
        ...extra,
        ...permDeptIds,
      ];
      const unique = [...new Set(ids)];
      logger.info('Departamentos permitidos para assinaturas', {
        userId,
        managed: managed.length,
        member: member.length,
        extraAllowedDepts: extra.length,
        permDepartmentIds: permDeptIds.length,
        totalUnique: unique.length,
      });
      return unique;
    } catch (error: any) {
      logger.error('Erro ao buscar departamentos permitidos para assinaturas:', error);
      return [];
    }
  }

  /**
   * Verificar se usuário pode acessar Dashboard
   */
  static async canAccessDashboard(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessDashboard || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso ao Dashboard:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode acessar Compliance
   */
  static async canAccessCompliance(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessCompliance || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso à Compliance:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode acessar Scheduling
   */
  static async canAccessScheduling(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessScheduling || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso ao Scheduling:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode acessar Accounts Payable
   */
  static async canAccessAccountsPayable(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessAccountsPayable || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso a Accounts Payable:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode acessar Accounts Paid
   */
  static async canAccessAccountsPaid(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessAccountsPaid || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso a Accounts Paid:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Verificar se usuário pode acessar Card Expenses
   */
  static async canAccessCardExpenses(userId: string, moduleName: SupportedModuleName): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      const isAdmin = user?.role === 'admin';
      if (isAdmin) {
        return true;
      }
      
      const permission = await this.getUserModulePermissions(userId, moduleName);
      return permission?.canAccessCardExpenses || false;
    } catch (error: any) {
      logger.error('Erro ao verificar permissão de acesso a Card Expenses:', {
        userId,
        moduleName,
        error: error?.message,
      });
      return false;
    }
  }

  /**
   * Criar ou atualizar permissões de módulo.
   * Retorna { permission, warning? }. Se a coluna can_access_jap_receive_admin não existir no banco,
   * faz fallback salvando sem ela e retorna warning para o front exibir e orientar a rodar a migration.
   */
  static async upsertModulePermission(data: ModulePermissionData): Promise<{ permission: Awaited<ReturnType<typeof prisma.modulePermission.upsert>>; warning?: string }> {
    // Invalidar cache ANTES de atualizar
    this.invalidateCache(data.userId, data.moduleName);

    logger.info('🔄 Invalidando cache e atualizando permissão', {
      userId: data.userId,
      moduleName: data.moduleName,
      canCreateRequests: data.canCreateRequests,
      canAccess: data.canAccess,
    });

    const updatePayload = {
      canAccess: data.canAccess ?? false,
      canCreateRequests: data.canCreateRequests ?? false,
      canViewAllCostCenters: data.canViewAllCostCenters ?? false,
      canViewAllRequests: data.canViewAllRequests ?? false,
      canApprove: data.canApprove ?? false,
      canExecutePayments: data.canExecutePayments ?? false,
      canAccessDashboard: data.canAccessDashboard ?? false,
      canAccessCompliance: data.canAccessCompliance ?? false,
      canAccessScheduling: data.canAccessScheduling ?? false,
      canAccessAccountsPayable: data.canAccessAccountsPayable ?? false,
      canAccessAccountsPaid: data.canAccessAccountsPaid ?? false,
      canAccessCardExpenses: data.canAccessCardExpenses ?? false,
      canAccessSubscriptions: data.canAccessSubscriptions ?? false,
      canViewAllSubscriptions: data.canViewAllSubscriptions ?? false,
      departmentIds: data.departmentIds ?? [],
      allowedSectors: data.allowedSectors ?? [],
      allowedDepartmentIds: data.allowedDepartmentIds ?? [],
      canAccessJapReceive: data.canAccessJapReceive ?? false,
      canAccessJapReceiveAdmin: data.canAccessJapReceiveAdmin ?? false,
      canAccessJapReceiveDashboard: data.canAccessJapReceiveDashboard ?? false,
      canAccessJapReceiveTitulos: data.canAccessJapReceiveTitulos ?? false,
      canAccessJapReceiveRecebiveis: data.canAccessJapReceiveRecebiveis ?? false,
      canAccessJapReceiveConciliacao: data.canAccessJapReceiveConciliacao ?? false,
      canAccessJapReceiveBaixas: data.canAccessJapReceiveBaixas ?? false,
      canAccessJapReceiveSerasa: data.canAccessJapReceiveSerasa ?? false,
      canAccessJapReceiveJuridico: data.canAccessJapReceiveJuridico ?? false,
      canAccessJapReceiveAuditoria: data.canAccessJapReceiveAuditoria ?? false,
      canAccessJapDailyExecutive: data.canAccessJapDailyExecutive ?? false,
      canAccessJapDailyTeam: data.canAccessJapDailyTeam ?? false,
      canAccessJapDailyMeetings: data.canAccessJapDailyMeetings ?? false,
      canAccessJapDailyOrganizer: data.canAccessJapDailyOrganizer ?? false,
    };
    const createPayload = {
      userId: data.userId,
      moduleName: data.moduleName,
      ...updatePayload,
    };

    type UpsertUpdate = Parameters<typeof prisma.modulePermission.upsert>[0]['update'];
    type UpsertCreate = Parameters<typeof prisma.modulePermission.upsert>[0]['create'];

    const runUpsert = (payload: UpsertUpdate, createPayloadFull: UpsertCreate) =>
      prisma.modulePermission.upsert({
        where: {
          userId_moduleName: { userId: data.userId, moduleName: data.moduleName },
        },
        update: payload,
        create: createPayloadFull,
      });

    try {
      const permission = await runUpsert(updatePayload as UpsertUpdate, createPayload as UpsertCreate);
      this.invalidateCache(data.userId, data.moduleName);
      logger.info('✅ Permissão de módulo atualizada', {
        userId: data.userId,
        moduleName: data.moduleName,
        permission: {
          canAccess: permission.canAccess,
          canCreateRequests: permission.canCreateRequests,
          canViewAllCostCenters: permission.canViewAllCostCenters,
          canViewAllRequests: permission.canViewAllRequests,
          canApprove: permission.canApprove,
          canExecutePayments: permission.canExecutePayments,
          canAccessDashboard: permission.canAccessDashboard,
          canAccessCompliance: permission.canAccessCompliance,
          canAccessScheduling: permission.canAccessScheduling,
          canAccessAccountsPayable: permission.canAccessAccountsPayable,
          canAccessAccountsPaid: permission.canAccessAccountsPaid,
          canAccessCardExpenses: permission.canAccessCardExpenses,
        },
      });
      return { permission };
    } catch (firstErr: any) {
      // Fallback: para japfinance, se a coluna can_access_jap_receive_admin não existir: atualizar só se o registro já existir (update não envia a coluna)
      if (data.moduleName === 'japfinance' || data.moduleName === 'japreceive') {
        const existing = await prisma.modulePermission.findUnique({
          where: { userId_moduleName: { userId: data.userId, moduleName: data.moduleName } },
        });
        if (existing) {
          try {
            const { canAccessJapReceiveAdmin: _omit, ...updateWithoutAdmin } = updatePayload;
            const permission = await prisma.modulePermission.update({
              where: { userId_moduleName: { userId: data.userId, moduleName: data.moduleName } },
              data: updateWithoutAdmin as Parameters<typeof prisma.modulePermission.update>[0]['data'],
            });
            this.invalidateCache(data.userId, data.moduleName);
            logger.warn('Permissão salva sem canAccessJapReceiveAdmin (coluna inexistente). Execute migration_add_can_access_jap_receive_admin.sql');
            return {
              permission,
              warning: 'Permissões salvas. Para usar "Administrador vs Cobrador" do JAPReceive, execute no banco: ALTER TABLE module_permissions ADD COLUMN IF NOT EXISTS can_access_jap_receive_admin BOOLEAN NOT NULL DEFAULT false;',
            };
          } catch (_updateErr) {
            // update falhou; segue para lançar o erro original
          }
        }
        // Registro não existe ou update falhou: lança erro com instrução da migration
        const migrationMsg =
          'A coluna can_access_jap_receive_admin não existe no banco. Execute no SQL (ex.: Supabase): ALTER TABLE module_permissions ADD COLUMN IF NOT EXISTS can_access_jap_receive_admin BOOLEAN NOT NULL DEFAULT false;';
        throw Object.assign(new Error(migrationMsg), { code: 'MIGRATION_REQUIRED', originalError: firstErr });
      }
      throw firstErr;
    }
  }

  /**
   * Obter permissões de um usuário para todos os módulos financeiros.
   * Útil quando o frontend precisa das permissões em uma única chamada
   */
  static async getUsersModulePermissions(userId: string): Promise<{
    japfinance: ModulePermission | null;
    jappay: ModulePermission | null;
    japreceive: ModulePermission | null;
    japdaily: ModulePermission | null;
  }> {
    const [japfinance, jappay, japreceive, japdaily] = await Promise.all([
      this.getUserModulePermissions(userId, 'japfinance'),
      this.getUserModulePermissions(userId, 'jappay'),
      this.getUserModulePermissions(userId, 'japreceive'),
      this.getUserModulePermissions(userId, 'japdaily'),
    ]);
    return { japfinance, jappay, japreceive, japdaily };
  }

  /**
   * Listar todas as permissões de módulo
   */
  static async listModulePermissions(moduleName?: SupportedModuleName) {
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
   * Deletar permissão de módulo.
   * Se o registro não existir (P2025), não lança erro — permite idempotência.
   */
  static async deleteModulePermission(userId: string, moduleName: SupportedModuleName): Promise<{ deleted: boolean }> {
    try {
      await prisma.modulePermission.delete({
        where: {
          userId_moduleName: {
            userId,
            moduleName,
          },
        },
      });
      logger.info('Permissão de módulo deletada', { userId, moduleName });
      return { deleted: true };
    } catch (error: any) {
      if (error?.code === 'P2025') {
        logger.info('Permissão já estava ausente (P2025)', { userId, moduleName });
        return { deleted: false };
      }
      throw error;
    }
  }

  /**
   * Criar permissão padrão do JAPPAY para novos usuários
   * Concede acesso ao módulo e permissão para criar solicitações
   */
  static async createDefaultJappayPermission(userId: string) {
    try {
      // Verificar se já existe permissão para evitar duplicatas
      const existing = await prisma.modulePermission.findUnique({
        where: {
          userId_moduleName: {
            userId,
            moduleName: 'jappay',
          },
        },
      });

      if (existing) {
        logger.info('Permissão JAPPAY já existe para o usuário', { userId });
        return existing;
      }

      // Criar permissão padrão: acesso ao módulo e criar solicitações
      const { permission } = await this.upsertModulePermission({
        userId,
        moduleName: 'jappay',
        canAccess: true,
        canCreateRequests: true,
        // Todas as outras permissões ficam como false (padrão)
        canViewAllCostCenters: false,
        canViewAllRequests: false,
        canApprove: false,
        canExecutePayments: false,
        canAccessDashboard: false,
        canAccessCompliance: false,
        canAccessScheduling: false,
        canAccessAccountsPayable: false,
        canAccessAccountsPaid: false,
        canAccessCardExpenses: false,
        canAccessSubscriptions: false,
        canViewAllSubscriptions: false,
        departmentIds: [],
        allowedSectors: [],
        allowedDepartmentIds: [],
      });

      logger.info('✅ Permissão padrão do JAPPAY criada para novo usuário', {
        userId,
        canAccess: permission.canAccess,
        canCreateRequests: permission.canCreateRequests,
      });

      return permission;
    } catch (error: any) {
      logger.error('Erro ao criar permissão padrão do JAPPAY', {
        userId,
        error: error?.message,
      });
      // Não lançar erro para não quebrar o fluxo de criação de usuário
      // A permissão pode ser criada manualmente depois
      return null;
    }
  }

  /**
   * Criar permissão padrão do JAPFINANCE para novos usuários
   * Concede acesso ao módulo e permissão básica para visualizar centros de custo
   */
  static async createDefaultJapfinancePermission(userId: string) {
    try {
      // Verificar se já existe permissão para evitar duplicatas
      const existing = await prisma.modulePermission.findUnique({
        where: {
          userId_moduleName: {
            userId,
            moduleName: 'japfinance',
          },
        },
      });

      if (existing) {
        logger.info('Permissão JAPFINANCE já existe para o usuário', { userId });
        return existing;
      }

      // Criar permissão padrão: acesso ao módulo
      const { permission } = await this.upsertModulePermission({
        userId,
        moduleName: 'japfinance',
        canAccess: true,
        // Todas as outras permissões ficam como false (padrão)
        canCreateRequests: false,
        canViewAllCostCenters: false,
        canViewAllRequests: false,
        canApprove: false,
        canExecutePayments: false,
        canAccessDashboard: false,
        canAccessCompliance: false,
        canAccessScheduling: false,
        canAccessAccountsPayable: false,
        canAccessAccountsPaid: false,
        canAccessCardExpenses: false,
        canAccessSubscriptions: false,
        canViewAllSubscriptions: false,
        departmentIds: [],
        allowedSectors: [],
        allowedDepartmentIds: [],
      });

      logger.info('✅ Permissão padrão do JAPFINANCE criada para novo usuário', {
        userId,
        canAccess: permission.canAccess,
      });

      return permission;
    } catch (error: any) {
      logger.error('Erro ao criar permissão padrão do JAPFINANCE', {
        userId,
        error: error?.message,
      });
      // Não lançar erro para não quebrar o fluxo de criação de usuário
      // A permissão pode ser criada manualmente depois
      return null;
    }
  }

  /**
   * Criar permissões padrão para ambos os módulos (JAPPAY e JAPFINANCE) para novos usuários
   * Esta é a função recomendada para criar permissões padrão
   */
  static async createDefaultModulePermissions(userId: string) {
    try {
      const results = await Promise.allSettled([
        this.createDefaultJappayPermission(userId),
        this.createDefaultJapfinancePermission(userId),
      ]);

      const jappayResult = results[0].status === 'fulfilled' ? results[0].value : null;
      const japfinanceResult = results[1].status === 'fulfilled' ? results[1].value : null;

      logger.info('✅ Permissões padrão criadas para novo usuário', {
        userId,
        jappay: !!jappayResult,
        japfinance: !!japfinanceResult,
      });

      return {
        jappay: jappayResult,
        japfinance: japfinanceResult,
      };
    } catch (error: any) {
      logger.error('Erro ao criar permissões padrão dos módulos', {
        userId,
        error: error?.message,
      });
      return {
        jappay: null,
        japfinance: null,
      };
    }
  }
}

