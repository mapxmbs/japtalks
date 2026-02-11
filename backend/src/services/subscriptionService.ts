import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

export interface CreateSubscriptionInput {
  serviceName: string;
  amount: number;
  amountUSD?: number | undefined;
  exchangeRate?: number | undefined;
  responsibleName?: string | undefined;
  startDate?: string | undefined;
  purpose?: string | undefined;
  dueDay: number;
  cardId: string;
  sector: string;
  departmentId?: string | null | undefined; // Departamento dono (visibilidade por gestor/membro)
  userId: string;
}

export interface UpdateSubscriptionInput {
  serviceName?: string | undefined;
  amount?: number | undefined;
  amountUSD?: number | undefined;
  exchangeRate?: number | undefined;
  responsibleName?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  purpose?: string | undefined;
  dueDay?: number | undefined;
  cardId?: string | undefined;
  sector?: string | undefined;
  departmentId?: string | null | undefined;
  status?: 'ACTIVE' | 'CANCELED' | undefined;
}

// Lista de setores permitidos
export const ALLOWED_SECTORS = [
  'Inovação',
  'Financeiro',
  'Fiscal',
  'Comercial',
  'CallCenter',
  'RH',
  'DP',
  'Logística',
  'Licitação',
  'TI',
  'Infraestrutura',
  'Marketing',
  'Importação',
] as const;

export type AllowedSector = typeof ALLOWED_SECTORS[number];

export interface CreateCardInput {
  name: string;
  lastDigits: string;
  userId: string;
}

export interface UpdateCardInput {
  name?: string | undefined;
  isActive?: boolean | undefined;
}

export class SubscriptionService {
  // ===== CARDS =====

  static async createCard(data: CreateCardInput) {
    try {
      // Verificar se já existe um cartão com os mesmos últimos dígitos para o usuário
      const existingCard = await prisma.card.findUnique({
        where: {
          userId_lastDigits: {
            userId: data.userId,
            lastDigits: data.lastDigits,
          },
        },
      });

      if (existingCard) {
        throw new Error('Já existe um cartão com estes últimos dígitos para este usuário');
      }

      const card = await prisma.card.create({
        data: {
          name: data.name,
          lastDigits: data.lastDigits,
          userId: data.userId,
        },
        include: {
          subscriptions: {
            where: {
              status: 'ACTIVE',
            },
          },
        },
      });

      logger.info('Cartão criado com sucesso', { cardId: card.id, userId: data.userId });
      return card;
    } catch (error: any) {
      logger.error('Erro ao criar cartão:', error);
      throw error;
    }
  }

  static async listCards(userId: string, includeInactive: boolean = false) {
    try {
      const cards = await prisma.card.findMany({
        where: {
          userId,
          ...(includeInactive ? {} : { isActive: true }),
        },
        include: {
          subscriptions: {
            where: {
              status: 'ACTIVE',
            },
            orderBy: {
              serviceName: 'asc',
            },
          },
          _count: {
            select: {
              subscriptions: {
                where: {
                  status: 'ACTIVE',
                },
              },
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
      });

      return cards;
    } catch (error: any) {
      logger.error('Erro ao listar cartões:', error);
      throw error;
    }
  }

  static async getCardById(cardId: string, userId: string) {
    try {
      const card = await prisma.card.findFirst({
        where: {
          id: cardId,
          userId, // Garantir que o cartão pertence ao usuário
        },
        include: {
          subscriptions: {
            orderBy: {
              serviceName: 'asc',
            },
          },
        },
      });

      if (!card) {
        throw new Error('Cartão não encontrado');
      }

      return card;
    } catch (error: any) {
      logger.error('Erro ao buscar cartão:', error);
      throw error;
    }
  }

  static async updateCard(cardId: string, userId: string, data: UpdateCardInput) {
    try {
      // Verificar se o cartão pertence ao usuário
      const card = await prisma.card.findFirst({
        where: {
          id: cardId,
          userId,
        },
      });

      if (!card) {
        throw new Error('Cartão não encontrado');
      }

      const updateData: any = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.isActive !== undefined) updateData.isActive = data.isActive;

      const updated = await prisma.card.update({
        where: { id: cardId },
        data: updateData,
        include: {
          subscriptions: {
            where: {
              status: 'ACTIVE',
            },
          },
        },
      });

      logger.info('Cartão atualizado com sucesso', { cardId, userId });
      return updated;
    } catch (error: any) {
      logger.error('Erro ao atualizar cartão:', error);
      throw error;
    }
  }

  static async deleteCard(cardId: string, userId: string) {
    try {
      // Verificar se o cartão pertence ao usuário
      const card = await prisma.card.findFirst({
        where: {
          id: cardId,
          userId,
        },
        include: {
          subscriptions: {
            where: {
              status: 'ACTIVE',
            },
          },
        },
      });

      if (!card) {
        throw new Error('Cartão não encontrado');
      }

      // Verificar se há assinaturas ativas
      if (card.subscriptions.length > 0) {
        throw new Error('Não é possível deletar um cartão com assinaturas ativas. Cancele as assinaturas primeiro.');
      }

      await prisma.card.delete({
        where: { id: cardId },
      });

      logger.info('Cartão deletado com sucesso', { cardId, userId });
      return { success: true };
    } catch (error: any) {
      logger.error('Erro ao deletar cartão:', error);
      throw error;
    }
  }

  // ===== SUBSCRIPTIONS =====

  static async createSubscription(data: CreateSubscriptionInput) {
    try {
      // Validar dia do vencimento (1-31)
      if (data.dueDay < 1 || data.dueDay > 31) {
        throw new Error('Dia do vencimento deve estar entre 1 e 31');
      }

      // Validar setor
      if (!data.sector || !ALLOWED_SECTORS.includes(data.sector as AllowedSector)) {
        throw new Error(`Setor inválido. Setores permitidos: ${ALLOWED_SECTORS.join(', ')}`);
      }

      // Verificar se o cartão pertence ao usuário
      const card = await prisma.card.findFirst({
        where: {
          id: data.cardId,
          userId: data.userId,
        },
      });

      if (!card) {
        throw new Error('Cartão não encontrado ou não pertence ao usuário');
      }

      // Resolver departmentId: se não veio, tentar por nome do setor (departments.name = sector)
      let departmentId: string | null = data.departmentId ?? null;
      if (!departmentId && data.sector) {
        const dept = await prisma.department.findFirst({
          where: { name: { equals: data.sector.trim(), mode: 'insensitive' } },
          select: { id: true },
        });
        if (dept) departmentId = dept.id;
      }

      const subscriptionData: any = {
        serviceName: data.serviceName,
        amount: new Prisma.Decimal(data.amount),
        dueDay: data.dueDay,
        cardId: data.cardId,
        sector: data.sector,
        userId: data.userId,
        ...(departmentId ? { departmentId } : {}),
      };

      // Adicionar campos opcionais
      if (data.amountUSD !== undefined) {
        subscriptionData.amountUSD = new Prisma.Decimal(data.amountUSD);
      }
      if (data.exchangeRate !== undefined) {
        subscriptionData.exchangeRate = new Prisma.Decimal(data.exchangeRate);
      }
      if (data.responsibleName) {
        subscriptionData.responsibleName = data.responsibleName;
      }
      if (data.startDate) {
        subscriptionData.startDate = new Date(data.startDate);
      }
      if (data.purpose) {
        subscriptionData.purpose = data.purpose;
      }

      const subscription = await prisma.subscription.create({
        data: subscriptionData,
        include: {
          card: {
            select: {
              id: true,
              name: true,
              lastDigits: true,
            },
          },
        },
      });

      logger.info('Assinatura criada com sucesso', { subscriptionId: subscription.id, userId: data.userId });
      return subscription;
    } catch (error: any) {
      logger.error('Erro ao criar assinatura:', error);
      throw error;
    }
  }

  /**
   * Lista assinaturas com filtro por departamento.
   * allowedDepartmentIds: 'all' = ver todas; string[] = apenas assinaturas desses departamentos (e do próprio usuário se array vazio e não all).
   */
  static async listSubscriptions(
    userId: string, 
    includeCanceled: boolean = false,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const where: any = {
        ...(includeCanceled ? {} : { status: 'ACTIVE' }),
      };

      if (allowedDepartmentIds === 'all') {
        // Admin ou canViewAllSubscriptions: sem filtro de departamento
      } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        // Ver apenas assinaturas dos departamentos permitidos (gestor/membro + extras do admin)
        where.departmentId = { in: allowedDepartmentIds };
      } else {
        // Sem permissão por departamento: só as próprias
        where.userId = userId;
      }

      const subscriptions = await prisma.subscription.findMany({
        where,
        include: {
          card: {
            select: {
              id: true,
              name: true,
              lastDigits: true,
            },
          },
        },
        orderBy: [
          { card: { name: 'asc' } },
          { serviceName: 'asc' },
        ],
      });

      return subscriptions;
    } catch (error: any) {
      logger.error('Erro ao listar assinaturas:', error);
      throw error;
    }
  }

  static async getSubscriptionById(
    subscriptionId: string, 
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const where: any = {
        id: subscriptionId,
      };

      if (allowedDepartmentIds === 'all') {
        // sem filtro extra
      } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        where.departmentId = { in: allowedDepartmentIds };
      } else {
        where.userId = userId;
      }

      const subscription = await prisma.subscription.findFirst({
        where,
        include: {
          card: {
            select: {
              id: true,
              name: true,
              lastDigits: true,
            },
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          creationProof: {
            select: {
              id: true,
              filename: true,
              originalName: true,
              mimeType: true,
              size: true,
              path: true,
              createdAt: true,
            },
          },
        },
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      return subscription;
    } catch (error: any) {
      logger.error('Erro ao buscar assinatura:', error);
      throw error;
    }
  }

  static async updateSubscription(
    subscriptionId: string,
    userId: string,
    data: UpdateSubscriptionInput,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
        include: { card: true },
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const isOwner = subscription.userId === userId;
      const hasDeptAccess =
        allowedDepartmentIds === 'all' ||
        (Array.isArray(allowedDepartmentIds) &&
          allowedDepartmentIds.length > 0 &&
          subscription.departmentId != null &&
          allowedDepartmentIds.includes(subscription.departmentId));

      if (!isOwner && !hasDeptAccess) {
        throw new Error('Assinatura não encontrada');
      }

      // Validar dia do vencimento se fornecido
      if (data.dueDay !== undefined && (data.dueDay < 1 || data.dueDay > 31)) {
        throw new Error('Dia do vencimento deve estar entre 1 e 31');
      }

      // Validar setor se fornecido
      if (data.sector !== undefined && !ALLOWED_SECTORS.includes(data.sector as AllowedSector)) {
        throw new Error(`Setor inválido. Setores permitidos: ${ALLOWED_SECTORS.join(', ')}`);
      }

      // Se estiver mudando o cartão, o novo cartão deve pertencer ao dono da assinatura
      const ownerId = subscription.userId;
      if (data.cardId && data.cardId !== subscription.cardId) {
        const card = await prisma.card.findFirst({
          where: {
            id: data.cardId,
            userId: ownerId,
          },
        });

        if (!card) {
          throw new Error('Cartão não encontrado ou não pertence ao dono da assinatura');
        }
      }

      const updateData: any = {};
      if (data.serviceName) updateData.serviceName = data.serviceName;
      if (data.amount !== undefined) updateData.amount = new Prisma.Decimal(data.amount);
      if (data.amountUSD !== undefined) updateData.amountUSD = data.amountUSD ? new Prisma.Decimal(data.amountUSD) : null;
      if (data.exchangeRate !== undefined) updateData.exchangeRate = data.exchangeRate ? new Prisma.Decimal(data.exchangeRate) : null;
      if (data.responsibleName !== undefined) updateData.responsibleName = data.responsibleName || null;
      if (data.startDate !== undefined) updateData.startDate = data.startDate ? new Date(data.startDate) : null;
      if (data.endDate !== undefined) updateData.endDate = data.endDate ? new Date(data.endDate) : null;
      if (data.purpose !== undefined) updateData.purpose = data.purpose || null;
      if (data.dueDay !== undefined) updateData.dueDay = data.dueDay;
      if (data.cardId) updateData.cardId = data.cardId;
      if (data.sector !== undefined) updateData.sector = data.sector;
      if (data.departmentId !== undefined) updateData.departmentId = data.departmentId || null;
      if (data.status) {
        updateData.status = data.status;
        // Se estiver cancelando, definir canceledAt e endDate
        if (data.status === 'CANCELED' && subscription.status === 'ACTIVE') {
          updateData.canceledAt = new Date();
          if (!updateData.endDate) {
            updateData.endDate = new Date();
          }
        }
      }

      const updated = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: updateData,
        include: {
          card: {
            select: {
              id: true,
              name: true,
              lastDigits: true,
            },
          },
        },
      });

      logger.info('Assinatura atualizada com sucesso', { subscriptionId, userId });
      return updated;
    } catch (error: any) {
      logger.error('Erro ao atualizar assinatura:', error);
      throw error;
    }
  }

  static async deleteSubscription(
    subscriptionId: string,
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const subscription = await prisma.subscription.findUnique({
        where: { id: subscriptionId },
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const isOwner = subscription.userId === userId;
      const hasDeptAccess =
        allowedDepartmentIds === 'all' ||
        (Array.isArray(allowedDepartmentIds) &&
          allowedDepartmentIds.length > 0 &&
          subscription.departmentId != null &&
          allowedDepartmentIds.includes(subscription.departmentId));

      if (!isOwner && !hasDeptAccess) {
        throw new Error('Assinatura não encontrada');
      }

      // Ao invés de deletar, marcar como cancelada
      const updated = await prisma.subscription.update({
        where: { id: subscriptionId },
        data: {
          status: 'CANCELED',
          canceledAt: new Date(),
        },
      });

      logger.info('Assinatura cancelada com sucesso', { subscriptionId, userId });
      return updated;
    } catch (error: any) {
      logger.error('Erro ao cancelar assinatura:', error);
      throw error;
    }
  }

  // ===== HELPERS =====

  /**
   * Agrupa assinaturas por cartão
   */
  static async getSubscriptionsGroupedByCard(
    userId: string, 
    includeCanceled: boolean = false,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const subscriptions = await this.listSubscriptions(userId, includeCanceled, allowedDepartmentIds);
      
      // Agrupar por cartão
      const grouped = subscriptions.reduce((acc, subscription) => {
        const cardId = subscription.cardId;
        if (!acc[cardId]) {
          acc[cardId] = {
            card: subscription.card,
            subscriptions: [],
            total: new Prisma.Decimal(0),
          };
        }
        acc[cardId]!.subscriptions.push(subscription);
        // Somar apenas assinaturas ativas ao total mensal
        if (subscription.status === 'ACTIVE') {
          acc[cardId]!.total = acc[cardId]!.total.add(subscription.amount);
        }
        return acc;
      }, {} as Record<string, {
        card: { id: string; name: string; lastDigits: string };
        subscriptions: any[];
        total: Prisma.Decimal;
      }>);

      // Converter para array e ordenar por nome do cartão
      return Object.values(grouped).sort((a, b) => 
        a.card.name.localeCompare(b.card.name)
      );
    } catch (error: any) {
      logger.error('Erro ao agrupar assinaturas por cartão:', error);
      throw error;
    }
  }

  /**
   * Obter detalhes completos de uma assinatura incluindo histórico
   */
  static async getSubscriptionDetails(subscriptionId: string, userId: string, allowedDepartmentIds?: 'all' | string[]) {
    try {
      const where: any = {
        id: subscriptionId,
      };

      if (allowedDepartmentIds === 'all') {
        // sem filtro
      } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        where.departmentId = { in: allowedDepartmentIds };
      } else {
        where.userId = userId;
      }

      // Tentar buscar com histórico, mas se as tabelas não existirem, buscar sem histórico
      let subscription;
      try {
        subscription = await prisma.subscription.findFirst({
          where,
          include: {
            card: {
              select: {
                id: true,
                name: true,
                lastDigits: true,
              },
            },
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            renewals: {
              orderBy: {
                renewalDate: 'desc',
              },
              include: {
                files: true,
              },
            },
            exchangeRateHistory: {
              orderBy: {
                date: 'desc',
              },
              take: 30, // Últimos 30 registros
            },
            creationProof: {
              select: {
                id: true,
                filename: true,
                originalName: true,
                mimeType: true,
                size: true,
                path: true,
                createdAt: true,
              },
            },
          },
        });
      } catch (includeError: any) {
        // Se houver erro ao incluir relacionamentos (tabelas podem não existir), buscar sem eles
        logger.warn('Erro ao buscar relacionamentos, tentando sem histórico:', includeError?.message);
        subscription = await prisma.subscription.findFirst({
          where,
          include: {
            card: {
              select: {
                id: true,
                name: true,
                lastDigits: true,
              },
            },
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        });
        // Adicionar arrays vazios para os relacionamentos que não foram carregados
        if (subscription) {
          (subscription as any).renewals = [];
          (subscription as any).exchangeRateHistory = [];
        }
      }

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      return subscription;
    } catch (error: any) {
      logger.error('Erro ao buscar detalhes da assinatura:', error);
      throw error;
    }
  }

  /**
   * Registrar uma renovação da assinatura (acesso: dono ou setor permitido)
   */
  static async recordRenewal(
    subscriptionId: string,
    userId: string,
    data: {
      renewalDate: Date;
      amount: number;
      amountUSD?: number;
      exchangeRate?: number;
    },
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const where: any = { id: subscriptionId };
      if (allowedDepartmentIds === 'all') {
        // sem filtro
      } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        where.departmentId = { in: allowedDepartmentIds };
      } else {
        where.userId = userId;
      }

      const subscription = await prisma.subscription.findFirst({
        where,
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const renewal = await prisma.subscriptionRenewal.create({
        data: {
          subscriptionId,
          renewalDate: data.renewalDate,
          amount: new Prisma.Decimal(data.amount),
          amountUSD: data.amountUSD ? new Prisma.Decimal(data.amountUSD) : null,
          exchangeRate: data.exchangeRate ? new Prisma.Decimal(data.exchangeRate) : null,
        },
      });

      logger.info('Renovação registrada', { subscriptionId, renewalId: renewal.id });
      return renewal;
    } catch (error: any) {
      logger.error('Erro ao registrar renovação:', error);
      throw error;
    }
  }

  /**
   * Buscar renovação por ID e validar acesso à assinatura (para anexar comprovante)
   */
  static async getRenewalWithSubscription(
    renewalId: string,
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    const renewal = await prisma.subscriptionRenewal.findUnique({
      where: { id: renewalId },
      include: {
        subscription: {
          select: {
            id: true,
            userId: true,
            sector: true,
            departmentId: true,
          },
        },
      },
    });

    if (!renewal) {
      throw new Error('Renovação não encontrada');
    }

    const sub = renewal.subscription;
    const isOwner = sub.userId === userId;
    const hasDeptAccess =
      allowedDepartmentIds === 'all' ||
      (Array.isArray(allowedDepartmentIds) &&
        allowedDepartmentIds.length > 0 &&
        sub.departmentId != null &&
        allowedDepartmentIds.includes(sub.departmentId));

    if (!isOwner && !hasDeptAccess) {
      throw new Error('Renovação não encontrada');
    }

    return renewal;
  }

  /**
   * Registrar cotação do dólar para uma assinatura
   */
  static async recordExchangeRate(
    subscriptionId: string,
    data: {
      date: Date;
      exchangeRate: number;
      source?: string;
    }
  ) {
    try {
      const rate = await prisma.exchangeRateHistory.create({
        data: {
          subscriptionId,
          date: data.date,
          exchangeRate: new Prisma.Decimal(data.exchangeRate),
          source: data.source || 'Manual',
        },
      });

      logger.info('Cotação registrada', { subscriptionId, rateId: rate.id });
      return rate;
    } catch (error: any) {
      logger.error('Erro ao registrar cotação:', error);
      throw error;
    }
  }
}
