import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import ExcelJS from 'exceljs';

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
      // itemsData: true, // Removido temporariamente até a coluna ser criada
      createdAt: true,
      updatedAt: true,
      balances: {
        orderBy: {
          budgetYear: 'desc',
        },
        take: 1,
      },
    },
  },
  _count: {
    select: {
      costCenters: true,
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
  };
};

const mapDepartment = (department: any) => {
  if (!department) return null;

  return {
    ...department,
    costCenters: department.costCenters?.map(mapCostCenter),
  };
};

export class CostCenterService {
  static async listDepartments(userId?: string, moduleName?: 'japfinance' | 'jappay') {
    const where: Prisma.DepartmentWhereInput = {
      isActive: true,
    };

    // Verificar permissões de módulo
    if (userId && moduleName) {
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
    if (userId && moduleName) {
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

  static async listCostCenters(departmentId?: string, budgetYear?: number) {
    const where: Prisma.CostCenterWhereInput = {};
    const currentYear = budgetYear ?? new Date().getFullYear();

    if (departmentId) {
      where.departmentId = departmentId;
    }

    if (budgetYear) {
      where.budgetYear = budgetYear;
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
    // Verificar se já existe um centro de custo com o mesmo código e ano
    const existing = await prisma.costCenter.findFirst({
      where: {
        code: data.code,
        budgetYear: data.budgetYear,
      },
    });

    if (existing) {
      throw new Error('Já existe um centro de custo com este código para o ano especificado.');
    }

    // Verificar se o departamento existe
    const department = await prisma.department.findUnique({
      where: { id: data.departmentId },
    });

    if (!department) {
      throw new Error('Departamento não encontrado.');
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
    if (data.metadata !== undefined) updateData.metadata = data.metadata;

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
   * Processa planilha Excel de centros de custo por setor
   * Formato esperado:
   * - Nome do arquivo: "CC - Nome do Setor"
   * - Colunas: Item, Janeiro, Fevereiro, Março, Abril, Maio, Junho, Julho, Agosto, Setembro, Outubro, Novembro, Dezembro, Total Anual
   * - Última linha: Total mensal de cada mês
   */
  static async processSpreadsheetByDepartment(
    fileBuffer: Buffer,
    filename: string,
    budgetYear: number = new Date().getFullYear(),
  ) {
    // Extrair nome do setor do nome do arquivo (fora da transação)
    // Formato esperado: "CC - Departamento Pessoal" ou "CC - Nome do Setor"
    const departmentNameMatch = filename.match(/CC\s*-\s*(.+?)(?:\.(xlsx|xls))?$/i);
    if (!departmentNameMatch || !departmentNameMatch[1]) {
      throw new Error(
        'Nome do arquivo deve seguir o formato: "CC - Nome do Setor" (ex: "CC - Departamento Pessoal")',
      );
    }
    const departmentName = departmentNameMatch[1].trim();

    // Ler planilha Excel (fora da transação para evitar timeout)
    const workbook = new ExcelJS.Workbook();
    // Converter para Buffer se necessário
    const buffer = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);
    await workbook.xlsx.load(buffer as any);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error('Planilha não contém nenhuma aba');
    }

    // Encontrar cabeçalhos
    const headerRow = worksheet.getRow(1);
    const headers: { [key: string]: number } = {};
    headerRow.eachCell((cell, colNumber) => {
      const headerValue = String(cell.value || '').trim();
      headers[headerValue] = colNumber;
    });

    // Validar colunas obrigatórias
    const requiredColumns = ['Item', 'Código', 'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro', 'Total Anual'];
    const missingColumns = requiredColumns.filter((col) => !headers[col]);
    if (missingColumns.length > 0) {
      throw new Error(`Colunas obrigatórias não encontradas: ${missingColumns.join(', ')}`);
    }

    const months = [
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

    const processedItems: Array<{
      item: string;
      code: string;
      monthlyValues: number[];
      totalAnual: number;
    }> = [];

    // Processar linhas (pular cabeçalho e última linha que é o total mensal)
    let rowNumber = 2; // Começar após o cabeçalho
    let lastRowNumber = worksheet.rowCount;

    const itemHeaderCol = headers['Item'];
    const codeHeaderCol = headers['Código'];
    if (!itemHeaderCol) {
      throw new Error('Coluna "Item" não encontrada na planilha');
    }
    if (!codeHeaderCol) {
      throw new Error('Coluna "Código" não encontrada na planilha. O código do plano de contas é obrigatório.');
    }

    // Encontrar a última linha de dados (antes do total mensal)
    for (let i = worksheet.rowCount; i >= 2; i--) {
      const row = worksheet.getRow(i);
      const itemCell = row.getCell(itemHeaderCol);
      const itemValue = String(itemCell.value || '').trim();

      // Se encontrar "Total mensal" ou linha vazia, essa é a última linha de dados
      if (itemValue.toLowerCase().includes('total mensal') || itemValue === '') {
        lastRowNumber = i - 1;
        break;
      }
    }

    // Processar cada linha de item
    for (rowNumber = 2; rowNumber <= lastRowNumber; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const itemCell = row.getCell(itemHeaderCol);
      const itemValue = String(itemCell.value || '').trim();

      // Pular linhas vazias
      if (!itemValue || itemValue === '') {
        continue;
      }

      // Ler código da planilha (obrigatório)
      // O código representa a categoria do plano de contas, não o item em si
      // Por isso, múltiplos itens podem ter o mesmo código
      const codeCell = row.getCell(codeHeaderCol);
      const code = String(codeCell.value || '').trim();
      
      if (!code) {
        throw new Error(
          `Linha ${rowNumber}: Código não encontrado. ` +
          `A coluna "Código" é obrigatória e deve conter o código do plano de contas para cada item.`
        );
      }

      // Ler valores mensais
      const monthlyValues: number[] = [];
      for (const month of months) {
        const monthCol = headers[month];
        if (!monthCol) continue;
        const cell = row.getCell(monthCol);
        const value = cell.value;
        // Converter para número, tratando strings numéricas
        const numValue =
          typeof value === 'number'
            ? value
            : typeof value === 'string'
              ? parseFloat(value.replace(/[^\d,.-]/g, '').replace(',', '.'))
              : 0;
        monthlyValues.push(isNaN(numValue) ? 0 : numValue);
      }

      // Ler total anual
      const totalAnualCol = headers['Total Anual'];
      if (!totalAnualCol) {
        throw new Error('Coluna "Total Anual" não encontrada na planilha');
      }
      const totalAnualCell = row.getCell(totalAnualCol);
      const totalAnualValue = totalAnualCell.value;
      const totalAnual =
        typeof totalAnualValue === 'number'
          ? totalAnualValue
          : typeof totalAnualValue === 'string'
            ? parseFloat(totalAnualValue.replace(/[^\d,.-]/g, '').replace(',', '.'))
            : 0;

      // Código já foi lido da planilha acima
      // Não gerar código automaticamente - deve vir da planilha
      // Múltiplos itens podem ter o mesmo código (mesma categoria do plano de contas)

      processedItems.push({
        item: itemValue,
        code, // Código da planilha (obrigatório)
        monthlyValues,
        totalAnual: isNaN(totalAnual) ? 0 : totalAnual,
      });
    }

    // Agora processar no banco de dados dentro da transação
    return prisma.$transaction(async (tx) => {
      // Buscar ou criar departamento
      let department = await tx.department.findUnique({
        where: { name: departmentName },
      });

      if (!department) {
        department = await tx.department.create({
          data: {
            name: departmentName,
            description: `Departamento criado via upload de planilha`,
            isActive: true,
          },
        });
        logger.info('Departamento criado via upload', { departmentId: department.id, name: departmentName });
      }

      // Agregar todos os itens em um único centro de custo
      // Calcular totais mensais somando todos os itens
      const aggregatedMonthlyValues: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // 12 meses
      let aggregatedTotalAnual = 0;
      const itemsList: Array<{ item: string; monthlyValues: number[]; totalAnual: number }> = [];

      for (const item of processedItems) {
        // Garantir que monthlyValues seja um array com 12 elementos
        const monthlyValues = item.monthlyValues && Array.isArray(item.monthlyValues) ? item.monthlyValues : [];
        // Somar valores mensais
        for (let i = 0; i < 12; i++) {
          const value = monthlyValues[i];
          if (typeof value === 'number' && !isNaN(value)) {
            const currentValue = aggregatedMonthlyValues[i];
            if (typeof currentValue === 'number') {
              aggregatedMonthlyValues[i] = currentValue + value;
            }
          }
        }
        // Somar total anual
        aggregatedTotalAnual += (item.totalAnual ?? 0);
        // Guardar item para metadata
        itemsList.push({
          item: item.item,
          monthlyValues: monthlyValues,
          totalAnual: item.totalAnual,
        });
      }

      // Calcular total do orçamento (usar total anual agregado ou soma dos meses)
      const budgetTotal = aggregatedTotalAnual > 0 
        ? aggregatedTotalAnual 
        : aggregatedMonthlyValues.reduce((sum, val) => sum + val, 0);

      // Gerar código do centro de custo baseado no nome do setor
      const costCenterCode = departmentName
        .substring(0, 10)
        .toUpperCase()
        .replace(/\s+/g, '-')
        .replace(/[^A-Z0-9-]/g, '');

      // Buscar centro de custo existente para este departamento e ano
      const existingCostCenter = await tx.costCenter.findFirst({
        where: { 
          departmentId: department.id,
          budgetYear,
        },
        include: { balances: { where: { budgetYear }, take: 1 } },
      });

      // Preparar dados mensais agregados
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
        // Atualizar centro de custo existente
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
            },
          },
        });

        // Atualizar ou criar saldo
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
        // Criar novo centro de custo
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
            },
          },
        });

        // Criar saldo inicial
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

      const results = {
        created: wasCreated ? 1 : 0,
        updated: wasCreated ? 0 : 1,
        errors: [] as string[],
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
      };
    });
  }
}

