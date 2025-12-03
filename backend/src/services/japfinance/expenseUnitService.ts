import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';

export interface CreateExpenseUnitInput {
  name: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export interface UpdateExpenseUnitInput {
  name?: string;
  code?: string;
  description?: string;
  isActive?: boolean;
}

export class ExpenseUnitService {
  /**
   * Lista todas as unidades de despesa
   */
  static async listUnits(filters?: { isActive?: boolean; search?: string }) {
    try {
      const where: any = {};

      if (filters?.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      if (filters?.search) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { code: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      const units = await prisma.expenseUnit.findMany({
        where,
        orderBy: [{ name: 'asc' }],
      });

      return units;
    } catch (error: any) {
      logger.error('Erro ao listar unidades de despesa:', error);
      throw error;
    }
  }

  /**
   * Busca unidade por ID
   */
  static async getUnitById(id: string) {
    try {
      const unit = await prisma.expenseUnit.findUnique({
        where: { id },
      });

      return unit;
    } catch (error: any) {
      logger.error('Erro ao buscar unidade de despesa:', error);
      throw error;
    }
  }

  /**
   * Cria nova unidade de despesa
   */
  static async createUnit(data: CreateExpenseUnitInput) {
    try {
      // Verificar se já existe unidade com mesmo nome ou código
      if (data.name) {
        const existingByName = await prisma.expenseUnit.findUnique({
          where: { name: data.name },
        });
        if (existingByName) {
          throw new Error('Já existe uma unidade de despesa com este nome');
        }
      }

      if (data.code) {
        const existingByCode = await prisma.expenseUnit.findUnique({
          where: { code: data.code },
        });
        if (existingByCode) {
          throw new Error('Já existe uma unidade de despesa com este código');
        }
      }

      const unit = await prisma.expenseUnit.create({
        data: {
          name: data.name,
          code: data.code || null,
          description: data.description || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
        },
      });

      logger.info('Unidade de despesa criada', { unitId: unit.id, name: unit.name });

      return unit;
    } catch (error: any) {
      logger.error('Erro ao criar unidade de despesa:', error);
      throw error;
    }
  }

  /**
   * Atualiza unidade de despesa
   */
  static async updateUnit(id: string, data: UpdateExpenseUnitInput) {
    try {
      // Verificar se unidade existe
      const existing = await prisma.expenseUnit.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new Error('Unidade de despesa não encontrada');
      }

      // Verificar se nome ou código já estão em uso por outra unidade
      if (data.name && data.name !== existing.name) {
        const existingByName = await prisma.expenseUnit.findUnique({
          where: { name: data.name },
        });
        if (existingByName) {
          throw new Error('Já existe uma unidade de despesa com este nome');
        }
      }

      if (data.code && data.code !== existing.code) {
        const existingByCode = await prisma.expenseUnit.findUnique({
          where: { code: data.code },
        });
        if (existingByCode) {
          throw new Error('Já existe uma unidade de despesa com este código');
        }
      }

      const updateData: {
        name?: string;
        code?: string | null;
        description?: string | null;
        isActive?: boolean;
      } = {};

      if (data.name !== undefined) {
        updateData.name = data.name;
      }
      if (data.code !== undefined) {
        updateData.code = data.code;
      }
      if (data.description !== undefined) {
        updateData.description = data.description;
      }
      if (data.isActive !== undefined) {
        updateData.isActive = data.isActive;
      }

      const unit = await prisma.expenseUnit.update({
        where: { id },
        data: updateData,
      });

      logger.info('Unidade de despesa atualizada', { unitId: unit.id });

      return unit;
    } catch (error: any) {
      logger.error('Erro ao atualizar unidade de despesa:', error);
      throw error;
    }
  }

  /**
   * Deleta unidade de despesa (soft delete - apenas desativa)
   */
  static async deleteUnit(id: string) {
    try {
      const existing = await prisma.expenseUnit.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new Error('Unidade de despesa não encontrada');
      }

      // Verificar se há solicitações de pagamento usando esta unidade
      const paymentRequests = await prisma.paymentRequest.count({
        where: { expenseUnitId: id },
      });

      if (paymentRequests > 0) {
        // Soft delete - apenas desativa
        const unit = await prisma.expenseUnit.update({
          where: { id },
          data: { isActive: false },
        });

        logger.info('Unidade de despesa desativada (soft delete)', {
          unitId: id,
          paymentRequestsCount: paymentRequests,
        });

        return {
          unit,
          message: `Unidade desativada. Existem ${paymentRequests} solicitação(ões) de pagamento usando esta unidade.`,
        };
      }

      // Hard delete se não há solicitações
      await prisma.expenseUnit.delete({
        where: { id },
      });

      logger.info('Unidade de despesa excluída', { unitId: id });

      return {
        unit: existing,
        message: 'Unidade de despesa excluída com sucesso',
      };
    } catch (error: any) {
      logger.error('Erro ao excluir unidade de despesa:', error);
      throw error;
    }
  }
}

