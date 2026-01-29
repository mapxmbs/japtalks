import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import ExcelJS from 'exceljs';
import { ExpenseItemService } from './expenseItemService';

const COST_CENTER_INCLUDE = {
  department: {
    include: {
      manager: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      users: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      },
    },
  },
  balances: {
    orderBy: {
      budgetYear: 'desc',
    },
  },
} satisfies Prisma.CostCenterInclude;

const DEPARTMENT_INCLUDE = {
  manager: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  users: {
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  },
  costCenters: {
    select: {
      id: true,
      code: true,
      description: true,
      departmentId: true,
      budgetYear: true,
      budgetTotal: true,
      tolerancePercentage: true,
      priority: true,
      metadata: true,
      itemsSpreadsheetFileId: true,
      createdAt: true,
      updatedAt: true,
      balances: {
        orderBy: {
          budgetYear: 'desc',
        },
        take: 1,
      },
      _count: {
        select: {
          expenseItems: true,
          paymentRequests: true,
          alerts: true,
        },
      },
    },
  },
  _count: {
    select: {
      // costCenters removido - é relação 1:1, não pode ser contado via _count
      users: true,
    },
  },
} satisfies Prisma.DepartmentInclude;

const mapCostCenter = (costCenter: any) => {
  if (!costCenter) return null;

  return {
    ...costCenter,
    budgetTotal: Number(costCenter.budgetTotal),
    tolerancePercentage: costCenter.tolerancePercentage ? Number(costCenter.tolerancePercentage) : null,
    balances: costCenter.balances?.map((balance: any) => ({
      ...balance,
      budgetTotal: Number(balance.budgetTotal),
      budgetCommitted: Number(balance.budgetCommitted),
      budgetSpent: Number(balance.budgetSpent),
      budgetAvailable: Number(balance.budgetAvailable),
    })),
    _count: costCenter._count || {
      expenseItems: 0,
      paymentRequests: 0,
      alerts: 0,
    },
  };
};

const mapDepartment = (department: any) => {
  if (!department) return null;

  // costCenters pode ser um array (quando usado select) ou um objeto singular (relação 1:1)
  // Normalizar para array
  let costCentersArray: any[] = [];
  
  if (Array.isArray(department.costCenters)) {
    // Se já é um array, mapear cada item
    costCentersArray = department.costCenters
      .map((cc: any) => mapCostCenter(cc))
      .filter((cc: any) => cc !== null);
  } else if (department.costCenters) {
    // Se é um objeto singular, converter para array
    const mapped = mapCostCenter(department.costCenters);
    if (mapped) {
      costCentersArray = [mapped];
    }
  }

  return {
    ...department,
    costCenters: costCentersArray,
    // Calcular count manualmente (relação 1:1, só pode ter 0 ou 1)
    _count: {
      costCenters: costCentersArray.length,
      users: department._count?.users || 0,
    },
  };
};

export class CostCenterService {
  private static normalizeHeader(value: string) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private static getMonths() {
    return [
      'Janeiro',
      'Fevereiro',
      'Março',
      'Abril',
      'Maio',
      'Junho',
      'Julho',
      'Agosto',
      'Setembro',
      'Outubro',
      'Novembro',
      'Dezembro',
    ];
  }

  static async listDepartments(userId?: string, moduleName?: 'japfinance' | 'jappay') {
    const where: Prisma.DepartmentWhereInput = {
      isActive: true,
    };

    // Se não há userId ou moduleName, não aplicar filtros (permite que sistema_admin veja todos)
    if (!userId || !moduleName) {
      // Não aplicar filtros - retornar todos os departamentos ativos
    } else if (userId && moduleName === 'japfinance') {
      // Módulo CENTROS DE CUSTO: usar apenas departmentIds (sem canViewAllCostCenters)
      const { ModulePermissionService } = await import('../modulePermissionService');
      const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
      
      logger.info('🔍 [DEBUG] Filtrando departamentos para módulo CENTROS DE CUSTO', {
        userId,
        moduleName,
        departmentIds,
        departmentIdsLength: departmentIds.length,
      });
      
      if (departmentIds.length > 0) {
        where.id = { in: departmentIds };
        logger.info('✅ Filtrando por departamentos permitidos', { departmentIds });
      } else {
        // Se não tem departamentos configurados, não ver nada
        logger.info('❌ Usuário sem departamentos configurados, retornando array vazio');
        return [];
      }
    } else if (userId && moduleName === 'jappay') {
      // Módulo JAPPay: manter lógica atual com canViewAllCostCenters
      const { ModulePermissionService } = await import('../modulePermissionService');
      const canViewAll = await ModulePermissionService.canViewAllCostCenters(userId, moduleName);
      
      if (!canViewAll) {
        // Buscar departamentos permitidos
        const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
        
        if (departmentIds.length > 0) {
          where.id = { in: departmentIds };
        } else {
          // Se não tem departamentos específicos, usar lógica padrão (gestor ou membro)
          where.OR = [
            { managerId: userId },
            {
              users: {
                some: {
                  userId,
                },
              },
            },
          ];
        }
      }
      // Se canViewAll = true, não filtra (vê todos)
    } else if (userId) {
      // Sem módulo especificado, usar lógica padrão
      where.OR = [
        { managerId: userId },
        {
          users: {
            some: {
              userId,
            },
          },
        },
      ];
    }

    const departments = await prisma.department.findMany({
      where,
      include: DEPARTMENT_INCLUDE,
      orderBy: {
        name: 'asc',
      },
    });

    return departments.map(mapDepartment);
  }

  static async getDepartmentById(id: string, userId?: string, moduleName?: 'japfinance' | 'jappay') {
    const department = await prisma.department.findUnique({
      where: { id },
      include: DEPARTMENT_INCLUDE,
    });

    if (!department) {
      return null;
    }

    // Verificar permissões
    if (userId && moduleName === 'japfinance') {
      // Módulo CENTROS DE CUSTO: usar apenas departmentIds (sem canViewAllCostCenters)
      const { ModulePermissionService } = await import('../modulePermissionService');
      const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
      
      // Verificar se tem acesso a este departamento específico
      if (!departmentIds.includes(id)) {
        throw new Error('Você não tem permissão para acessar este departamento.');
      }
    } else if (userId && moduleName === 'jappay') {
      // Módulo JAPPay: manter lógica atual com canViewAllCostCenters
      const { ModulePermissionService } = await import('../modulePermissionService');
      const canViewAll = await ModulePermissionService.canViewAllCostCenters(userId, moduleName);
      
      if (!canViewAll) {
        // Verificar se tem acesso a este departamento específico
        const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
        const hasAccess =
            departmentIds.includes(id) ||
            department.managerId === userId ||
            department.users.some((du) => du.userId === userId);

        if (!hasAccess) {
          throw new Error('Você não tem permissão para acessar este departamento.');
        }
      }
      // Se canViewAll = true, tem acesso
    } else if (userId) {
      // Sem módulo, usar lógica padrão
      const hasAccess =
        department.managerId === userId ||
        department.users.some((du) => du.userId === userId);

      if (!hasAccess) {
        throw new Error('Você não tem permissão para acessar este departamento.');
      }
    }

    return mapDepartment(department);
  }

  static async createDepartment(data: {
    name: string;
    description?: string | undefined;
    managerId?: string | undefined;
    isActive?: boolean | undefined;
  }) {
    // Verificar se já existe um departamento com o mesmo nome
    const existing = await prisma.department.findUnique({
      where: { name: data.name },
    });

    if (existing) {
      throw new Error('Já existe um departamento com este nome.');
    }

    // Verificar se o gestor existe (se fornecido)
    if (data.managerId) {
      const manager = await prisma.user.findUnique({
        where: { id: data.managerId },
      });

      if (!manager) {
        throw new Error('Gestor não encontrado.');
      }
    }

    const department = await prisma.department.create({
      data: {
        name: data.name,
        description: data.description || null,
        managerId: data.managerId || null,
        isActive: data.isActive !== undefined ? data.isActive : true,
      },
      include: DEPARTMENT_INCLUDE,
    });

    logger.info('Departamento criado', { departmentId: department.id, name: department.name });

    return mapDepartment(department);
  }

  static async updateDepartment(
    id: string,
    data: {
      name?: string | undefined;
      description?: string | undefined;
      managerId?: string | null | undefined;
      isActive?: boolean | undefined;
    },
  ) {
    const existing = await prisma.department.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error('Departamento não encontrado.');
    }

    // Se estiver alterando o nome, verificar se não existe outro com o mesmo nome
    if (data.name && data.name !== existing.name) {
      const nameExists = await prisma.department.findUnique({
        where: { name: data.name },
      });

      if (nameExists) {
        throw new Error('Já existe um departamento com este nome.');
      }
    }

    // Verificar se o gestor existe (se fornecido)
    if (data.managerId) {
      const manager = await prisma.user.findUnique({
        where: { id: data.managerId },
      });

      if (!manager) {
        throw new Error('Gestor não encontrado.');
      }
    }

    const updateData: Prisma.DepartmentUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description || null;
    if (data.managerId !== undefined) {
      updateData.manager = data.managerId
        ? { connect: { id: data.managerId } }
        : { disconnect: true };
    }
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    const department = await prisma.department.update({
      where: { id },
      data: updateData,
      include: DEPARTMENT_INCLUDE,
    });

    logger.info('Departamento atualizado', { departmentId: department.id, name: department.name });

    return mapDepartment(department);
  }

  static async listCostCenters(
    departmentId?: string,
    budgetYear?: number,
    userId?: string,
    moduleName?: 'japfinance' | 'jappay'
  ) {
    const where: Prisma.CostCenterWhereInput = {};
    const currentYear = budgetYear ?? new Date().getFullYear();

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (budgetYear) {
      where.budgetYear = budgetYear;
    }

    // Verificar permissões de módulo para filtrar centros de custo
    // Se não há userId, não aplicar filtros (retornar todos)
    if (!userId) {
      // Sem userId, não aplicar filtros de permissão
      // Isso permite que o sistema_admin veja todos os centros
    } else if (userId && moduleName === 'japfinance') {
      // Módulo CENTROS DE CUSTO: usar apenas departmentIds (sem canViewAllCostCenters)
      const { ModulePermissionService } = await import('../modulePermissionService');
      const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
      
      if (departmentIds.length > 0) {
        // Se departmentId foi especificado, verificar se está na lista permitida
        if (departmentId) {
          if (!departmentIds.includes(departmentId)) {
            // Usuário não tem permissão para ver este departamento específico
            return [];
          }
          // Se tem permissão, o filtro já foi aplicado acima
        } else {
          // Filtrar por departamentos permitidos
          where.departmentId = { in: departmentIds };
        }
      } else {
        // Se não tem departamentos configurados, não ver nada
        return [];
      }
    } else if (userId && moduleName === 'jappay') {
      // Módulo JAPPay: manter lógica atual com canViewAllCostCenters
      const { ModulePermissionService } = await import('../modulePermissionService');
      const canViewAll = await ModulePermissionService.canViewAllCostCenters(userId, moduleName);
      
      if (!canViewAll) {
        // Buscar departamentos permitidos
        const departmentIds = await ModulePermissionService.getUserDepartmentIds(userId, moduleName);
        
        if (departmentIds.length > 0) {
          // Se departmentId foi especificado, verificar se está na lista permitida
          if (departmentId) {
            if (!departmentIds.includes(departmentId)) {
              // Usuário não tem permissão para ver este departamento específico
              return [];
            }
            // Se tem permissão, o filtro já foi aplicado acima
          } else {
            // Filtrar por departamentos permitidos
            where.departmentId = { in: departmentIds };
          }
        } else {
          // Se não tem departamentos específicos, usar lógica padrão (gestor ou membro)
          // Buscar departamentos onde o usuário é gestor ou membro
          const userDepartments = await prisma.department.findMany({
            where: {
              OR: [
                { managerId: userId },
                {
                  users: {
                    some: {
                      userId,
                    },
                  },
                },
              ],
            },
            select: { id: true },
          });

          const userDepartmentIds = userDepartments.map((d) => d.id);
          if (userDepartmentIds.length > 0) {
            if (departmentId) {
              // Se departmentId foi especificado, verificar se está na lista
              if (!userDepartmentIds.includes(departmentId)) {
                return [];
              }
            } else {
              where.departmentId = { in: userDepartmentIds };
            }
          } else {
            // Usuário não tem acesso a nenhum departamento
            return [];
          }
        }
      }
      // Se canViewAll = true, não filtra (vê todos)
    } else if (userId && !moduleName) {
      // Sem módulo especificado, verificar se é admin primeiro
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true },
      });
      
      // Se é admin, não aplicar filtros (vê todos)
      if (user?.role === 'admin') {
        // Não aplicar filtros de permissão para admins
      } else {
        // Para não-admins sem moduleName, usar lógica padrão (gestor ou membro)
        const userDepartments = await prisma.department.findMany({
          where: {
            OR: [
              { managerId: userId },
              {
                users: {
                  some: {
                    userId,
                  },
                },
              },
            ],
          },
          select: { id: true },
        });

        const userDepartmentIds = userDepartments.map((d) => d.id);
        if (userDepartmentIds.length > 0) {
          if (departmentId) {
            if (!userDepartmentIds.includes(departmentId)) {
              return [];
            }
          } else {
            where.departmentId = { in: userDepartmentIds };
          }
        } else {
          return [];
        }
      }
    }

    const costCenters = await prisma.costCenter.findMany({
      where,
      include: {
        ...COST_CENTER_INCLUDE,
        balances: {
          where: {
            budgetYear: currentYear,
          },
          orderBy: {
            budgetYear: 'desc',
          },
          take: 1,
        },
      },
      orderBy: {
        code: 'asc',
      },
    });

    return costCenters.map(mapCostCenter);
  }

  static async getCostCenterById(id: string) {
    const costCenter = await prisma.costCenter.findUnique({
      where: { id },
      include: COST_CENTER_INCLUDE,
    });

    return mapCostCenter(costCenter);
  }

  static async getCostCenterByCode(code: string, budgetYear?: number) {
    const where: Prisma.CostCenterWhereInput = {
      code,
    };

    if (budgetYear) {
      where.budgetYear = budgetYear;
    }

    const costCenter = await prisma.costCenter.findFirst({
      where,
      include: COST_CENTER_INCLUDE,
      orderBy: {
        budgetYear: 'desc',
      },
    });

    return mapCostCenter(costCenter);
  }

  static async createCostCenter(data: {
    code: string;
    description?: string | undefined;
    departmentId: string;
    budgetYear: number;
    budgetTotal: number;
    tolerancePercentage?: number | undefined;
    priority?: number | undefined;
    metadata?: any;
  }) {
    // Verificar se já existe um centro de custo com o mesmo código (único globalmente)
    const existing = await prisma.costCenter.findUnique({
      where: {
        code: data.code,
      },
    });

    if (existing) {
      throw new Error(`Já existe um centro de custo com o código "${data.code}". O código deve ser único.`);
    }

    // Verificar se o departamento existe
    const department = await prisma.department.findUnique({
      where: { id: data.departmentId },
    });

    if (!department) {
      throw new Error('Departamento não encontrado.');
    }

    // Verificar se o departamento já possui um centro de custo
    const existingCostCenterForDepartment = await prisma.costCenter.findFirst({
      where: {
        departmentId: data.departmentId,
      },
    });

    if (existingCostCenterForDepartment) {
      throw new Error('Este departamento já possui um centro de custo vinculado. Cada departamento pode ter apenas um centro de custo.');
    }

    const costCenter = await prisma.costCenter.create({
      data: {
        code: data.code,
        description: data.description || null,
        departmentId: data.departmentId,
        budgetYear: data.budgetYear,
        budgetTotal: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
        tolerancePercentage: data.tolerancePercentage
          ? new Prisma.Decimal(data.tolerancePercentage.toFixed(4))
          : null,
        priority: data.priority || null,
        metadata: data.metadata || null,
      },
      include: COST_CENTER_INCLUDE,
    });

    // Criar saldo inicial
    await prisma.costCenterBalance.create({
      data: {
        costCenterId: costCenter.id,
        budgetYear: data.budgetYear,
        budgetTotal: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
        budgetCommitted: new Prisma.Decimal(0),
        budgetSpent: new Prisma.Decimal(0),
        budgetAvailable: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
      },
    });

    logger.info('Centro de custo criado', {
      costCenterId: costCenter.id,
      code: costCenter.code,
      departmentId: data.departmentId,
    });

    return mapCostCenter(costCenter);
  }

  static async updateCostCenter(
    id: string,
    data: {
      code?: string | undefined;
      description?: string | undefined;
      departmentId?: string | undefined;
      budgetYear?: number | undefined;
      budgetTotal?: number | undefined;
      tolerancePercentage?: number | null | undefined;
      priority?: number | undefined;
      metadata?: any;
    },
  ) {
    const existing = await prisma.costCenter.findUnique({
      where: { id },
      include: { balances: true },
    });

    if (!existing) {
      throw new Error('Centro de custo não encontrado.');
    }

    // Se estiver alterando o código, verificar se não existe outro com o mesmo código e ano
    if (data.code && data.code !== existing.code) {
      const year = data.budgetYear ?? existing.budgetYear;
      const codeExists = await prisma.costCenter.findFirst({
        where: {
          code: data.code,
          budgetYear: year,
          NOT: { id },
        },
      });

      if (codeExists) {
        throw new Error('Já existe um centro de custo com este código para o ano especificado.');
      }
    }

    // Verificar se o departamento existe (se fornecido)
    if (data.departmentId && data.departmentId !== existing.departmentId) {
      const department = await prisma.department.findUnique({
        where: { id: data.departmentId },
      });

      if (!department) {
        throw new Error('Departamento não encontrado.');
      }

      // Verificar se o novo departamento já possui um centro de custo
      const existingCostCenterForDepartment = await prisma.costCenter.findFirst({
        where: {
          departmentId: data.departmentId,
          NOT: { id }, // Excluir o próprio centro de custo que está sendo atualizado
        },
      });

      if (existingCostCenterForDepartment) {
        throw new Error('Este departamento já possui um centro de custo vinculado. Cada departamento pode ter apenas um centro de custo.');
      }
    }

    const updateData: Prisma.CostCenterUpdateInput = {};

    if (data.code !== undefined) updateData.code = data.code;
    if (data.description !== undefined) updateData.description = data.description || null;
    if (data.departmentId !== undefined) {
      updateData.department = { connect: { id: data.departmentId } };
    }
    if (data.budgetYear !== undefined) updateData.budgetYear = data.budgetYear;
    if (data.budgetTotal !== undefined) {
      updateData.budgetTotal = new Prisma.Decimal(data.budgetTotal.toFixed(2));
    }
    if (data.tolerancePercentage !== undefined) {
      updateData.tolerancePercentage = data.tolerancePercentage
        ? new Prisma.Decimal(data.tolerancePercentage.toFixed(4))
        : null;
    }
    if (data.priority !== undefined) updateData.priority = data.priority || null;
    if (data.metadata !== undefined) {
      // Fazer merge do metadata novo com o existente para não perder dados de uploads anteriores
      const existingMetadata = (existing.metadata as any) || {};
      const newMetadata = data.metadata || {};
      updateData.metadata = {
        ...existingMetadata,
        ...newMetadata, // Sobrescrever apenas as propriedades enviadas
      };
    }

    const costCenter = await prisma.costCenter.update({
      where: { id },
      data: updateData,
      include: COST_CENTER_INCLUDE,
    });

    // Se o orçamento total foi alterado, atualizar o saldo
    if (data.budgetTotal !== undefined) {
      const budgetYear = data.budgetYear ?? existing.budgetYear;
      const existingBalance = existing.balances.find((b) => b.budgetYear === budgetYear);

      if (existingBalance) {
        await prisma.costCenterBalance.update({
          where: {
            costCenterId_budgetYear: {
              costCenterId: id,
              budgetYear,
            },
          },
          data: {
            budgetTotal: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
            budgetAvailable: new Prisma.Decimal(
              (
                data.budgetTotal -
                Number(existingBalance.budgetCommitted) -
                Number(existingBalance.budgetSpent)
              ).toFixed(2),
            ),
          },
        });
      } else {
        await prisma.costCenterBalance.create({
          data: {
            costCenterId: id,
            budgetYear,
            budgetTotal: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
            budgetCommitted: new Prisma.Decimal(0),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(data.budgetTotal.toFixed(2)),
          },
        });
      }
    }

    logger.info('Centro de custo atualizado', {
      costCenterId: costCenter.id,
      code: costCenter.code,
    });

    return mapCostCenter(costCenter);
  }

  static async deleteCostCenter(id: string) {
    const existing = await prisma.costCenter.findUnique({
      where: { id },
      include: {
        paymentRequests: {
          take: 1,
        },
        budgetTransactions: {
          take: 1,
        },
      },
    });

    if (!existing) {
      throw new Error('Centro de custo não encontrado.');
    }

    // Verificar se há solicitações de pagamento vinculadas
    if (existing.paymentRequests && existing.paymentRequests.length > 0) {
      throw new Error(
        'Não é possível excluir o centro de custo pois existem solicitações de pagamento vinculadas a ele.',
      );
    }

    // Verificar se há transações orçamentárias
    if (existing.budgetTransactions && existing.budgetTransactions.length > 0) {
      throw new Error(
        'Não é possível excluir o centro de custo pois existem transações orçamentárias vinculadas a ele.',
      );
    }

    // Deletar saldos primeiro (cascade)
    await prisma.costCenterBalance.deleteMany({
      where: { costCenterId: id },
    });

    // Deletar centro de custo
    await prisma.costCenter.delete({
      where: { id },
    });

    logger.info('Centro de custo excluído', {
      costCenterId: id,
      code: existing.code,
    });

    return { success: true, message: 'Centro de custo excluído com sucesso' };
  }

  static async getCostCenterBalance(costCenterId: string, budgetYear: number) {
    const balance = await prisma.costCenterBalance.findUnique({
      where: {
        costCenterId_budgetYear: {
          costCenterId,
          budgetYear,
        },
      },
      include: {
        costCenter: {
          include: {
            department: true,
          },
        },
      },
    });

    if (!balance) {
      return null;
    }

    return {
      ...balance,
      budgetTotal: Number(balance.budgetTotal),
      budgetCommitted: Number(balance.budgetCommitted),
      budgetSpent: Number(balance.budgetSpent),
      budgetAvailable: Number(balance.budgetAvailable),
    };
  }

  static async updateCostCenterBalance(
    costCenterId: string,
    budgetYear: number,
    updates: {
      budgetCommitted?: number;
      budgetSpent?: number;
      budgetAvailable?: number;
    },
  ) {
    return prisma.$transaction(async (tx) => {
      const existingBalance = await tx.costCenterBalance.findUnique({
        where: {
          costCenterId_budgetYear: {
            costCenterId,
            budgetYear,
          },
        },
      });

      if (!existingBalance) {
        throw new Error('Saldo do centro de custo não encontrado.');
      }

      const updateData: Prisma.CostCenterBalanceUpdateInput = {};

      if (updates.budgetCommitted !== undefined) {
        updateData.budgetCommitted = new Prisma.Decimal(updates.budgetCommitted.toFixed(2));
      }

      if (updates.budgetSpent !== undefined) {
        updateData.budgetSpent = new Prisma.Decimal(updates.budgetSpent.toFixed(2));
      }

      if (updates.budgetAvailable !== undefined) {
        updateData.budgetAvailable = new Prisma.Decimal(updates.budgetAvailable.toFixed(2));
      } else {
        // Recalcular automaticamente se não for fornecido
        const budgetTotal = Number(existingBalance.budgetTotal);
        const committed = updates.budgetCommitted !== undefined
          ? updates.budgetCommitted
          : Number(existingBalance.budgetCommitted);
        const spent = updates.budgetSpent !== undefined
          ? updates.budgetSpent
          : Number(existingBalance.budgetSpent);

        updateData.budgetAvailable = new Prisma.Decimal((budgetTotal - committed - spent).toFixed(2));
      }

      updateData.updatedAt = new Date();

      const updated = await tx.costCenterBalance.update({
        where: {
          costCenterId_budgetYear: {
            costCenterId,
            budgetYear,
          },
        },
        data: updateData,
        include: {
          costCenter: {
            include: {
              department: true,
            },
          },
        },
      });

      logger.info('Saldo do centro de custo atualizado', {
        costCenterId,
        budgetYear,
        updates,
      });

      return {
        ...updated,
        budgetTotal: Number(updated.budgetTotal),
        budgetCommitted: Number(updated.budgetCommitted),
        budgetSpent: Number(updated.budgetSpent),
        budgetAvailable: Number(updated.budgetAvailable),
      };
    });
  }

  static async createBudgetTransaction(
    costCenterId: string,
    transactionType: string,
    amount: number,
    requestId?: string,
    description?: string,
  ) {
    return prisma.budgetTransaction.create({
      data: {
        costCenterId,
        requestId: requestId ?? null,
        transactionType,
        amount: new Prisma.Decimal(amount.toFixed(2)),
        description: description ?? null,
      },
      include: {
        costCenter: true,
        paymentRequest: true,
      },
    });
  }

  static async validateBudget(costCenterId: string, requestedAmount: number, budgetYear?: number) {
    return prisma.$transaction(async (tx) => {
      const costCenter = await tx.costCenter.findUnique({
        where: { id: costCenterId },
        include: {
          balances: budgetYear
            ? {
                where: { budgetYear },
                orderBy: {
                  budgetYear: 'desc',
                },
                take: 1,
              }
            : {
                orderBy: {
                  budgetYear: 'desc',
                },
                take: 1,
              },
        },
      });

      if (!costCenter) {
        throw new Error('Centro de custo não encontrado.');
      }

      const year = budgetYear ?? new Date().getFullYear();
      const balance = costCenter.balances[0];

      if (!balance) {
        throw new Error(`Saldo do centro de custo não encontrado para o ano ${year}.`);
      }

      const available = Number(balance.budgetAvailable);
      const tolerance = costCenter.tolerancePercentage
        ? Number(costCenter.tolerancePercentage)
        : 0.85;

      const utilization = requestedAmount / Number(balance.budgetTotal);
      const canApprove = available >= requestedAmount;
      const exceedsThreshold = utilization > tolerance;

      return {
        canApprove,
        exceedsThreshold,
        available,
        requestedAmount,
        utilization,
        tolerance,
        status: canApprove
          ? exceedsThreshold
            ? 'WARNING'
            : 'APPROVED'
          : 'REJECTED',
      };
    });
  }

  /**
   * Processa planilha Excel de centros de custo para um departamento e ano
   * Formato esperado:
   * - Colunas: Item, Código, Janeiro ... Dezembro, Total Anual
   * - Última linha: Total mensal de cada mês
   */
  static async parseSpreadsheet(fileBuffer: Buffer) {
    const workbook = new ExcelJS.Workbook();
    const buffer = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);
    await workbook.xlsx.load(buffer as any);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('Planilha não contém nenhuma aba');
    }

    // Função auxiliar para obter o valor de uma célula (suporta fórmulas)
    const getCellValue = (cell: ExcelJS.Cell): any => {
      // Função auxiliar para arredondar números monetários
      const roundMonetary = (num: number): number => {
        return Math.round(num * 100) / 100;
      };

      // Se a célula tem uma fórmula, tentar obter o valor calculado
      if (cell.formula) {
        // ExcelJS armazena o valor calculado em cell.value quando o arquivo foi salvo com valores calculados
        // Priorizar cell.value que geralmente contém o resultado da fórmula
        if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
          // Se é número, arredondar para evitar erros de ponto flutuante
          if (typeof cell.value === 'number') {
            return roundMonetary(cell.value);
          }
          // Se é string formatada, retornar para processamento (será arredondado em normalizeNumber)
          return cell.value;
        }
        // Se cell.value não está disponível, tentar cell.result (algumas versões do ExcelJS)
        const cellAny = cell as any;
        if (cellAny.result !== null && cellAny.result !== undefined && cellAny.result !== '') {
          // Se é número, arredondar para evitar erros de ponto flutuante
          if (typeof cellAny.result === 'number') {
            return roundMonetary(cellAny.result);
          }
          return cellAny.result;
        }
        // Se ainda não tiver valor calculado, tentar calcular manualmente fórmulas simples
        // Exemplo: =140000+35000 ou =330000+90000
        const formula = cell.formula.trim();
        if (formula.startsWith('=')) {
          try {
            // Tentar avaliar fórmulas simples de soma
            const expression = formula.substring(1).replace(/\s+/g, ''); // Remove '=' e espaços
            // Verificar se é uma soma simples (ex: 140000+35000 ou 120403.25+0.00)
            // Aceitar números com decimais
            if (/^[\d.]+(\+[\d.]+)+$/.test(expression)) {
              // Calcular soma simples e arredondar para 2 casas decimais
              const sum = expression.split('+').reduce((acc, val) => {
                const num = parseFloat(val);
                return acc + (isNaN(num) ? 0 : num);
              }, 0);
              // Arredondar para 2 casas decimais para evitar erros de ponto flutuante
              return roundMonetary(sum);
            }
          } catch (e) {
            // Se não conseguir calcular, retornar null
          }
        }
        // Se não conseguir obter valor, retornar null (será tratado como 0)
        return null;
      }
      // Se não é fórmula, retornar o valor direto
      // Se for número, arredondar para evitar erros de ponto flutuante
      if (typeof cell.value === 'number') {
        return roundMonetary(cell.value);
      }
      return cell.value;
    };

    const normalize = this.normalizeHeader;
    const normalizeNumber = (raw: any): number => {
      if (raw === null || raw === undefined) return 0;
      
      let num: number;
      
      // Se já é um número, usar diretamente
      if (typeof raw === 'number') {
        num = raw;
      } else if (typeof raw === 'string') {
        let value = raw.trim();
        if (!value) return 0;
        
        // Remover símbolos de moeda e espaços (R$, $, BRL, etc.)
        value = value.replace(/^[R$]+\s*/i, ''); // Remove R$ ou $ no início
        value = value.replace(/\s*[R$]+/i, ''); // Remove R$ ou $ no final
        value = value.replace(/\s+/g, ''); // Remove todos os espaços
        
        // Se tiver ambos separadores, define o último como separador decimal
        const lastComma = value.lastIndexOf(',');
        const lastDot = value.lastIndexOf('.');
        if (lastComma !== -1 && lastDot !== -1) {
          const decimalSep = lastComma > lastDot ? ',' : '.';
          if (decimalSep === ',') {
            // Formato brasileiro: 120.403,25
            value = value.replace(/\./g, '').replace(',', '.');
          } else {
            // Formato americano: 120,403.25
            value = value.replace(/,/g, '');
          }
        } else if (lastComma !== -1) {
          // Formato pt-BR: milhar com ponto, decimal com vírgula
          // Se tem vírgula, assumir que pontos são milhar
          // Exemplo: 120.403,25 → 120403.25
          value = value.replace(/\./g, '').replace(',', '.');
        } else if (lastDot !== -1) {
          // Se só tem ponto, pode ser milhar ou decimal; remover milhar repetido
          const parts = value.split('.');
          if (parts.length > 2) {
            // múltiplos pontos → tratar como milhar + decimal no último
            // Exemplo: 120.403.25 → 120403.25
            const decimal = parts.pop();
            value = parts.join('') + '.' + decimal;
          } else if (parts.length === 2 && parts[1] && parts[1].length === 3) {
            // padrão milhar.xxx sem decimal (ex: 120.403)
            value = parts.join('');
          }
        }
        
        // Usar parseFloat que preserva decimais corretamente
        num = parseFloat(value);
        if (isNaN(num)) return 0;
      } else {
        return 0;
      }
      
      // Arredondar para 2 casas decimais (centavos) para evitar erros de ponto flutuante
      // Exemplo: 120403.20000000003 → 120403.20
      // Mas preservar valores exatos como 120403.25 → 120403.25
      return Math.round(num * 100) / 100;
    };

    const headerRow = worksheet.getRow(1);
    const headers: { [key: string]: number } = {};
    headerRow.eachCell((cell, colNumber) => {
      const headerValue = normalize(String(cell.value ?? ''));
      headers[headerValue] = colNumber;
    });

    const requiredBase = ['item', 'codigo', 'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const missingColumns = requiredBase.filter((col) => !headers[col]);
    const hasTotalAnual = !!headers['total anual'] || !!headers['total'];
    if (missingColumns.length > 0 || !hasTotalAnual) {
      const allMissing = [...missingColumns, ...(hasTotalAnual ? [] : ['total anual (ou total)'])];
      throw new Error(`Colunas obrigatórias não encontradas: ${allMissing.join(', ')}`);
    }

    const months = this.getMonths();

    const processedItems: Array<{
      item: string;
      code: string;
      monthlyValues: number[];
      totalAnual: number;
    }> = [];
    const errors: Array<{ row: number; message: string }> = [];

    const itemHeaderCol = headers[normalize('Item')] ?? -1;
    const codeHeaderCol = headers[normalize('Código')] ?? -1;
    if (itemHeaderCol <= 0) {
      throw new Error('Coluna "Item" não encontrada na planilha');
    }
    if (codeHeaderCol <= 0) {
      throw new Error('Coluna "Código" não encontrada na planilha. O código do plano de contas é obrigatório.');
    }
    const itemHeaderColNumber: number = itemHeaderCol;
    const codeHeaderColNumber: number = codeHeaderCol;

    let lastRowNumber = worksheet.rowCount;
    // Se não houver coluna de item, já falhamos acima, então itemHeaderCol existe
    for (let i = worksheet.rowCount; i >= 2; i--) {
      const row = worksheet.getRow(i);
      const itemCell = row.getCell(itemHeaderColNumber);
      const itemValue = String(getCellValue(itemCell) || '').trim();
      const itemNorm = normalize(itemValue);
      if (itemNorm.includes('total mensal') || itemNorm === 'total' || itemValue === '') {
        lastRowNumber = i - 1;
        break;
      }
    }

    for (let rowNumber = 2; rowNumber <= lastRowNumber; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const itemCell = row.getCell(itemHeaderColNumber);
      const itemValue = String(getCellValue(itemCell) || '').trim();
      const itemNormRow = normalize(itemValue);
      if (!itemValue) continue;

      // Ignorar linhas de totais (ex.: "Total mensal", "Total", "Total mês")
      if (itemNormRow.startsWith('total')) {
        continue;
      }

      const codeCell = row.getCell(codeHeaderColNumber);
      const codeValue = getCellValue(codeCell);
      // Aceitar 0 como código válido (não usar || '' que trata 0 como falsy)
      let code = '';
      if (codeValue === 0 || codeValue === '0') {
        // Aceitar explicitamente 0 como código válido
        code = '0';
      } else if (codeValue !== null && codeValue !== undefined && codeValue !== '') {
        code = String(codeValue).trim();
      }
      
      // Validar código - aceitar "0" como válido, rejeitar apenas string vazia
      if (!code) {
        errors.push({
          row: rowNumber,
          message:
            'Código não encontrado. A coluna "Código" deve conter o código do plano de contas para cada item.',
        });
      }

      const monthlyValues: number[] = [];
      for (const month of months) {
        const monthCol = headers[normalize(month)];
        if (!monthCol) continue;
        const cell = row.getCell(monthCol);
        const value = getCellValue(cell);
        monthlyValues.push(normalizeNumber(value));
      }

      const totalAnualCol = headers[normalize('Total Anual')] ?? headers[normalize('Total')];
      const totalAnualCell = totalAnualCol ? row.getCell(totalAnualCol) : null;
      const totalAnualValue = totalAnualCell ? getCellValue(totalAnualCell) : null;
      const totalFromCell = normalizeNumber(totalAnualValue);
      // Preferir soma dos meses para garantir consistência
      const totalAnual = monthlyValues.reduce((sum, v) => sum + (Number(v) || 0), 0) || totalFromCell || 0;

      processedItems.push({
        item: itemValue,
        code,
        monthlyValues,
        totalAnual: isNaN(totalAnual) ? 0 : totalAnual,
      });
    }

    return { processedItems, errors };
  }

  private static aggregateItems(processedItems: Array<{ item: string; code: string; monthlyValues: number[]; totalAnual: number }>) {
    const aggregatedMonthlyValues: number[] = Array(12).fill(0);
    let aggregatedTotalAnual = 0;
    const itemsList: Array<{ item: string; code: string; monthlyValues: number[]; totalAnual: number }> = [];

    for (const item of processedItems) {
      const monthlyValues = item.monthlyValues && Array.isArray(item.monthlyValues) ? item.monthlyValues : [];
      for (let i = 0; i < 12; i++) {
        const value = monthlyValues[i];
        if (typeof value === 'number' && !isNaN(value)) {
          aggregatedMonthlyValues[i] = (aggregatedMonthlyValues[i] || 0) + value;
        }
      }
      aggregatedTotalAnual += item.totalAnual ?? 0;
      itemsList.push({
        item: item.item,
        code: item.code,
        monthlyValues,
        totalAnual: item.totalAnual,
      });
    }

    return { aggregatedMonthlyValues, aggregatedTotalAnual, itemsList };
  }

  private static async upsertCostCenterFromItems(
    departmentId: string,
    budgetYear: number,
    processedItems: Array<{ item: string; code: string; monthlyValues: number[]; totalAnual: number }>,
    filename?: string,
  ) {
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      throw new Error('Departamento não encontrado');
    }

    const departmentName = department.name;
    const { aggregatedMonthlyValues, aggregatedTotalAnual, itemsList } = this.aggregateItems(processedItems);

    const budgetTotal =
      aggregatedTotalAnual > 0
        ? aggregatedTotalAnual
        : aggregatedMonthlyValues.reduce((sum, val) => sum + val, 0);

    // Gerar código base a partir do nome do departamento
    const baseCode = departmentName
      .substring(0, 10)
      .toUpperCase()
      .replace(/\s+/g, '-')
      .replace(/[^A-Z0-9-]/g, '');

    // Função para gerar código único
    const generateUniqueCode = async (tx: any, base: string, year: number): Promise<string> => {
      let code = base;
      let suffix = 1;
      
      // Tentar código base primeiro
      const existing = await tx.costCenter.findUnique({
        where: { code },
      });
      
      if (!existing) {
        return code;
      }
      
      // Se código existe, adicionar sufixo numérico até encontrar um único
      while (suffix < 1000) {
        code = `${base}-${year}`;
        const exists = await tx.costCenter.findUnique({
          where: { code },
        });
        
        if (!exists) {
          return code;
        }
        
        code = `${base}-${year}-${suffix}`;
        const existsWithSuffix = await tx.costCenter.findUnique({
          where: { code },
        });
        
        if (!existsWithSuffix) {
          return code;
        }
        
        suffix++;
      }
      
      // Se não conseguir gerar código único, usar UUID como fallback
      return `${base}-${Date.now()}`;
    };

    return prisma.$transaction(async (tx) => {
      const existingCostCenter = await tx.costCenter.findFirst({
        where: {
          departmentId: department.id,
          budgetYear,
        },
        include: { balances: { where: { budgetYear }, take: 1 } },
      });

      // Gerar código único apenas se for criar novo centro de custo
      const costCenterCode = existingCostCenter 
        ? existingCostCenter.code 
        : await generateUniqueCode(tx, baseCode, budgetYear);

      const monthlyData = {
        janeiro: aggregatedMonthlyValues[0],
        fevereiro: aggregatedMonthlyValues[1],
        marco: aggregatedMonthlyValues[2],
        abril: aggregatedMonthlyValues[3],
        maio: aggregatedMonthlyValues[4],
        junho: aggregatedMonthlyValues[5],
        julho: aggregatedMonthlyValues[6],
        agosto: aggregatedMonthlyValues[7],
        setembro: aggregatedMonthlyValues[8],
        outubro: aggregatedMonthlyValues[9],
        novembro: aggregatedMonthlyValues[10],
        dezembro: aggregatedMonthlyValues[11],
      };

      let costCenter;
      let wasCreated = false;

      if (existingCostCenter) {
        costCenter = await tx.costCenter.update({
          where: { id: existingCostCenter.id },
          data: {
            description: `${departmentName} - Orçamento ${budgetYear}`,
            budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
            metadata: {
              ...(existingCostCenter.metadata as object || {}),
              monthlyData,
              items: itemsList,
              lastUpload: new Date().toISOString(),
              filename,
            },
          },
        });

        const existingBalance = existingCostCenter.balances[0];
        if (existingBalance) {
          await tx.costCenterBalance.update({
            where: {
              costCenterId_budgetYear: {
                costCenterId: existingCostCenter.id,
                budgetYear,
              },
            },
            data: {
              budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
              budgetAvailable: new Prisma.Decimal(budgetTotal.toFixed(2)),
            },
          });
        } else {
          await tx.costCenterBalance.create({
            data: {
              costCenterId: existingCostCenter.id,
              budgetYear,
              budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
              budgetCommitted: new Prisma.Decimal(0),
              budgetSpent: new Prisma.Decimal(0),
              budgetAvailable: new Prisma.Decimal(budgetTotal.toFixed(2)),
            },
          });
        }
      } else {
        costCenter = await tx.costCenter.create({
          data: {
            code: costCenterCode,
            description: `${departmentName} - Orçamento ${budgetYear}`,
            departmentId: department.id,
            budgetYear,
            budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
            metadata: {
              monthlyData,
              items: itemsList,
              lastUpload: new Date().toISOString(),
              filename,
            },
          },
        });

        await tx.costCenterBalance.create({
          data: {
            costCenterId: costCenter.id,
            budgetYear,
            budgetTotal: new Prisma.Decimal(budgetTotal.toFixed(2)),
            budgetCommitted: new Prisma.Decimal(0),
            budgetSpent: new Prisma.Decimal(0),
            budgetAvailable: new Prisma.Decimal(budgetTotal.toFixed(2)),
          },
        });
        wasCreated = true;
      }

      // IMPORTANTE: Salvar itens na tabela ExpenseItem (além do metadata)
      // Isso permite que os itens apareçam na seleção de solicitações e
      // propaga mudanças de categoria para solicitações vinculadas
      const expenseItems = itemsList.map(item => ({
        item: item.item,
        code: item.code,
        category: 'Não especificada', // Planilha de orçamento não tem categoria
        company: 'JAPURA', // Valor padrão
        value: item.totalAnual || 0,
      }));

      // Salvar usando ExpenseItemService (soft-delete + propagação de categoria)
      // Nota: Usamos prisma fora da transação para não conflitar
      const saveResult = await ExpenseItemService.saveItemsFromSpreadsheet(
        expenseItems,
        costCenter.id,
        department.id,
      );

      const results = {
        created: wasCreated ? 1 : 0,
        updated: wasCreated ? 0 : 1,
        errors: [] as string[],
        itemsCreated: saveResult.created,
        itemsUpdated: saveResult.updated,
        categoryUpdates: saveResult.categoryUpdates,
      };

      logger.info('Planilha processada com sucesso', {
        department: departmentName,
        filename,
        results,
      });

      return {
        department: {
          id: department.id,
          name: department.name,
        },
        costCenter: {
          id: costCenter.id,
          code: costCenter.code,
          description: costCenter.description,
        },
        processed: processedItems.length,
        created: results.created,
        updated: results.updated,
        errors: results.errors,
        itemsCreated: results.itemsCreated,
        itemsUpdated: results.itemsUpdated,
        categoryUpdates: results.categoryUpdates,
        budgetYear,
        filename,
      };
    });
  }

  static async processSpreadsheetByDepartment(
    fileBuffer: Buffer,
    departmentId: string,
    budgetYear: number = new Date().getFullYear(),
    filename?: string,
  ) {
    if (!departmentId) {
      throw new Error('ID do departamento é obrigatório para processar a planilha');
    }

    const { processedItems } = await this.parseSpreadsheet(fileBuffer);
    return this.upsertCostCenterFromItems(departmentId, budgetYear, processedItems, filename);
  }

  /**
   * Pré-visualiza a planilha sem gravar no banco
   */
  static async previewSpreadsheetByDepartment(
    fileBuffer: Buffer,
    departmentId: string,
    budgetYear: number = new Date().getFullYear(),
    filename?: string,
  ) {
    if (!departmentId) {
      throw new Error('ID do departamento é obrigatório para processar a planilha');
    }

    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      throw new Error('Departamento não encontrado');
    }

    const { processedItems, errors } = await this.parseSpreadsheet(fileBuffer);
    const { aggregatedMonthlyValues, aggregatedTotalAnual, itemsList } = this.aggregateItems(processedItems);

    return {
      department: {
        id: department.id,
        name: department.name,
      },
      budgetYear,
      filename,
      processed: processedItems.length,
      totals: {
        monthly: aggregatedMonthlyValues,
        annual: aggregatedTotalAnual,
      },
      items: itemsList,
      errors,
    };
  }

  /**
   * Persiste dados já pré-processados (edição/confirmacao pós-preview)
   */
  static async commitSpreadsheetData(
    departmentId: string,
    budgetYear: number,
    items: Array<{ item: string; code: string; monthlyValues: number[]; totalAnual: number }>,
    filename?: string,
  ) {
    if (!departmentId) {
      throw new Error('ID do departamento é obrigatório');
    }
    if (!budgetYear || isNaN(budgetYear)) {
      throw new Error('Ano do orçamento inválido');
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new Error('Itens da planilha são obrigatórios para salvar');
    }

    const sanitizedItems = items.map((it, idx) => ({
      item: String(it.item || '').trim(),
      code: String(it.code || '').trim(),
      monthlyValues: Array.isArray(it.monthlyValues) ? it.monthlyValues.map((v) => Number(v) || 0) : [],
      totalAnual: Number(it.totalAnual) || 0,
      idx,
    }));

    const missingCodes = sanitizedItems
      .map((it, idx) => (!it.code ? idx + 2 : null)) // +2 pois planilha começa na linha 2 de dados
      .filter((v) => v !== null) as number[];

    if (missingCodes.length > 0) {
      throw new Error(`Itens sem código. Preencha os códigos antes de salvar. Linhas: ${missingCodes.join(', ')}`);
    }

    const validItems = sanitizedItems.filter((it) => it.item && it.code);

    if (validItems.length === 0) {
      throw new Error('Nenhum item válido para salvar');
    }

    return this.upsertCostCenterFromItems(
      departmentId,
      budgetYear,
      validItems.map(({ item, code, monthlyValues, totalAnual }) => ({ item, code, monthlyValues, totalAnual })),
      filename,
    );
  }
}

