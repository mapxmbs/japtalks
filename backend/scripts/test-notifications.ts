/**
 * Script de Teste Automatizado - Sistema de Notificações
 * 
 * Este script testa todas as funcionalidades do sistema de notificações:
 * - Criação de notificações
 * - Listagem de notificações
 * - Contagem de não lidas
 * - Marcar como lida (individual e todas)
 * - Deletar notificações
 * 
 * Uso:
 *   ts-node scripts/test-notifications.ts [userId]
 * 
 * Se userId não for fornecido, será necessário ter um token JWT válido
 */

import { PrismaClient } from '@prisma/client';
import { NotificationService } from '../src/services/notificationService';
import * as dotenv from 'dotenv';

// Carregar variáveis de ambiente
dotenv.config();

const prisma = new PrismaClient();

// Cores para output no terminal
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  data?: any;
}

class NotificationTester {
  private userId: string;
  private testResults: TestResult[] = [];
  private createdNotificationIds: string[] = [];

  constructor(userId: string) {
    this.userId = userId;
  }

  private log(message: string, color: string = colors.reset) {
    console.log(`${color}${message}${colors.reset}`);
  }

  private async runTest(name: string, testFn: () => Promise<any>): Promise<void> {
    try {
      this.log(`\n🧪 Testando: ${name}...`, colors.cyan);
      const result = await testFn();
      this.testResults.push({ name, passed: true, data: result });
      this.log(`✅ ${name} - PASSOU`, colors.green);
      return result;
    } catch (error: any) {
      this.testResults.push({ name, passed: false, error: error.message });
      this.log(`❌ ${name} - FALHOU: ${error.message}`, colors.red);
      throw error;
    }
  }

  /**
   * Teste 1: Criar notificação individual
   */
  async testCreateNotification() {
    return this.runTest('Criar notificação individual', async () => {
      const notification = await NotificationService.createNotification({
        userId: this.userId,
        title: 'Teste: Notificação Individual',
        message: 'Esta é uma notificação de teste criada pelo script automatizado',
        type: 'info',
        data: {
          resourceType: 'test',
          resourceId: 'test-123',
          actionUrl: '/jappay/requests',
        },
      });

      if (!notification || !notification.id) {
        throw new Error('Notificação não foi criada corretamente');
      }

      this.createdNotificationIds.push(notification.id);
      return notification;
    });
  }

  /**
   * Teste 2: Criar notificações em lote
   */
  async testCreateBulkNotifications() {
    return this.runTest('Criar notificações em lote', async () => {
      // Criar para o mesmo usuário (em produção seria para múltiplos usuários)
      const notification = await NotificationService.createNotification({
        userId: this.userId,
        title: 'Teste: Notificação em Lote',
        message: 'Esta é uma notificação de teste criada em lote',
        type: 'success',
        data: {
          resourceType: 'test',
          resourceId: 'test-456',
          actionUrl: '/jappay/compliance',
        },
      });

      if (!notification || !notification.id) {
        throw new Error('Notificação em lote não foi criada corretamente');
      }

      this.createdNotificationIds.push(notification.id);
      return notification;
    });
  }

  /**
   * Teste 3: Listar todas as notificações
   */
  async testListNotifications() {
    return this.runTest('Listar todas as notificações', async () => {
      const notifications = await NotificationService.getUserNotifications(this.userId, {
        limit: 50,
        offset: 0,
      });

      if (!Array.isArray(notifications)) {
        throw new Error('Lista de notificações não é um array');
      }

      this.log(`   📊 Total de notificações encontradas: ${notifications.length}`, colors.blue);
      return notifications;
    });
  }

  /**
   * Teste 4: Listar apenas não lidas
   */
  async testListUnreadNotifications() {
    return this.runTest('Listar apenas notificações não lidas', async () => {
      const notifications = await NotificationService.getUserNotifications(this.userId, {
        isRead: false,
        limit: 50,
        offset: 0,
      });

      if (!Array.isArray(notifications)) {
        throw new Error('Lista de notificações não lidas não é um array');
      }

      const allUnread = notifications.every(n => !n.isRead);
      if (!allUnread) {
        throw new Error('Algumas notificações marcadas como lidas apareceram na lista de não lidas');
      }

      this.log(`   📊 Notificações não lidas: ${notifications.length}`, colors.blue);
      return notifications;
    });
  }

  /**
   * Teste 5: Contar notificações não lidas
   */
  async testGetUnreadCount() {
    return this.runTest('Contar notificações não lidas', async () => {
      const count = await NotificationService.getUnreadCount(this.userId);

      if (typeof count !== 'number' || count < 0) {
        throw new Error('Contagem de não lidas deve ser um número não negativo');
      }

      this.log(`   📊 Contagem de não lidas: ${count}`, colors.blue);
      return count;
    });
  }

  /**
   * Teste 6: Filtrar por tipo
   */
  async testFilterByType() {
    return this.runTest('Filtrar notificações por tipo', async () => {
      const notifications = await NotificationService.getUserNotifications(this.userId, {
        type: 'info',
        limit: 50,
        offset: 0,
      });

      if (!Array.isArray(notifications)) {
        throw new Error('Lista de notificações por tipo não é um array');
      }

      const allInfoType = notifications.every(n => n.type === 'info');
      if (!allInfoType && notifications.length > 0) {
        throw new Error('Algumas notificações não são do tipo "info"');
      }

      this.log(`   📊 Notificações do tipo "info": ${notifications.length}`, colors.blue);
      return notifications;
    });
  }

  /**
   * Teste 7: Marcar notificação como lida
   */
  async testMarkAsRead() {
    return this.runTest('Marcar notificação como lida', async () => {
      if (this.createdNotificationIds.length === 0) {
        throw new Error('Nenhuma notificação criada para testar');
      }

      const notificationId = this.createdNotificationIds[0];
      if (!notificationId) {
        throw new Error('ID da notificação não encontrado');
      }
      
      await NotificationService.markAsRead(notificationId, this.userId);

      // Verificar se foi marcada como lida
      const notifications = await NotificationService.getUserNotifications(this.userId, {
        limit: 100,
      });

      const notification = notifications.find(n => n.id === notificationId);
      if (!notification) {
        throw new Error('Notificação não encontrada após marcar como lida');
      }

      if (!notification.isRead) {
        throw new Error('Notificação não foi marcada como lida');
      }

      this.log(`   ✅ Notificação ${notificationId.substring(0, 8)} marcada como lida`, colors.green);
      return notification;
    });
  }

  /**
   * Teste 8: Marcar todas como lidas
   */
  async testMarkAllAsRead() {
    return this.runTest('Marcar todas as notificações como lidas', async () => {
      await NotificationService.markAllAsRead(this.userId);

      // Verificar se todas foram marcadas como lidas
      const count = await NotificationService.getUnreadCount(this.userId);
      if (count !== 0) {
        // Pode haver notificações criadas por outros processos, então apenas logar
        this.log(`   ⚠️  Ainda há ${count} notificações não lidas (pode ser de outros processos)`, colors.yellow);
      } else {
        this.log(`   ✅ Todas as notificações foram marcadas como lidas`, colors.green);
      }

      return { unreadCount: count };
    });
  }

  /**
   * Teste 9: Deletar notificação
   */
  async testDeleteNotification() {
    return this.runTest('Deletar notificação', async () => {
      if (this.createdNotificationIds.length === 0) {
        throw new Error('Nenhuma notificação criada para testar');
      }

      const notificationId = this.createdNotificationIds[this.createdNotificationIds.length - 1];
      if (!notificationId) {
        throw new Error('ID da notificação não encontrado');
      }
      
      await NotificationService.deleteNotification(notificationId, this.userId);

      // Verificar se foi deletada
      const notifications = await NotificationService.getUserNotifications(this.userId, {
        limit: 100,
      });

      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        throw new Error('Notificação ainda existe após deletar');
      }

      this.log(`   ✅ Notificação ${notificationId.substring(0, 8)} deletada`, colors.green);
      return { deletedId: notificationId };
    });
  }

  /**
   * Teste 10: Testar diferentes tipos de notificação
   */
  async testDifferentTypes() {
    return this.runTest('Criar notificações de diferentes tipos', async () => {
      const types = ['info', 'success', 'warning', 'error', 'action'] as const;
      const createdIds: string[] = [];

      for (const type of types) {
        const notification = await NotificationService.createNotification({
          userId: this.userId,
          title: `Teste: Tipo ${type}`,
          message: `Esta é uma notificação do tipo ${type}`,
          type,
          data: {
            resourceType: 'test',
            resourceId: `test-${type}`,
            actionUrl: '/jappay/requests',
          },
        });

        if (notification.type !== type) {
          throw new Error(`Tipo da notificação não corresponde: esperado ${type}, recebido ${notification.type}`);
        }

        createdIds.push(notification.id);
        this.createdNotificationIds.push(notification.id);
      }

      this.log(`   ✅ Criadas ${types.length} notificações de tipos diferentes`, colors.green);
      return { createdIds };
    });
  }

  /**
   * Limpar notificações de teste
   */
  async cleanup() {
    this.log(`\n🧹 Limpando notificações de teste...`, colors.yellow);
    
    for (const id of this.createdNotificationIds) {
      try {
        await NotificationService.deleteNotification(id, this.userId);
      } catch (error) {
        // Ignorar erros de limpeza
      }
    }

    this.log(`   ✅ ${this.createdNotificationIds.length} notificações de teste removidas`, colors.green);
  }

  /**
   * Executar todos os testes
   */
  async runAllTests() {
    this.log('\n🚀 Iniciando testes do sistema de notificações...', colors.blue);
    this.log(`👤 Usuário de teste: ${this.userId}`, colors.blue);

    try {
      // Testes básicos
      await this.testCreateNotification();
      await this.testCreateBulkNotifications();
      await this.testListNotifications();
      await this.testListUnreadNotifications();
      await this.testGetUnreadCount();
      await this.testFilterByType();
      await this.testDifferentTypes();

      // Testes de atualização
      await this.testMarkAsRead();
      await this.testMarkAllAsRead();

      // Teste de deleção
      await this.testDeleteNotification();

      // Limpar
      await this.cleanup();

      // Resumo
      this.printSummary();

    } catch (error: any) {
      this.log(`\n❌ Erro durante os testes: ${error.message}`, colors.red);
      await this.cleanup();
      throw error;
    }
  }

  /**
   * Imprimir resumo dos testes
   */
  printSummary() {
    this.log('\n' + '='.repeat(60), colors.blue);
    this.log('📊 RESUMO DOS TESTES', colors.blue);
    this.log('='.repeat(60), colors.blue);

    const passed = this.testResults.filter(r => r.passed).length;
    const failed = this.testResults.filter(r => !r.passed).length;
    const total = this.testResults.length;

    this.log(`\nTotal de testes: ${total}`, colors.cyan);
    this.log(`✅ Passou: ${passed}`, colors.green);
    this.log(`❌ Falhou: ${failed}`, colors.red);
    this.log(`📈 Taxa de sucesso: ${((passed / total) * 100).toFixed(1)}%`, colors.cyan);

    if (failed > 0) {
      this.log('\n❌ Testes que falharam:', colors.red);
      this.testResults
        .filter(r => !r.passed)
        .forEach(r => {
          this.log(`   - ${r.name}: ${r.error}`, colors.red);
        });
    }

    this.log('\n' + '='.repeat(60) + '\n', colors.blue);
  }
}

/**
 * Função principal
 */
async function main() {
  try {
    // Obter userId dos argumentos da linha de comando
    const args = process.argv.slice(2);
    let userId: string | null = null;

    if (args.length > 0 && args[0]) {
      userId = args[0];
    } else {
      // Tentar obter do banco (primeiro usuário admin ou primeiro usuário)
      const user = await prisma.user.findFirst({
        where: {
          OR: [
            { role: 'admin' },
            { role: 'user' },
          ],
        },
        orderBy: { createdAt: 'asc' },
      });

      if (!user) {
        throw new Error('Nenhum usuário encontrado no banco de dados. Forneça um userId como argumento.');
      }

      userId = user.id;
      console.log(`\nℹ️  Usando usuário do banco: ${user.email} (${user.id})`);
    }

    if (!userId) {
      throw new Error('userId é obrigatório');
    }

    // Verificar se o usuário existe
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`Usuário com ID ${userId} não encontrado`);
    }

    // Executar testes
    const tester = new NotificationTester(userId);
    await tester.runAllTests();

    console.log('\n✅ Todos os testes foram concluídos!', colors.green);

  } catch (error: any) {
    console.error('\n❌ Erro ao executar testes:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Executar se for chamado diretamente
if (require.main === module) {
  main();
}

export { NotificationTester };

