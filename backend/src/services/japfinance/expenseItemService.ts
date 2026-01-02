import { prisma } from '../../lib/prisma';
import { logger } from '../../utils/logger';
import ExcelJS from 'exceljs';
import { Prisma } from '@prisma/client';

export interface ExpenseItemData {
  item: string;
  code: string;
  category: string;
  company: string;
  value?: number; // Valor do item (opcional)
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
        // Procurar coluna de valor (VALOR, TOTAL, ORÇAMENTO, etc.)
        if (headerValue.includes('VALOR') || headerValue.includes('TOTAL') || headerValue.includes('ORÇAMENTO') || headerValue.includes('ORCAMENTO')) {
          if (!headers['value']) { // Usar a primeira coluna de valor encontrada
            headers['value'] = colNumber;
          }
        }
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
        value: !!headers['value'],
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
          const valueCol = headers['value'];

          let code = codeCol ? String(row.getCell(codeCol).value || '').trim() : '';
          let category = categoryCol ? String(row.getCell(categoryCol).value || '').trim() : '';
          let company = companyCol ? String(row.getCell(companyCol).value || '').trim() : '';
          
          // Processar valor (número)
          let value = 0;
          if (valueCol) {
            const valueCell = row.getCell(valueCol);
            const valueRaw = valueCell.value;
            if (valueRaw !== null && valueRaw !== undefined && valueRaw !== '') {
              if (typeof valueRaw === 'number') {
                value = valueRaw;
              } else if (typeof valueRaw === 'string') {
                // Tentar converter string para número (remover formatação)
                const cleaned = valueRaw.replace(/[^\d.,-]/g, '').replace(',', '.');
                const parsed = parseFloat(cleaned);
                value = isNaN(parsed) ? 0 : parsed;
              }
            }
          }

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

          const itemData: ExpenseItemData = { 
            item, 
            code,
            category: category || 'Não especificada', // Valor padrão se vazio
            company: company || 'JAPURA', // Valor padrão se vazio
          };
          
          // Incluir value apenas se for maior que 0
          if (value > 0) {
            itemData.value = value;
          }

          result.items.push(itemData);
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
      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true }
      });

      if (!costCenter) {
        throw new Error('Centro de custo não encontrado');
      }

      // Deletar itens existentes do centro de custo antes de adicionar novos
      await prisma.expenseItem.deleteMany({
        where: { costCenterId },
      });

      // Criar itens em batch
      for (const itemData of items) {
        try {
          await prisma.expenseItem.create({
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
        } catch (error: any) {
          errors++;
          logger.error(`Erro ao criar item ${itemData.code}:`, error);
        }
      }

      return { created, updated, errors };
    } catch (error: any) {
      logger.error('Erro ao salvar itens:', error);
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

  /**
   * Processa planilha de itens e cria/atualiza centro de custo automaticamente
   * Este é o fluxo original: upload → cria centro → adiciona itens
   * Se a planilha tiver colunas de valores mensais, também processa o orçamento
   */
  static async processSpreadsheetAndCreateCostCenter(
    buffer: Buffer,
    departmentId: string,
    budgetYear: number = new Date().getFullYear(),
    filename?: string
  ) {
    try {
      // 1. Verificar se a planilha tem colunas de orçamento (valores mensais ou total)
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer as any);
      const worksheet = workbook.worksheets[0];
      if (!worksheet) {
        throw new Error('Planilha vazia ou inválida');
      }

      // Verificar se tem colunas de meses
      const headerRow = worksheet.getRow(1);
      let hasBudgetColumns = false;
      let totalColumnIndex: number | null = null;

      headerRow.eachCell((cell, colNumber) => {
        const headerValue = String(cell.value || '').trim().toUpperCase();
        // Verificar meses
        if (['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'].some(
          month => headerValue.includes(month)
        )) {
          hasBudgetColumns = true;
        }
        // Verificar coluna de total
        if ((headerValue.includes('TOTAL') || headerValue.includes('ORÇAMENTO')) && !headerValue.includes('ANUAL')) {
          totalColumnIndex = colNumber;
        }
      });

      let budgetTotal = new Prisma.Decimal(0);
      let monthlyData: any = null;

      // 2. Se tiver colunas de orçamento, processar usando CostCenterService
      if (hasBudgetColumns || totalColumnIndex) {
        const { CostCenterService } = await import('./costCenterService');
        const { processedItems: budgetItems } = await CostCenterService.parseSpreadsheet(buffer);
        
        // Calcular total do orçamento
        const totalAnual = budgetItems.reduce((sum, item) => sum + (item.totalAnual || 0), 0);
        budgetTotal = new Prisma.Decimal(totalAnual.toFixed(2));

        // Preparar dados mensais
        const aggregatedMonthlyValues = Array(12).fill(0);
        budgetItems.forEach(item => {
          (item.monthlyValues || []).forEach((value, index) => {
            if (index < 12) {
              aggregatedMonthlyValues[index] += Number(value) || 0;
            }
          });
        });

        monthlyData = {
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
      } else if (totalColumnIndex) {
        // Se não tem meses mas tem coluna de total, somar todos os valores
        let sum = 0;
        for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
          const row = worksheet.getRow(rowNumber);
          const cell = row.getCell(totalColumnIndex);
          const value = cell.value;
          if (value && typeof value === 'number') {
            sum += value;
          } else if (value && typeof value === 'string') {
            const numValue = parseFloat(value.replace(/[^\d.,-]/g, '').replace(',', '.'));
            if (!isNaN(numValue)) {
              sum += numValue;
            }
          }
        }
        budgetTotal = new Prisma.Decimal(sum.toFixed(2));
      }

      // 3. Processar planilha como ITENS (ITEM, CÓDIGO, CATEGORIA, EMPRESA)
      const tempCostCenterId = 'temp-' + Date.now();
      const processResult = await this.processSpreadsheet(buffer, tempCostCenterId);

      if (processResult.items.length === 0) {
        throw new Error('Nenhum item válido encontrado na planilha');
      }

      // 4. Buscar ou criar centro de custo
      const department = await prisma.department.findUnique({
        where: { id: departmentId },
      });

      if (!department) {
        throw new Error('Departamento não encontrado');
      }

      const departmentName = department.name;
      const costCenterCode = departmentName
        .substring(0, 10)
        .toUpperCase()
        .replace(/\s+/g, '-')
        .replace(/[^A-Z0-9-]/g, '');

      // Buscar centro existente
      let costCenter = await prisma.costCenter.findFirst({
        where: {
          departmentId: department.id,
          budgetYear,
        },
      });

      let wasCreated = false;

      if (!costCenter) {
        // Criar novo centro de custo
        costCenter = await prisma.costCenter.create({
          data: {
            code: costCenterCode,
            description: `${departmentName} - Orçamento ${budgetYear}`,
            departmentId: department.id,
            budgetYear,
            budgetTotal,
            metadata: monthlyData ? {
              monthlyData,
              lastUpload: new Date().toISOString(),
              filename,
            } as any : undefined,
          },
        });
        wasCreated = true;

        // Criar balance se tiver orçamento
        if (budgetTotal.gt(0)) {
          await prisma.costCenterBalance.create({
            data: {
              costCenterId: costCenter.id,
              budgetYear,
              budgetTotal,
              budgetCommitted: new Prisma.Decimal(0),
              budgetSpent: new Prisma.Decimal(0),
              budgetAvailable: budgetTotal,
            },
          });
        }
      } else {
        // Atualizar centro existente com novo orçamento se fornecido
        if (budgetTotal.gt(0)) {
          await prisma.costCenter.update({
            where: { id: costCenter.id },
            data: {
              budgetTotal,
              metadata: monthlyData ? {
                ...((costCenter.metadata as any) || {}),
                monthlyData,
                lastUpload: new Date().toISOString(),
                filename,
              } as any : costCenter.metadata,
            },
          });

          // Atualizar ou criar balance
          const existingBalance = await prisma.costCenterBalance.findUnique({
            where: {
              costCenterId_budgetYear: {
                costCenterId: costCenter.id,
                budgetYear,
              },
            },
          });

          if (existingBalance) {
            await prisma.costCenterBalance.update({
              where: {
                costCenterId_budgetYear: {
                  costCenterId: costCenter.id,
                  budgetYear,
                },
              },
              data: {
                budgetTotal,
                budgetAvailable: budgetTotal.minus(existingBalance.budgetCommitted).minus(existingBalance.budgetSpent),
              },
            });
          } else {
            await prisma.costCenterBalance.create({
              data: {
                costCenterId: costCenter.id,
                budgetYear,
                budgetTotal,
                budgetCommitted: new Prisma.Decimal(0),
                budgetSpent: new Prisma.Decimal(0),
                budgetAvailable: budgetTotal,
              },
            });
          }
        }
      }

      // 5. Salvar itens na tabela expense_items
      const saveResult = await this.saveItemsFromSpreadsheet(
        processResult.items,
        costCenter.id,
        department.id
      );

      return {
        costCenter: {
          id: costCenter.id,
          code: costCenter.code,
          description: costCenter.description,
          wasCreated,
        },
        processing: {
          totalRows: processResult.totalRows,
          processedItems: processResult.processedItems,
          skippedItems: processResult.skippedItems,
          errors: processResult.errors,
        },
        saving: saveResult,
        filename,
      };
    } catch (error: any) {
      logger.error('Erro ao processar planilha e criar centro de custo:', error);
      throw error;
    }
  }
}

