import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreateGovernanceAuditInput {
  userId: string;
  action: string;
  resourceType: string;
  resourceId?: string | undefined;
  before?: any | undefined;
  after?: any | undefined;
  justification?: string | undefined;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

export interface CreateBudgetAlertInput {
  costCenterId?: string | undefined;
  departmentId?: string | undefined;
  alertType: string;
  severity?: 'info' | 'warning' | 'critical' | undefined;
  message: string;
  metadata?: any | undefined;
}

export interface CreateLiquidityPolicyInput {
  name: string;
  description?: string | undefined;
  minCashReserve?: number | undefined;
  maxPaymentDelay?: number | undefined;
  priorityRules?: any | undefined;
  autoApprovalRules?: any | undefined;
  createdBy: string;
}

export interface UpdateLiquidityPolicyInput {
  name?: string | undefined;
  description?: string | undefined;
  minCashReserve?: number | undefined;
  maxPaymentDelay?: number | undefined;
  priorityRules?: any | undefined;
  autoApprovalRules?: any | undefined;
  isActive?: boolean | undefined;
  updatedBy: string;
}

export interface CreateGovernanceRequestInput {
  requestType: string;
  resourceType: string;
  resourceId?: string | undefined;
  requestedBy: string;
  requestedData: any;
  justification?: string | undefined;
}

export class GovernanceService {
  static async createAuditLog(input: CreateGovernanceAuditInput) {
    try {
      const audit = await prisma.governanceAudit.create({
        data: {
          userId: input.userId,
          action: input.action,
          resourceType: input.resourceType,
          resourceId: input.resourceId ?? null,
          before: input.before ? JSON.parse(JSON.stringify(input.before)) : null,
          after: input.after ? JSON.parse(JSON.stringify(input.after)) : null,
          justification: input.justification ?? null,
          ipAddress: input.ipAddress ?? null,
          userAgent: input.userAgent ?? null,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      logger.info('📝 Log de auditoria criado', {
        auditId: audit.id,
        action: input.action,
        resourceType: input.resourceType,
      });

      return audit;
    } catch (error) {
      logger.error('❌ Erro ao criar log de auditoria:', error);
      throw error;
    }
  }

  static async listAuditLogs(filters?: {
    userId?: string | undefined;
    resourceType?: string | undefined;
    resourceId?: string | undefined;
    action?: string | undefined;
    startDate?: Date | undefined;
    endDate?: Date | undefined;
    page?: number | undefined;
    limit?: number | undefined;
  }) {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.GovernanceAuditWhereInput = {};

    if (filters?.userId) {
      where.userId = filters.userId;
    }

    if (filters?.resourceType) {
      where.resourceType = filters.resourceType;
    }

    if (filters?.resourceId) {
      where.resourceId = filters.resourceId;
    }

    if (filters?.action) {
      where.action = filters.action;
    }

    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.createdAt.lte = filters.endDate;
      }
    }

    const [audits, total] = await prisma.$transaction([
      prisma.governanceAudit.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.governanceAudit.count({ where }),
    ]);

    return {
      data: audits,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  static async createBudgetAlert(input: CreateBudgetAlertInput) {
    try {
      const alert = await prisma.budgetAlert.create({
        data: {
          costCenterId: input.costCenterId ?? null,
          departmentId: input.departmentId ?? null,
          alertType: input.alertType,
          severity: input.severity ?? 'warning',
          message: input.message,
          metadata: input.metadata ? JSON.parse(JSON.stringify(input.metadata)) : null,
        },
        include: {
          costCenter: {
            select: {
              id: true,
              code: true,
              description: true,
            },
          },
          department: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      logger.info('🚨 Alerta de orçamento criado', {
        alertId: alert.id,
        alertType: input.alertType,
        severity: alert.severity,
      });

      return alert;
    } catch (error) {
      logger.error('❌ Erro ao criar alerta de orçamento:', error);
      throw error;
    }
  }

  static async listBudgetAlerts(filters?: {
    costCenterId?: string | undefined;
    departmentId?: string | undefined;
    alertType?: string | undefined;
    severity?: string | undefined;
    isResolved?: boolean | undefined;
    page?: number | undefined;
    limit?: number | undefined;
  }) {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.BudgetAlertWhereInput = {};

    if (filters?.costCenterId) {
      where.costCenterId = filters.costCenterId;
    }

    if (filters?.departmentId) {
      where.departmentId = filters.departmentId;
    }

    if (filters?.alertType) {
      where.alertType = filters.alertType;
    }

    if (filters?.severity) {
      where.severity = filters.severity;
    }

    if (filters?.isResolved !== undefined) {
      where.isResolved = filters.isResolved;
    }

    const [alerts, total] = await prisma.$transaction([
      prisma.budgetAlert.findMany({
        where,
        include: {
          costCenter: {
            select: {
              id: true,
              code: true,
              description: true,
            },
          },
          department: {
            select: {
              id: true,
              name: true,
            },
          },
          resolver: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.budgetAlert.count({ where }),
    ]);

    return {
      data: alerts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  static async resolveAlert(alertId: string, resolvedBy: string) {
    return prisma.budgetAlert.update({
      where: { id: alertId },
      data: {
        isResolved: true,
        resolvedBy,
        resolvedAt: new Date(),
      },
      include: {
        costCenter: true,
        department: true,
        resolver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async checkAndCreateAlerts() {
    try {
      const currentYear = new Date().getFullYear();
      const alerts: CreateBudgetAlertInput[] = [];

      // Buscar todos os centros de custo com saldos
      const costCenters = await prisma.costCenter.findMany({
        include: {
          balances: {
            where: {
              budgetYear: currentYear,
            },
            take: 1,
          },
          department: true,
        },
      });

      for (const costCenter of costCenters) {
        const balance = costCenter.balances?.[0];
        if (!balance) continue;

        const available = Number(balance.budgetAvailable);
        const total = Number(balance.budgetTotal);
        const committed = Number(balance.budgetCommitted);
        const spent = Number(balance.budgetSpent);
        const utilization = (committed + spent) / total;

        const tolerance = costCenter.tolerancePercentage
          ? Number(costCenter.tolerancePercentage)
          : 0.85;

        // Alerta: saldo abaixo da tolerância
        if (utilization > tolerance && utilization < 1.0) {
          alerts.push({
            costCenterId: costCenter.id,
            departmentId: costCenter.departmentId,
            alertType: 'threshold_exceeded',
            severity: 'warning',
            message: `Centro de custo ${costCenter.code} ultrapassou ${(tolerance * 100).toFixed(0)}% de utilização do orçamento (${(utilization * 100).toFixed(1)}%)`,
            metadata: {
              utilization,
              tolerance,
              available,
              committed,
              spent,
            },
          });
        }

        // Alerta: saldo negativo ou muito baixo
        if (available < 0) {
          alerts.push({
            costCenterId: costCenter.id,
            departmentId: costCenter.departmentId,
            alertType: 'low_balance',
            severity: 'critical',
            message: `Centro de custo ${costCenter.code} está com saldo negativo (R$ ${available.toFixed(2)})`,
            metadata: {
              available,
              committed,
              spent,
            },
          });
        } else if (available < total * 0.1) {
          alerts.push({
            costCenterId: costCenter.id,
            departmentId: costCenter.departmentId,
            alertType: 'low_balance',
            severity: 'warning',
            message: `Centro de custo ${costCenter.code} está com saldo muito baixo (R$ ${available.toFixed(2)} - ${((available / total) * 100).toFixed(1)}% do total)`,
            metadata: {
              available,
              total,
              percentage: (available / total) * 100,
            },
          });
        }
      }

      // Verificar se já existem alertas não resolvidos para evitar duplicatas
      const existingAlerts = await prisma.budgetAlert.findMany({
        where: {
          isResolved: false,
          createdAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Últimas 24h
          },
        },
        select: {
          costCenterId: true,
          alertType: true,
        },
      });

      const existingKeys = new Set(
        existingAlerts.map((a) => `${a.costCenterId}-${a.alertType}`)
      );

      // Criar apenas alertas novos
      const newAlerts = alerts.filter(
        (a) => !existingKeys.has(`${a.costCenterId}-${a.alertType}`)
      );

      for (const alertInput of newAlerts) {
        await this.createBudgetAlert(alertInput);
      }

      logger.info('✅ Verificação de alertas concluída', {
        totalChecked: costCenters.length,
        newAlerts: newAlerts.length,
      });

      return {
        checked: costCenters.length,
        newAlerts: newAlerts.length,
      };
    } catch (error) {
      logger.error('❌ Erro ao verificar alertas:', error);
      throw error;
    }
  }

  static async createLiquidityPolicy(input: CreateLiquidityPolicyInput) {
    return prisma.liquidityPolicy.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        minCashReserve: input.minCashReserve
          ? new Prisma.Decimal(input.minCashReserve.toFixed(2))
          : null,
        maxPaymentDelay: input.maxPaymentDelay ?? null,
        priorityRules: input.priorityRules
          ? JSON.parse(JSON.stringify(input.priorityRules))
          : null,
        autoApprovalRules: input.autoApprovalRules
          ? JSON.parse(JSON.stringify(input.autoApprovalRules))
          : null,
        createdBy: input.createdBy,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async listLiquidityPolicies(includeInactive = false) {
    const where: Prisma.LiquidityPolicyWhereInput = {};
    if (!includeInactive) {
      where.isActive = true;
    }

    return prisma.liquidityPolicy.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  static async updateLiquidityPolicy(
    id: string,
    input: UpdateLiquidityPolicyInput
  ) {
    const updateData: Prisma.LiquidityPolicyUpdateInput = {};

    if (input.name !== undefined) updateData.name = input.name;
    if (input.description !== undefined)
      updateData.description = input.description ?? null;
    if (input.minCashReserve !== undefined)
      updateData.minCashReserve = input.minCashReserve
        ? new Prisma.Decimal(input.minCashReserve.toFixed(2))
        : null;
    if (input.maxPaymentDelay !== undefined)
      updateData.maxPaymentDelay = input.maxPaymentDelay ?? null;
    if (input.priorityRules !== undefined)
      updateData.priorityRules = input.priorityRules
        ? JSON.parse(JSON.stringify(input.priorityRules))
        : null;
    if (input.autoApprovalRules !== undefined)
      updateData.autoApprovalRules = input.autoApprovalRules
        ? JSON.parse(JSON.stringify(input.autoApprovalRules))
        : null;
    if (input.isActive !== undefined) updateData.isActive = input.isActive;
    if (input.updatedBy) {
      updateData.updater = {
        connect: { id: input.updatedBy },
      };
    }

    return prisma.liquidityPolicy.update({
      where: { id },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        updater: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async createGovernanceRequest(input: CreateGovernanceRequestInput) {
    return prisma.governanceRequest.create({
      data: {
        requestType: input.requestType,
        resourceType: input.resourceType,
        resourceId: input.resourceId ?? null,
        requestedBy: input.requestedBy,
        requestedData: JSON.parse(JSON.stringify(input.requestedData)),
        justification: input.justification ?? null,
      },
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  static async listGovernanceRequests(filters?: {
    status?: string | undefined;
    requestType?: string | undefined;
    requestedBy?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
  }) {
    const page = filters?.page ?? 1;
    const limit = filters?.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.GovernanceRequestWhereInput = {};

    if (filters?.status) {
      where.status = filters.status as any;
    }

    if (filters?.requestType) {
      where.requestType = filters.requestType;
    }

    if (filters?.requestedBy) {
      where.requestedBy = filters.requestedBy;
    }

    const [requests, total] = await prisma.$transaction([
      prisma.governanceRequest.findMany({
        where,
        include: {
          requester: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          approver: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.governanceRequest.count({ where }),
    ]);

    return {
      data: requests,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  static async approveGovernanceRequest(
    requestId: string,
    approvedBy: string
  ) {
    return prisma.$transaction(async (tx) => {
      const request = await tx.governanceRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) {
        throw new Error('Solicitação de governança não encontrada.');
      }

      if (request.status !== 'PENDING') {
        throw new Error(
          `Solicitação já foi ${request.status === 'APPROVED' ? 'aprovada' : 'rejeitada'}.`
        );
      }

      // Aplicar mudanças baseado no tipo de solicitação
      if (request.requestType === 'budget_adjustment') {
        const data = request.requestedData as any;
        if (data.costCenterId && data.newBudgetTotal) {
          // Atualizar orçamento do centro de custo
          await tx.costCenterBalance.updateMany({
            where: {
              costCenterId: data.costCenterId,
              budgetYear: data.budgetYear || new Date().getFullYear(),
            },
            data: {
              budgetTotal: new Prisma.Decimal(data.newBudgetTotal.toFixed(2)),
              budgetAvailable: new Prisma.Decimal(
                (
                  data.newBudgetTotal -
                  Number(
                    (
                      await tx.costCenterBalance.findFirst({
                        where: {
                          costCenterId: data.costCenterId,
                          budgetYear: data.budgetYear || new Date().getFullYear(),
                        },
                      })
                    )?.budgetCommitted || 0
                  ) -
                  Number(
                    (
                      await tx.costCenterBalance.findFirst({
                        where: {
                          costCenterId: data.costCenterId,
                          budgetYear: data.budgetYear || new Date().getFullYear(),
                        },
                      })
                    )?.budgetSpent || 0
                  )
                ).toFixed(2)
              ),
            },
          });
        }
      } else if (request.requestType === 'tolerance_change') {
        const data = request.requestedData as any;
        if (data.costCenterId && data.newTolerance) {
          await tx.costCenter.update({
            where: { id: data.costCenterId },
            data: {
              tolerancePercentage: new Prisma.Decimal(
                data.newTolerance.toFixed(4)
              ),
            },
          });
        }
      }

      // Atualizar status da solicitação
      const updated = await tx.governanceRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          approvedBy,
          approvedAt: new Date(),
        },
        include: {
          requester: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          approver: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Criar log de auditoria
      await this.createAuditLog({
        userId: approvedBy,
        action: 'governance_request_approved',
        resourceType: request.resourceType,
        resourceId: request.resourceId ?? undefined,
        before: { status: 'PENDING' },
        after: { status: 'APPROVED', approvedBy },
        justification: `Solicitação de ${request.requestType} aprovada`,
      });

      return updated;
    });
  }

  static async rejectGovernanceRequest(
    requestId: string,
    approvedBy: string,
    rejectionReason: string
  ) {
    return prisma.governanceRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        approvedBy,
        approvedAt: new Date(),
        rejectionReason,
      },
      include: {
        requester: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        approver: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }
}

