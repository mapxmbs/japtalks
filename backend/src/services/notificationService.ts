import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';
import { notificationStreamService } from './notificationStreamService';
import { SlackService } from './integrations/slackService';

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error' | 'action';
  data?: {
    resourceType?: string;
    resourceId?: string;
    actionUrl?: string;
    [key: string]: any;
  };
  slackBlocks?: object[];
  slackAttachments?: object[];
  skipSlack?: boolean;
}

export interface NotificationFilters {
  isRead?: boolean;
  type?: string;
  limit?: number;
  offset?: number;
}

export class NotificationService {
  // Cache para usuários de compliance
  private static complianceUsersCache: {
    userIds: string[];
    lastUpdated: Date;
    moduleName: string;
  } | null = null;

  // Cache para usuários de scheduling
  private static schedulingUsersCache: {
    userIds: string[];
    lastUpdated: Date;
    moduleName: string;
  } | null = null;

  // Cache para usuários de accounts payable
  private static accountsPayableUsersCache: {
    userIds: string[];
    lastUpdated: Date;
    moduleName: string;
  } | null = null;

  // Cache para usuários de accounts paid
  private static accountsPaidUsersCache: {
    userIds: string[];
    lastUpdated: Date;
    moduleName: string;
  } | null = null;

  // Cache para usuários CFO
  private static cfoUsersCache: {
    userIds: string[];
    lastUpdated: Date;
    moduleName: string;
  } | null = null;
  private static slackColumnsAvailableCache: boolean | null = null;

  private static async hasSlackColumns(): Promise<boolean> {
    if (this.slackColumnsAvailableCache !== null) return this.slackColumnsAvailableCache;
    try {
      const rows = await prisma.$queryRaw<Array<{ has_user_id: boolean; has_notify: boolean }>>`
        SELECT
          EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'users'
              AND column_name = 'slack_user_id'
          ) AS has_user_id,
          EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'users'
              AND column_name = 'slack_notify'
          ) AS has_notify
      `;
      const ok = !!rows?.[0]?.has_user_id && !!rows?.[0]?.has_notify;
      this.slackColumnsAvailableCache = ok;
      return ok;
    } catch {
      this.slackColumnsAvailableCache = false;
      return false;
    }
  }

  /**
   * Criar notificação individual
   */
  static async createNotification(input: CreateNotificationInput) {
    try {
      const notification = await prisma.notification.create({
        data: {
          userId: input.userId,
          title: input.title,
          message: input.message,
          type: input.type || 'info',
          data: input.data ? JSON.parse(JSON.stringify(input.data)) : null,
        },
      });

      logger.info('📬 Notificação criada', {
        notificationId: notification.id,
        userId: input.userId,
        type: input.type,
        title: input.title,
      });

      // Enviar notificação em tempo real via SSE IMEDIATAMENTE (sem bloquear)
      try {
        // Enviar notificação primeiro (mais importante)
        notificationStreamService.sendNotification(input.userId, notification);
        
        // Atualizar contador de forma assíncrona (não bloquear o envio da notificação)
        this.getUnreadCount(input.userId)
          .then((unreadCount) => {
            notificationStreamService.sendUnreadCountUpdate(input.userId, unreadCount);
          })
          .catch((error: any) => {
            logger.warn('Erro ao atualizar contador de não lidas (não crítico):', {
              error: error?.message,
              notificationId: notification.id,
            });
          });
      } catch (error: any) {
        // Não falhar a criação se o SSE falhar
        logger.warn('Erro ao enviar notificação via SSE (não crítico):', {
          error: error?.message,
          notificationId: notification.id,
        });
      }

      // Slack DM (fire-and-forget, não bloqueia)
      if (!input.skipSlack) {
        this.trySlackDm(input.userId, `${input.title}\n${input.message}`, input.slackBlocks, input.slackAttachments).catch(() => undefined);
      }

      return notification;
    } catch (error: any) {
      logger.error('Erro ao criar notificação:', {
        error: error?.message,
        input,
      });
      throw error;
    }
  }

  /**
   * Tentar enviar Slack DM se usuário tiver slackNotify=true.
   * Se slackUserId não estiver definido, tenta lookup automático por e-mail e salva o resultado.
   * Busca o bot token global da SystemSetting 'slack_org_bot_token'.
   */
  private static async trySlackDm(userId: string, text: string, blocks?: object[], attachments?: object[]): Promise<void> {
    try {
      const hasSlackColumns = await this.hasSlackColumns();
      if (!hasSlackColumns) return;

      const [user, setting] = await Promise.all([
        prisma.user.findUnique({
          where: { id: userId },
          select: { email: true },
        }),
        prisma.systemSetting.findUnique({ where: { key: 'slack_org_bot_token' } }),
      ]);
      if (!user) return;

      const slackRows = await prisma.$queryRaw<Array<{ slackUserId: string | null; slackNotify: boolean }>>`
        SELECT
          slack_user_id AS "slackUserId",
          slack_notify  AS "slackNotify"
        FROM users
        WHERE id = ${userId}
        LIMIT 1
      `;
      const slackProfile = slackRows?.[0];
      if (!slackProfile?.slackNotify) return;

      const botToken = (setting?.value as { token?: string })?.token;
      if (!botToken) return;

      let slackUserId = slackProfile.slackUserId;

      // Lookup automático por e-mail se ainda não tiver slackUserId
      if (!slackUserId && user.email) {
        slackUserId = await SlackService.lookupUserByEmail(botToken, user.email);
        if (slackUserId) {
          await prisma.$executeRaw`
            UPDATE users
            SET slack_user_id = ${slackUserId}
            WHERE id = ${userId}
          `;
          logger.info('Slack: slackUserId vinculado automaticamente', { userId, slackUserId });
        }
      }

      if (!slackUserId) return;
      await SlackService.sendDirectMessage(botToken, slackUserId, text, blocks, attachments);
    } catch (err: any) {
      logger.warn('trySlackDm: falhou (não crítico):', { userId, error: err.message });
    }
  }

  /**
   * Buscar usuários com acesso à Compliance
   */
  static async getComplianceUsers(
    moduleName: 'japfinance' | 'jappay' = 'jappay',
    useCache = true
  ): Promise<string[]> {
    // Verificar cache (válido por 5 minutos)
    if (useCache && this.complianceUsersCache) {
      const cacheAge = Date.now() - this.complianceUsersCache.lastUpdated.getTime();
      const isSameModule = this.complianceUsersCache.moduleName === moduleName;
      
      if (isSameModule && cacheAge < 5 * 60 * 1000) {
        return this.complianceUsersCache.userIds;
      }
    }

    try {
      // Buscar usuários com permissão de compliance
      const permissions = await prisma.modulePermission.findMany({
        where: {
          moduleName,
          canAccessCompliance: true,
        },
        select: { userId: true },
      });

      // Buscar admins (sempre têm acesso)
      const admins = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });

      const userIds = [
        ...permissions.map(p => p.userId),
        ...admins.map(a => a.id),
      ];

      // Remover duplicatas
      const uniqueUserIds = Array.from(new Set(userIds));

      // Atualizar cache
      this.complianceUsersCache = {
        userIds: uniqueUserIds,
        lastUpdated: new Date(),
        moduleName,
      };

      logger.debug('👥 Usuários de compliance carregados', {
        moduleName,
        count: uniqueUserIds.length,
      });

      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar usuários de compliance:', {
        error: error?.message,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Criar notificações em lote
   */
  static async createBulkNotifications(
    userIds: string[],
    title: string,
    message: string,
    type: 'info' | 'success' | 'warning' | 'error' | 'action' = 'info',
    data?: any
  ) {
    if (userIds.length === 0) {
      logger.warn('⚠️ Tentativa de criar notificações em lote sem usuários');
      return { count: 0 };
    }

    try {
      // Criar notificações individualmente para obter os IDs
      const notifications = await Promise.all(
        userIds.map(userId =>
          prisma.notification.create({
            data: {
              userId,
              title,
              message,
              type,
              data: data ? JSON.parse(JSON.stringify(data)) : null,
            },
          })
        )
      );

      logger.info('📬 Notificações em lote criadas', {
        count: notifications.length,
        type,
      });

      // Enviar notificações em tempo real via SSE para cada usuário (em paralelo)
      try {
        // Agrupar por userId e enviar
        const notificationsByUser = new Map<string, any[]>();
        notifications.forEach((notif) => {
          if (!notificationsByUser.has(notif.userId)) {
            notificationsByUser.set(notif.userId, []);
          }
          notificationsByUser.get(notif.userId)!.push(notif);
        });

        // Enviar notificações IMEDIATAMENTE para todos os usuários em paralelo
        const sendPromises = Array.from(notificationsByUser.entries()).map(async ([userId, userNotifications]) => {
          // Enviar todas as notificações do usuário primeiro
          userNotifications.forEach((notif: any) => {
            notificationStreamService.sendNotification(userId, notif);
          });
          
          // Atualizar contador de forma assíncrona (não bloquear)
          this.getUnreadCount(userId)
            .then((unreadCount) => {
              notificationStreamService.sendUnreadCountUpdate(userId, unreadCount);
            })
            .catch((error: any) => {
              logger.warn('Erro ao atualizar contador de não lidas em lote (não crítico):', {
                error: error?.message,
                userId,
              });
            });
        });

        // Não esperar o resultado, apenas iniciar o envio
        Promise.all(sendPromises).catch((error: any) => {
          logger.warn('Erro ao enviar algumas notificações em lote via SSE (não crítico):', {
            error: error?.message,
          });
        });
      } catch (error: any) {
        // Não falhar se o SSE falhar
        logger.warn('Erro ao enviar notificações em lote via SSE (não crítico):', {
          error: error?.message,
        });
      }

      return { count: notifications.length };
    } catch (error: any) {
      logger.error('Erro ao criar notificações em lote:', {
        error: error?.message,
        userIdsCount: userIds.length,
      });
      throw error;
    }
  }

  /**
   * Listar notificações do usuário
   */
  static async getUserNotifications(userId: string, filters?: NotificationFilters) {
    try {
      const where: any = { userId };

      if (filters?.isRead !== undefined) {
        where.isRead = filters.isRead;
      }

      if (filters?.type) {
        where.type = filters.type;
      }

      const notifications = await prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: filters?.limit || 50,
        skip: filters?.offset || 0,
      });

      return notifications;
    } catch (error: any) {
      logger.error('Erro ao buscar notificações:', {
        error: error?.message,
        userId,
      });
      throw error;
    }
  }

  /**
   * Contar notificações não lidas
   */
  static async getUnreadCount(userId: string) {
    try {
      return await prisma.notification.count({
        where: {
          userId,
          isRead: false,
        },
      });
    } catch (error: any) {
      logger.error('Erro ao contar notificações não lidas:', {
        error: error?.message,
        userId,
      });
      return 0;
    }
  }

  /**
   * Marcar notificação como lida
   */
  static async markAsRead(notificationId: string, userId: string) {
    try {
      const notification = await prisma.notification.updateMany({
        where: {
          id: notificationId,
          userId, // Garantir que só pode marcar suas próprias notificações
        },
        data: { isRead: true },
      });

      if (notification.count === 0) {
        throw new Error('Notificação não encontrada ou sem permissão');
      }

      return { success: true };
    } catch (error: any) {
      logger.error('Erro ao marcar notificação como lida:', {
        error: error?.message,
        notificationId,
        userId,
      });
      throw error;
    }
  }

  /**
   * Marcar todas as notificações como lidas
   */
  static async markAllAsRead(userId: string) {
    try {
      await prisma.notification.updateMany({
        where: {
          userId,
          isRead: false,
        },
        data: { isRead: true },
      });

      // Atualizar contador via SSE
      try {
        const unreadCount = await this.getUnreadCount(userId);
        notificationStreamService.sendUnreadCountUpdate(userId, unreadCount);
      } catch (error: any) {
        logger.warn('Erro ao atualizar contador via SSE (não crítico):', {
          error: error?.message,
        });
      }

      return { success: true };
    } catch (error: any) {
      logger.error('Erro ao marcar todas as notificações como lidas:', {
        error: error?.message,
        userId,
      });
      throw error;
    }
  }

  /**
   * Deletar notificação
   */
  static async deleteNotification(notificationId: string, userId: string) {
    try {
      const notification = await prisma.notification.deleteMany({
        where: {
          id: notificationId,
          userId, // Garantir que só pode deletar suas próprias notificações
        },
      });

      if (notification.count === 0) {
        throw new Error('Notificação não encontrada ou sem permissão');
      }

      return { success: true };
    } catch (error: any) {
      logger.error('Erro ao deletar notificação:', {
        error: error?.message,
        notificationId,
        userId,
      });
      throw error;
    }
  }

  /**
   * Buscar usuários com acesso a Scheduling/Accounts Payable
   */
  static async getSchedulingUsers(
    moduleName: 'japfinance' | 'jappay' = 'jappay',
    useCache = true
  ): Promise<string[]> {
    // Verificar cache (válido por 5 minutos)
    if (useCache && this.schedulingUsersCache) {
      const cacheAge = Date.now() - this.schedulingUsersCache.lastUpdated.getTime();
      const isSameModule = this.schedulingUsersCache.moduleName === moduleName;
      
      if (isSameModule && cacheAge < 5 * 60 * 1000) {
        return this.schedulingUsersCache.userIds;
      }
    }

    try {
      const permissions = await prisma.modulePermission.findMany({
        where: {
          moduleName,
          OR: [
            { canAccessScheduling: true },
            { canAccessAccountsPayable: true },
          ],
        },
        select: { userId: true },
      });
      const admins = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });
      const userIds = [
        ...permissions.map(p => p.userId),
        ...admins.map(a => a.id),
      ];
      const uniqueUserIds = Array.from(new Set(userIds));
      this.schedulingUsersCache = {
        userIds: uniqueUserIds,
        lastUpdated: new Date(),
        moduleName,
      };
      logger.debug('👥 Usuários de scheduling carregados', {
        moduleName,
        count: uniqueUserIds.length,
      });
      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar usuários de scheduling:', {
        error: error?.message,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Buscar usuários com acesso a Accounts Payable
   */
  static async getAccountsPayableUsers(
    moduleName: 'japfinance' | 'jappay' = 'jappay',
    useCache = true
  ): Promise<string[]> {
    // Verificar cache (válido por 5 minutos)
    if (useCache && this.accountsPayableUsersCache) {
      const cacheAge = Date.now() - this.accountsPayableUsersCache.lastUpdated.getTime();
      const isSameModule = this.accountsPayableUsersCache.moduleName === moduleName;
      
      if (isSameModule && cacheAge < 5 * 60 * 1000) {
        return this.accountsPayableUsersCache.userIds;
      }
    }

    try {
      const permissions = await prisma.modulePermission.findMany({
        where: {
          moduleName,
          canAccessAccountsPayable: true,
        },
        select: { userId: true },
      });
      const admins = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });
      const userIds = [
        ...permissions.map(p => p.userId),
        ...admins.map(a => a.id),
      ];
      const uniqueUserIds = Array.from(new Set(userIds));
      this.accountsPayableUsersCache = {
        userIds: uniqueUserIds,
        lastUpdated: new Date(),
        moduleName,
      };
      logger.debug('👥 Usuários de accounts payable carregados', {
        moduleName,
        count: uniqueUserIds.length,
      });
      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar usuários de accounts payable:', {
        error: error?.message,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Buscar usuários com acesso a Accounts Paid
   */
  static async getAccountsPaidUsers(
    moduleName: 'japfinance' | 'jappay' = 'jappay',
    useCache = true
  ): Promise<string[]> {
    // Verificar cache (válido por 5 minutos)
    if (useCache && this.accountsPaidUsersCache) {
      const cacheAge = Date.now() - this.accountsPaidUsersCache.lastUpdated.getTime();
      const isSameModule = this.accountsPaidUsersCache.moduleName === moduleName;
      
      if (isSameModule && cacheAge < 5 * 60 * 1000) {
        return this.accountsPaidUsersCache.userIds;
      }
    }

    try {
      const permissions = await prisma.modulePermission.findMany({
        where: {
          moduleName,
          canAccessAccountsPaid: true,
        },
        select: { userId: true },
      });
      const admins = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });
      const userIds = [
        ...permissions.map(p => p.userId),
        ...admins.map(a => a.id),
      ];
      const uniqueUserIds = Array.from(new Set(userIds));
      this.accountsPaidUsersCache = {
        userIds: uniqueUserIds,
        lastUpdated: new Date(),
        moduleName,
      };
      logger.debug('👥 Usuários de accounts paid carregados', {
        moduleName,
        count: uniqueUserIds.length,
      });
      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar usuários de accounts paid:', {
        error: error?.message,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Buscar gestor de um departamento
   */
  static async getDepartmentManager(departmentId: string): Promise<string | null> {
    try {
      const department = await prisma.department.findUnique({
        where: { id: departmentId },
        select: { managerId: true },
      });

      return department?.managerId || null;
    } catch (error: any) {
      logger.error('Erro ao buscar gestor do departamento:', {
        error: error?.message,
        departmentId,
      });
      return null;
    }
  }

  /**
   * Buscar usuários CFO (admins + usuários com canViewAllCostCenters)
   */
  static async getCFOUsers(
    moduleName: 'japfinance' | 'jappay' = 'jappay',
    useCache = true
  ): Promise<string[]> {
    // Verificar cache (válido por 5 minutos)
    if (useCache && this.cfoUsersCache) {
      const cacheAge = Date.now() - this.cfoUsersCache.lastUpdated.getTime();
      const isSameModule = this.cfoUsersCache.moduleName === moduleName;
      
      if (isSameModule && cacheAge < 5 * 60 * 1000) {
        return this.cfoUsersCache.userIds;
      }
    }

    try {
      // Buscar usuários com permissão de ver todos os centros de custo (CFO/Controller)
      const permissions = await prisma.modulePermission.findMany({
        where: {
          moduleName,
          canViewAllCostCenters: true,
        },
        select: { userId: true },
      });

      // Buscar admins (sempre têm acesso)
      const admins = await prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });

      const userIds = [
        ...permissions.map(p => p.userId),
        ...admins.map(a => a.id),
      ];

      // Remover duplicatas
      const uniqueUserIds = Array.from(new Set(userIds));

      // Atualizar cache
      this.cfoUsersCache = {
        userIds: uniqueUserIds,
        lastUpdated: new Date(),
        moduleName,
      };

      logger.debug('👥 Usuários CFO carregados', {
        moduleName,
        count: uniqueUserIds.length,
      });

      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar usuários CFO:', {
        error: error?.message,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Buscar destinatários para alertas de orçamento (gestor + CFO)
   */
  static async getBudgetAlertRecipients(
    departmentId: string | null,
    moduleName: 'japfinance' | 'jappay' = 'jappay'
  ): Promise<string[]> {
    const userIds: string[] = [];

    try {
      // Buscar gestor do departamento
      if (departmentId) {
        const managerId = await this.getDepartmentManager(departmentId);
        if (managerId) {
          userIds.push(managerId);
        }
      }

      // Buscar CFO
      const cfoUserIds = await this.getCFOUsers(moduleName);
      userIds.push(...cfoUserIds);

      // Remover duplicatas
      const uniqueUserIds = Array.from(new Set(userIds));

      logger.debug('👥 Destinatários de alerta de orçamento carregados', {
        departmentId,
        moduleName,
        count: uniqueUserIds.length,
      });

      return uniqueUserIds;
    } catch (error: any) {
      logger.error('Erro ao buscar destinatários de alerta de orçamento:', {
        error: error?.message,
        departmentId,
        moduleName,
      });
      return [];
    }
  }

  /**
   * Notificar aprovadores quando uma nova submissao e criada em um form com aprovacao.
   */
  static async notifyApproversOfNewSubmission(
    approverIds: string[],
    submitterName: string,
    formTitle: string,
    submissionId: string
  ) {
    if (approverIds.length === 0) return;
    try {
      await this.createBulkNotifications(
        approverIds,
        'Nova submissao aguardando aprovacao',
        `${submitterName} enviou uma resposta no formulario "${formTitle}".`,
        'action',
        { resourceType: 'submission', resourceId: submissionId, actionUrl: `/inbox` }
      );
    } catch (error: any) {
      logger.error('Erro ao notificar aprovadores de nova submissao:', { error: error?.message });
    }
  }

  /**
   * Notificar o submitter sobre o resultado da aprovacao/rejeicao.
   */
  static async notifySubmitterOfDecision(
    submitterId: string,
    reviewerName: string,
    formTitle: string,
    submissionId: string,
    approved: boolean,
    skipSlack = false
  ) {
    try {
      const action = approved ? 'aprovada' : 'rejeitada';
      await this.createNotification({
        userId: submitterId,
        title: `Submissao ${action}`,
        message: `Sua resposta no formulario "${formTitle}" foi ${action} por ${reviewerName}.`,
        type: approved ? 'success' : 'warning',
        data: { resourceType: 'submission', resourceId: submissionId },
        skipSlack,
      });
    } catch (error: any) {
      logger.error('Erro ao notificar submitter sobre decisao:', { error: error?.message });
    }
  }

  /**
   * Notificar o proximo aprovador em uma sequencia.
   */
  static async notifyNextSequentialApprover(
    nextApproverId: string,
    formTitle: string,
    submissionId: string,
    stepNumber: number,
    totalSteps: number
  ) {
    try {
      await this.createNotification({
        userId: nextApproverId,
        title: 'E sua vez de aprovar',
        message: `Etapa ${stepNumber} de ${totalSteps} no formulario "${formTitle}" aguarda sua aprovacao.`,
        type: 'action',
        data: { resourceType: 'submission', resourceId: submissionId, actionUrl: `/inbox` },
      });
    } catch (error: any) {
      logger.error('Erro ao notificar proximo aprovador sequencial:', { error: error?.message });
    }
  }

  /**
   * Envia Slack DM com resultado da análise de crédito ao solicitante.
   * Formato compatível com o template N8N existente.
   */
  static async sendCreditAnalysisSlackDm(
    submitterId: string,
    formSchema: any,
    submissionData: Record<string, any>,
    approved: boolean,
    approvalComments?: string
  ): Promise<void> {
    try {
      const [user, setting] = await Promise.all([
        prisma.user.findUnique({
          where: { id: submitterId },
          select: { email: true, slackUserId: true, slackNotify: true },
        }),
        prisma.systemSetting.findUnique({ where: { key: 'slack_org_bot_token' } }),
      ]);

      if (!user?.slackNotify) return;
      const botToken = (setting?.value as { token?: string })?.token;
      if (!botToken) return;

      let slackUserId = user.slackUserId;
      if (!slackUserId && user.email) {
        slackUserId = await SlackService.lookupUserByEmail(botToken, user.email);
        if (slackUserId) {
          await prisma.user.update({ where: { id: submitterId }, data: { slackUserId } });
          logger.info('Slack: slackUserId vinculado automaticamente (crédito)', { submitterId, slackUserId });
        }
      }
      if (!slackUserId) return;

      const fields = this.extractFieldValuesByName(formSchema, submissionData);

      const vendedor = fields['consultorjapura'] || 'N/A';
      const filial = fields['unidadejapura'] || 'N/A';
      const cliente = fields['cliente'] || 'N/A';
      const razao = fields['razaosocial'] || 'N/A';
      const cnpj = fields['cnpj'] || 'N/A';
      const status = fields['status'] || 'N/A';
      const valor = fields['valorda'] || '0';

      const valorNum = typeof valor === 'string' ? parseFloat(valor) : Number(valor);
      const valorFormatado = isNaN(valorNum)
        ? 'R$ 0,00'
        : valorNum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

      const resultado = approved ? 'APROVADO' : 'REPROVADO';
      const linhaObservacao = approvalComments
        ? `*Observação:* ${approvalComments}\n`
        : '';

      const message =
        `*Atenção! Nova atualização de análise de crédito!*\n\n` +
        `<@${slackUserId}> você tem uma nova análise:\n\n` +
        `*Vendedor:* ${vendedor}\n` +
        `*Filial:* ${filial}\n` +
        `*Cliente:* ${cliente}\n` +
        `*Razão Social:* ${razao}\n` +
        `*CNPJ:* ${cnpj}\n` +
        `*Status:* ${status}\n` +
        linhaObservacao +
        `*Valor da Análise:* ${valorFormatado}\n` +
        `*Resultado:* *${resultado}*`;

      await SlackService.sendDirectMessage(botToken, slackUserId, message);
      logger.info('Slack DM de análise de crédito enviado', { submitterId, resultado, slackUserId });
    } catch (err: any) {
      logger.warn('Erro ao enviar Slack DM de análise de crédito (não crítico):', {
        submitterId,
        error: err.message,
      });
    }
  }

  /**
   * Mapeia field IDs → field names usando o formSchema.
   */
  private static extractFieldValuesByName(
    formSchema: any,
    submissionData: Record<string, any>
  ): Record<string, any> {
    const result: Record<string, any> = {};
    if (!formSchema?.fields || !Array.isArray(formSchema.fields)) return result;
    for (const field of formSchema.fields) {
      if (field.id && field.name && submissionData[field.id] !== undefined) {
        result[field.name] = submissionData[field.id];
      }
    }
    return result;
  }

  /**
   * Invalidar cache de usuários de compliance
   */
  static invalidateComplianceUsersCache() {
    this.complianceUsersCache = null;
    logger.debug('🗑️ Cache de usuários de compliance invalidado');
  }

  /**
   * Invalidar cache de usuários de scheduling
   */
  static invalidateSchedulingUsersCache() {
    this.schedulingUsersCache = null;
    logger.debug('🗑️ Cache de usuários de scheduling invalidado');
  }

  /**
   * Invalidar cache de usuários de accounts payable
   */
  static invalidateAccountsPayableUsersCache() {
    this.accountsPayableUsersCache = null;
    logger.debug('🗑️ Cache de usuários de accounts payable invalidado');
  }

  /**
   * Invalidar cache de usuários de accounts paid
   */
  static invalidateAccountsPaidUsersCache() {
    this.accountsPaidUsersCache = null;
    logger.debug('🗑️ Cache de usuários de accounts paid invalidado');
  }

  /**
   * Invalidar cache de usuários CFO
   */
  static invalidateCFOUsersCache() {
    this.cfoUsersCache = null;
    logger.debug('🗑️ Cache de usuários CFO invalidado');
  }
}

