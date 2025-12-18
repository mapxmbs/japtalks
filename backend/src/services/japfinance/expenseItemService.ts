import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import ExcelJS from 'exceljs';

export interface ExpenseItemData {
  item: string;
  code: string;
  category: string;
  company: string;
}

export interface SpreadsheetProcessResult {
  totalRows: number;
  processedItems: number;
  skippedItems: number;
  errors: Array<{ row: number; error: string }>;
  items: ExpenseItemData[];
}

export class ExpenseItemService {
  /**
   * Processa planilha Excel e retorna itens
   */
  static async processSpreadsheet(
    buffer: Buffer,
    costCenterId: string
  ): Promise<SpreadsheetProcessResult> {
    try {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as any);

      const worksheet = workbook.worksheets[0];
      if (!worksheet) {
        throw new Error('Planilha vazia ou inválida');
      }

      // Encontrar linha de cabeçalho (primeira linha)
      const headerRow = worksheet.getRow(1);
      const headers: Record<string, number> = {};

      headerRow.eachCell((cell, colNumber) => {
        const headerValue = String(cell.value || '').trim().toUpperCase();
        if (headerValue.includes('ITEM')) headers['item'] = colNumber;
        if (headerValue.includes('CÓDIGO') || headerValue.includes('CODIGO')) headers['code'] = colNumber;
        if (headerValue.includes('CATEGORIA')) headers['category'] = colNumber;
        if (headerValue.includes('EMPRESA')) headers['company'] = colNumber;
      });

      // Validar que encontrou as colunas obrigatórias
      if (!headers['item']) {
        throw new Error(
          `Coluna obrigatória não encontrada: ITEM. ` +
          `Colunas esperadas: ITEM (obrigatório), CÓDIGO (obrigatório), CATEGORIA (opcional), EMPRESA (opcional)`
        );
      }
      if (!headers['code']) {
        throw new Error(
          `Coluna obrigatória não encontrada: CÓDIGO. ` +
          `A coluna CÓDIGO é obrigatória e deve conter o código do plano de contas para cada item.`
        );
      }

      // Log das colunas encontradas
      logger.info('Colunas encontradas na planilha', {
        item: !!headers['item'],
        code: !!headers['code'],
        category: !!headers['category'],
        company: !!headers['company'],
      });

      const result: SpreadsheetProcessResult = {
        totalRows: worksheet.rowCount - 1, // Excluindo cabeçalho
        processedItems: 0,
        skippedItems: 0,
        errors: [],
        items: [],
      };

      // Processar cada linha (começando da linha 2)
      for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
        const row = worksheet.getRow(rowNumber);
        try {
          // Garantir que o header de ITEM existe (já validado acima)
          const itemCol = headers['item']!;
          
          // Obter valor de ITEM (obrigatório)
          const item = String(row.getCell(itemCol).value || '').trim();

          // Pular linhas vazias (sem ITEM)
          if (!item) {
            result.skippedItems++;
            continue;
          }

          // Obter valores opcionais (usar valor padrão se coluna não existir ou célula vazia)
          const codeCol = headers['code'];
          const categoryCol = headers['category'];
          const companyCol = headers['company'];

          let code = codeCol ? String(row.getCell(codeCol).value || '').trim() : '';
          let category = categoryCol ? String(row.getCell(categoryCol).value || '').trim() : '';
          let company = companyCol ? String(row.getCell(companyCol).value || '').trim() : '';

          // Log de debug para campos vazios
          if (!category && categoryCol) {
            logger.debug(`Linha ${rowNumber}: Categoria vazia, usando padrão`);
          }
          if (!company && companyCol) {
            logger.debug(`Linha ${rowNumber}: Empresa vazia, usando padrão`);
          }

          // Código é obrigatório e deve vir da planilha
          // O código representa a categoria do plano de contas, não o item em si
          // Por isso, múltiplos itens podem ter o mesmo código
          if (!code) {
            result.errors.push({
              row: rowNumber,
              error: 'Código não encontrado. A coluna CÓDIGO é obrigatória e deve conter o código do plano de contas.'
            });
            result.skippedItems++;
            continue; // Pular esta linha
          }

          // Validar apenas que ITEM não está vazio (já validado acima)
          // Campos opcionais podem estar vazios, mas code precisa ser único

          result.items.push({ 
            item, 
            code,
            category: category || 'Não especificada', // Valor padrão se vazio
            company: company || 'JAPURA' // Valor padrão se vazio
          });
          result.processedItems++;
        } catch (error: any) {
          result.skippedItems++;
          result.errors.push({
            row: rowNumber,
            error: error.message || 'Erro ao processar linha',
          });
        }
      }

      logger.info('Planilha processada', {
        costCenterId,
        totalRows: result.totalRows,
        processedItems: result.processedItems,
        skippedItems: result.skippedItems,
      });

      return result;
    } catch (error: any) {
      logger.error('Erro ao processar planilha:', error);
      throw new Error(`Erro ao processar planilha: ${error.message}`);
    }
  }

  /**
   * Salva itens da planilha no banco de dados
   */
  static async saveItemsFromSpreadsheet(
    items: ExpenseItemData[],
    costCenterId: string,
    departmentId?: string
  ): Promise<{ created: number; updated: number; errors: number }> {
    let created = 0;
    let updated = 0;
    let errors = 0;

    try {
      logger.info('💾 Salvando itens da planilha:', {
        costCenterId,
        itemsToSave: items.length,
        departmentId
      });

      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true }
      });

      if (!costCenter) {
        throw new Error('Centro de custo não encontrado');
      }

      logger.info('📋 Centro de custo encontrado:', {
        id: costCenter.id,
        code: costCenter.code,
        department: costCenter.department?.name
      });

      // Deletar itens existentes do centro de custo antes de adicionar novos
      const deleted = await prisma.expenseItem.deleteMany({
        where: { costCenterId },
      });

      logger.info(`🗑️ Itens antigos deletados: ${deleted.count}`);

      // Criar itens em batch
      for (const itemData of items) {
        try {
          const newItem = await prisma.expenseItem.create({
            data: {
              item: itemData.item,
              code: itemData.code,
              category: itemData.category,
              company: itemData.company,
              costCenterId,
              departmentId: departmentId || costCenter.departmentId,
            },
          });
          created++;
          if (created <= 3) {
            logger.info(`✅ Item criado (exemplo ${created}):`, {
              id: newItem.id,
              item: newItem.item,
              costCenterId: newItem.costCenterId
            });
          }
        } catch (error: any) {
          errors++;
          logger.error(`❌ Erro ao criar item ${itemData.code}:`, error);
        }
      }

      logger.info('💾 Itens salvos no banco de dados', {
        costCenterId,
        created,
        updated,
        errors,
      });

      return { created, updated, errors };
    } catch (error: any) {
      logger.error('❌ Erro ao salvar itens:', error);
      throw error;
    }
  }

  /**
   * Lista itens com busca opcional
   */
  static async listItems(filters: {
    costCenterId?: string;
    departmentId?: string;
    search?: string;
    limit?: number;
  }) {
    try {
      logger.info('🔍 Buscando itens com filtros:', filters);
      
      const where: any = {};

      if (filters.costCenterId) {
        where.costCenterId = filters.costCenterId;
      }

      if (filters.departmentId) {
        where.departmentId = filters.departmentId;
      }

      if (filters.search) {
        where.OR = [
          { item: { contains: filters.search, mode: 'insensitive' } },
          { code: { contains: filters.search, mode: 'insensitive' } },
          { category: { contains: filters.search, mode: 'insensitive' } },
          { company: { contains: filters.search, mode: 'insensitive' } },
        ];
      }

      logger.info('📝 WHERE clause:', JSON.stringify(where, null, 2));

      const items = await prisma.expenseItem.findMany({
        where,
        take: filters.limit || 50,
        orderBy: [
          { item: 'asc' },
          { code: 'asc' },
        ],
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

      logger.info(`✅ Itens encontrados: ${items.length}`);
      if (items.length > 0 && items[0]) {
        logger.info('📦 Primeiro item:', {
          id: items[0].id,
          item: items[0].item,
          costCenterId: items[0].costCenterId,
          costCenterCode: items[0].costCenter?.code
        });
      }

      return items;
    } catch (error: any) {
      logger.error('❌ Erro ao listar itens:', error);
      throw error;
    }
  }

  /**
   * Busca itens por código
   * Retorna array pois múltiplos itens podem ter o mesmo código (mesma categoria do plano de contas)
   */
  static async getItemByCode(code: string, costCenterId?: string) {
    try {
      const where: any = { code };
      if (costCenterId) {
        where.costCenterId = costCenterId;
      }

      const items = await prisma.expenseItem.findMany({
        where,
        include: {
          costCenter: {
            select: {
              id: true,
              code: true,
            },
          },
        },
        orderBy: [
          { code: 'asc' },
          { item: 'asc' }
        ]
      });

      return items; // Retorna array (pode haver múltiplos itens com mesmo código)
    } catch (error: any) {
      logger.error('Erro ao buscar itens por código:', error);
      throw error;
    }
  }
}

