import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

// Client com delegates de Gestão de Assinaturas (card, subscription, etc.). Evita erro quando o Prisma
// é resolvido da raiz do monorepo e o client foi gerado sem esses modelos no tipo.
const db = prisma as any;
import { getCurrentUsdBrlRate } from './exchangeRateService';
import { NotificationService } from './notificationService';
import { SubscriptionError } from '../errors/subscriptionErrors';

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
  /**
   * Retorna IDs de usuários que são gestores ou membros dos departamentos informados.
   * Usado para filtrar assinaturas/cartões por visibilidade (evita duplicação em ~8 pontos).
   */
  private static async getUserIdsInDepartments(departmentIds: string[]): Promise<string[]> {
    const [managerIds, memberIds] = await Promise.all([
      prisma.department.findMany({
        where: { id: { in: departmentIds } },
        select: { managerId: true },
      }).then((rows) => rows.map((d) => d.managerId).filter((id): id is string => id != null)),
      prisma.departmentUser.findMany({
        where: { departmentId: { in: departmentIds } },
        select: { userId: true },
      }).then((rows) => rows.map((r) => r.userId)),
    ]);
    return [...new Set([...managerIds, ...memberIds])];
  }

  // ===== CARDS =====

  static async createCard(data: CreateCardInput) {
    try {
      // Verificar se já existe um cartão com os mesmos últimos dígitos para o usuário
      const existingCard = await db.card.findUnique({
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

      const card = await db.card.create({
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

  /**
   * Lista cartões visíveis ao usuário:
   * - Próprios cartões (criados pelo usuário)
   * - Cartões usados em assinaturas que o usuário pode ver (mesmo departamento, ou "ver todas", ou departamentos extras)
   * Assim, usuários do mesmo setor/departamento veem os mesmos cartões registrados.
   */
  static async listCards(
    userId: string,
    includeInactive: boolean = false,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      const baseWhere: { isActive?: boolean } = includeInactive ? {} : { isActive: true };

      if (allowedDepartmentIds === 'all') {
        // Quem vê todas as assinaturas vê todos os cartões
        const cards = await db.card.findMany({
          where: baseWhere,
          include: {
            subscriptions: {
              where: { status: 'ACTIVE' },
              orderBy: { serviceName: 'asc' },
            },
            _count: {
              select: {
                subscriptions: { where: { status: 'ACTIVE' } },
              },
            },
          },
          orderBy: { name: 'asc' },
        });
        return cards;
      }

      if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        // 1) Cartões em assinaturas com departamento preenchido (nos departamentos permitidos)
        const cardIdsFromDept = await db.subscription.findMany({
          where: {
            departmentId: { in: allowedDepartmentIds },
            status: 'ACTIVE',
          },
          select: { cardId: true },
          distinct: ['cardId'],
        }).then((rows: { cardId: string }[]) => rows.map((r: { cardId: string }) => r.cardId));

        // 2) Cartões em assinaturas SEM departamento (departmentId null): incluir se o DONO da assinatura
        //    é gestor ou membro de algum dos departamentos permitidos (mesmo setor enxerga)
        const userIdsInAllowedDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);

        const cardIdsFromNullDept =
          userIdsInAllowedDepts.length > 0
            ? await db.subscription.findMany({
                where: {
                  departmentId: null,
                  status: 'ACTIVE',
                  userId: { in: userIdsInAllowedDepts },
                },
                select: { cardId: true },
                distinct: ['cardId'],
              }).then((rows: { cardId: string }[]) => rows.map((r: { cardId: string }) => r.cardId))
            : [];

        const cardIds = [...new Set([...cardIdsFromDept, ...cardIdsFromNullDept])];
        const where = {
          ...baseWhere,
          OR: [
            { userId },
            ...(cardIds.length > 0 ? [{ id: { in: cardIds } }] : []),
          ],
        };

        const cards = await db.card.findMany({
          where,
          include: {
            subscriptions: {
              where: { status: 'ACTIVE' },
              orderBy: { serviceName: 'asc' },
            },
            _count: {
              select: {
                subscriptions: { where: { status: 'ACTIVE' } },
              },
            },
          },
          orderBy: { name: 'asc' },
        });
        return cards;
      }

      // Sem permissão por departamento: apenas próprios cartões
      const cards = await db.card.findMany({
        where: {
          userId,
          ...baseWhere,
        },
        include: {
          subscriptions: {
            where: { status: 'ACTIVE' },
            orderBy: { serviceName: 'asc' },
          },
          _count: {
            select: {
              subscriptions: { where: { status: 'ACTIVE' } },
            },
          },
        },
        orderBy: { name: 'asc' },
      });

      return cards;
    } catch (error: any) {
      logger.error('Erro ao listar cartões:', error);
      throw error;
    }
  }

  /**
   * Busca cartão por ID. Só retorna se o usuário tiver permissão (findFirst com filtro;
   * não carrega dados do banco para usuários sem acesso).
   */
  static async getCardById(
    cardId: string,
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    try {
      let where: { id: string; OR?: Array<{ userId: string } | { id: { in: string[] } }> } = { id: cardId };

      if (allowedDepartmentIds === 'all') {
        // qualquer cartão
      } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
        const cardIdsFromDept = await db.subscription.findMany({
          where: { departmentId: { in: allowedDepartmentIds }, status: 'ACTIVE' },
          select: { cardId: true },
          distinct: ['cardId'],
        }).then((rows: { cardId: string }[]) => rows.map((r: { cardId: string }) => r.cardId));
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        const cardIdsFromNull =
          userIdsInDepts.length > 0
            ? await db.subscription.findMany({
                where: { departmentId: null, status: 'ACTIVE', userId: { in: userIdsInDepts } },
                select: { cardId: true },
                distinct: ['cardId'],
              }).then((rows: { cardId: string }[]) => rows.map((r: { cardId: string }) => r.cardId))
            : [];
        const cardIds = [...new Set([...cardIdsFromDept, ...cardIdsFromNull])];
        where = {
          id: cardId,
          OR: [{ userId }, ...(cardIds.length > 0 ? [{ id: { in: cardIds } }] : [])],
        };
      } else {
        (where as any).userId = userId;
      }

      const card = await db.card.findFirst({
        where,
        include: {
          subscriptions: {
            orderBy: { serviceName: 'asc' },
          },
        },
      });

      if (!card) {
        throw new SubscriptionError('Cartão não encontrado', 'CARD_NOT_FOUND');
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
      const card = await db.card.findFirst({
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

      const updated = await db.card.update({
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
      const card = await db.card.findFirst({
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

      await db.card.delete({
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
      const card = await db.card.findFirst({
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

      const subscription = await db.subscription.create({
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
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        where.OR = [
          { departmentId: { in: allowedDepartmentIds } },
          ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
        ];
      } else {
        where.userId = userId;
      }

      const subscriptions = await db.subscription.findMany({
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
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        where.OR = [
          { departmentId: { in: allowedDepartmentIds } },
          ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
        ];
      } else {
        where.userId = userId;
      }

      const subscription = await db.subscription.findFirst({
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
      const subscription = await db.subscription.findUnique({
        where: { id: subscriptionId },
        include: { card: true },
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const isOwner = subscription.userId === userId;
      let hasDeptAccess =
        allowedDepartmentIds === 'all' ||
        (Array.isArray(allowedDepartmentIds) &&
          allowedDepartmentIds.length > 0 &&
          subscription.departmentId != null &&
          allowedDepartmentIds.includes(subscription.departmentId));
      if (!hasDeptAccess && Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0 && subscription.departmentId == null) {
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        hasDeptAccess = userIdsInDepts.includes(subscription.userId);
      }

      if (!isOwner && !hasDeptAccess) {
        throw new SubscriptionError('Assinatura não encontrada', 'NOT_FOUND');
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
        const card = await db.card.findFirst({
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

      const updated = await db.subscription.update({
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
      const subscription = await db.subscription.findUnique({
        where: { id: subscriptionId },
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const isOwner = subscription.userId === userId;
      let hasDeptAccess =
        allowedDepartmentIds === 'all' ||
        (Array.isArray(allowedDepartmentIds) &&
          allowedDepartmentIds.length > 0 &&
          subscription.departmentId != null &&
          allowedDepartmentIds.includes(subscription.departmentId));
      if (!hasDeptAccess && Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0 && subscription.departmentId == null) {
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        hasDeptAccess = userIdsInDepts.includes(subscription.userId);
      }

      if (!isOwner && !hasDeptAccess) {
        throw new SubscriptionError('Assinatura não encontrada', 'NOT_FOUND');
      }

      // Ao invés de deletar, marcar como cancelada
      const updated = await db.subscription.update({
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
      const grouped = subscriptions.reduce((acc: Record<string, { card: { id: string; name: string; lastDigits: string }; subscriptions: any[]; total: Prisma.Decimal }>, subscription: any) => {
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
      const list = Object.values(grouped) as { card: { name: string } }[];
      return list.sort((a, b) => a.card.name.localeCompare(b.card.name));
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
        const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
        where.OR = [
          { departmentId: { in: allowedDepartmentIds } },
          ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
        ];
      } else {
        where.userId = userId;
      }

      // Tentar buscar com histórico, mas se as tabelas não existirem, buscar sem histórico
      let subscription;
      try {
        subscription = await db.subscription.findFirst({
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
        subscription = await db.subscription.findFirst({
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
        const [managerIds, memberIds] = await Promise.all([
          prisma.department.findMany({
            where: { id: { in: allowedDepartmentIds } },
            select: { managerId: true },
          }).then((rows) => rows.map((d) => d.managerId).filter(Boolean) as string[]),
          prisma.departmentUser.findMany({
            where: { departmentId: { in: allowedDepartmentIds } },
            select: { userId: true },
          }).then((rows) => rows.map((r) => r.userId)),
        ]);
        const userIdsInDepts = [...new Set([...managerIds, ...memberIds])];
        where.OR = [
          { departmentId: { in: allowedDepartmentIds } },
          ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
        ];
      } else {
        where.userId = userId;
      }

      const subscription = await db.subscription.findFirst({
        where,
      });

      if (!subscription) {
        throw new Error('Assinatura não encontrada');
      }

      const renewal = await db.subscriptionRenewal.create({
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
   * Processa renovações automáticas: para cada assinatura ativa (que o usuário pode ver) cujo dia de vencimento é hoje
   * e ainda não tem renovação registrada neste mês, cria a renovação e envia notificação no sino para o dono da assinatura.
   * Chamado ao listar assinaturas (ex.: ao abrir a página) para que renovações e alertas fiquem em dia.
   */
  static async processDueRenewals(
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ): Promise<{ processed: number }> {
    const now = new Date();
    const todayDay = now.getDate();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const where: any = {
      status: 'ACTIVE',
      dueDay: todayDay,
    };
    if (allowedDepartmentIds === 'all') {
      // sem filtro de departamento
    } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
      const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
      where.OR = [
        { departmentId: { in: allowedDepartmentIds } },
        ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
      ];
    } else {
      where.userId = userId;
    }

    const subscriptions = await db.subscription.findMany({
      where,
      select: {
        id: true,
        userId: true,
        serviceName: true,
        amount: true,
        amountUSD: true,
        dueDay: true,
      },
    });

    // Uma única chamada à API de cotação para todas as assinaturas em USD (evita N chamadas)
    let sharedExchangeRate: number | null = null;
    const subsWithUsd = subscriptions.filter((s: { amountUSD?: unknown }) => s.amountUSD && Number(s.amountUSD) > 0);
    if (subsWithUsd.length > 0) {
      try {
        const cotacao = await getCurrentUsdBrlRate();
        sharedExchangeRate = cotacao.rate;
      } catch (err) {
        logger.warn('Erro ao buscar cotação na renovação automática', { error: (err as Error).message });
      }
    }

    let processed = 0;
    for (const sub of subscriptions) {
      const existing = await db.subscriptionRenewal.findFirst({
        where: {
          subscriptionId: sub.id,
          renewalDate: { gte: firstOfMonth, lte: lastOfMonth },
        },
      });
      if (existing) continue;

      const dueDay = Math.min(sub.dueDay, new Date(year, month + 1, 0).getDate());
      const renewalDate = new Date(year, month, dueDay);

      let amountBRL: number;
      let amountUSD: number | undefined;
      let exchangeRate: number | undefined;
      const subAmountUSD = sub.amountUSD ? Number(sub.amountUSD) : null;
      if (subAmountUSD != null && subAmountUSD > 0 && sharedExchangeRate != null) {
        exchangeRate = sharedExchangeRate;
        amountBRL = Number((subAmountUSD * exchangeRate).toFixed(2));
        amountUSD = subAmountUSD;
      } else if (subAmountUSD != null && subAmountUSD > 0) {
        continue; // cotação indisponível, pular esta assinatura em USD
      } else {
        amountBRL = Number(sub.amount);
      }

      try {
        await db.subscriptionRenewal.create({
          data: {
            subscriptionId: sub.id,
            renewalDate,
            amount: new Prisma.Decimal(amountBRL),
            amountUSD: amountUSD != null ? new Prisma.Decimal(amountUSD) : null,
            exchangeRate: exchangeRate != null ? new Prisma.Decimal(exchangeRate) : null,
          },
        });
      } catch (createErr: any) {
        if (createErr?.code === 'P2002') {
          continue; // constraint único (subscriptionId, renewalDate): outra requisição já criou
        }
        throw createErr;
      }
      processed++;

      const valueText = amountBRL.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      try {
        await NotificationService.createNotification({
          userId: sub.userId,
          title: 'Assinatura vence hoje',
          message: `Efetue o pagamento: ${sub.serviceName} - ${valueText}`,
          type: 'warning',
          data: {
            resourceType: 'subscription',
            resourceId: sub.id,
            actionUrl: '/jappay/subscriptions',
          },
        });
      } catch (notifErr) {
        logger.warn('Erro ao criar notificação de assinatura vencendo', { subscriptionId: sub.id, error: (notifErr as Error).message });
      }
    }

    if (processed > 0) {
      logger.info('Renovações automáticas processadas', { userId, processed });
    }
    return { processed };
  }

  /**
   * Renovação com um clique: usa data de vencimento do mês atual e, se assinatura em USD, busca cotação atual (único momento que consome API de cotação na renovação).
   * Verifica se já existe renovação no mês para evitar duplicatas (cliques duplos).
   */
  static async quickRenew(
    subscriptionId: string,
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ): Promise<{ renewal: any; amountBRL: number; amountUSD?: number; exchangeRate?: number }> {
    const where: any = { id: subscriptionId };
    if (allowedDepartmentIds === 'all') {
      // sem filtro
    } else if (Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0) {
      const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
      where.OR = [
        { departmentId: { in: allowedDepartmentIds } },
        ...(userIdsInDepts.length > 0 ? [{ departmentId: null, userId: { in: userIdsInDepts } }] : []),
      ];
    } else {
      where.userId = userId;
    }

    const subscription = await db.subscription.findFirst({
      where,
      select: {
        id: true,
        status: true,
        amount: true,
        amountUSD: true,
        dueDay: true,
      },
    });

    if (!subscription) {
      throw new SubscriptionError('Assinatura não encontrada', 'NOT_FOUND');
    }
    if (subscription.status !== 'ACTIVE') {
      throw new SubscriptionError('Somente assinaturas ativas podem ser renovadas', 'NOT_ACTIVE');
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const lastOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const existingRenewal = await db.subscriptionRenewal.findFirst({
      where: {
        subscriptionId,
        renewalDate: { gte: firstOfMonth, lte: lastOfMonth },
      },
    });
    if (existingRenewal) {
      throw new SubscriptionError('Já existe renovação registrada para este mês.', 'ALREADY_RENEWED');
    }

    const dueDay = Math.min(subscription.dueDay, new Date(year, month + 1, 0).getDate());
    const renewalDate = new Date(year, month, dueDay);

    let amountBRL: number;
    let amountUSD: number | undefined;
    let exchangeRate: number | undefined;

    const subAmountUSD = subscription.amountUSD ? Number(subscription.amountUSD) : null;
    if (subAmountUSD != null && subAmountUSD > 0) {
      const cotacao = await getCurrentUsdBrlRate();
      exchangeRate = cotacao.rate;
      amountBRL = Number((subAmountUSD * exchangeRate).toFixed(2));
      amountUSD = subAmountUSD;
    } else {
      amountBRL = Number(subscription.amount);
    }

    let renewal;
    try {
      renewal = await db.subscriptionRenewal.create({
        data: {
          subscriptionId,
          renewalDate,
          amount: new Prisma.Decimal(amountBRL),
          amountUSD: amountUSD != null ? new Prisma.Decimal(amountUSD) : null,
          exchangeRate: exchangeRate != null ? new Prisma.Decimal(exchangeRate) : null,
        },
      });
    } catch (createErr: any) {
      if (createErr?.code === 'P2002') {
        throw new SubscriptionError('Já existe renovação registrada para este mês.', 'ALREADY_RENEWED');
      }
      throw createErr;
    }

    logger.info('Renovação rápida registrada', { subscriptionId, renewalId: renewal.id, amountBRL, exchangeRate });
    const result: { renewal: typeof renewal; amountBRL: number; amountUSD?: number; exchangeRate?: number } = {
      renewal,
      amountBRL,
    };
    if (amountUSD !== undefined) result.amountUSD = amountUSD;
    if (exchangeRate !== undefined) result.exchangeRate = exchangeRate;
    return result;
  }

  /**
   * Buscar renovação por ID e validar acesso à assinatura (para anexar comprovante)
   */
  static async getRenewalWithSubscription(
    renewalId: string,
    userId: string,
    allowedDepartmentIds?: 'all' | string[]
  ) {
    const renewal = await db.subscriptionRenewal.findUnique({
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
    let hasDeptAccess =
      allowedDepartmentIds === 'all' ||
      (Array.isArray(allowedDepartmentIds) &&
        allowedDepartmentIds.length > 0 &&
        sub.departmentId != null &&
        allowedDepartmentIds.includes(sub.departmentId));

    if (!hasDeptAccess && Array.isArray(allowedDepartmentIds) && allowedDepartmentIds.length > 0 && sub.departmentId == null) {
      const userIdsInDepts = await this.getUserIdsInDepartments(allowedDepartmentIds);
      hasDeptAccess = userIdsInDepts.includes(sub.userId);
    }

    if (!isOwner && !hasDeptAccess) {
      throw new SubscriptionError('Renovação não encontrada', 'RENEWAL_NOT_FOUND');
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
      const rate = await db.exchangeRateHistory.create({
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
