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
   * Normaliza valor monetário de string para número
   * Remove símbolos de moeda (R$, $) e processa formato brasileiro (47.000,00)
   */
  private static normalizeMonetaryValue(raw: any): number {
    if (raw === null || raw === undefined) return 0;
    if (typeof raw === 'number') return raw;
    if (typeof raw !== 'string') return 0;
    
    let value = raw.trim();
    if (!value) return 0;
    
    // Remover símbolos de moeda e espaços (R$, $, BRL, etc.)
    value = value.replace(/^[R$]+\s*/i, ''); // Remove R$ ou $ no início
    value = value.replace(/\s*[R$]+/i, ''); // Remove R$ ou $ no final
    value = value.replace(/\s+/g, ''); // Remove todos os espaços
    
    // Processar separadores de milhar e decimal
    const lastComma = value.lastIndexOf(',');
    const lastDot = value.lastIndexOf('.');
    
    if (lastComma !== -1 && lastDot !== -1) {
      // Tem ambos: formato brasileiro (47.000,00) ou americano (47,000.00)
      const decimalSep = lastComma > lastDot ? ',' : '.';
      if (decimalSep === ',') {
        // Formato brasileiro: 47.000,00
        value = value.replace(/\./g, '').replace(',', '.');
      } else {
        // Formato americano: 47,000.00
        value = value.replace(/,/g, '');
      }
    } else if (lastComma !== -1) {
      // Só tem vírgula: formato brasileiro (assumir que pontos são milhar se existirem)
      value = value.replace(/\./g, '').replace(',', '.');
    } else if (lastDot !== -1) {
      // Só tem ponto: pode ser milhar ou decimal
      const parts = value.split('.');
      if (parts.length > 2) {
        // múltiplos pontos → tratar como milhar + decimal no último
        const decimal = parts.pop();
        value = parts.join('') + '.' + decimal;
      } else if (parts.length === 2 && parts[1] && parts[1].length === 3) {
        // padrão milhar.xxx sem decimal
        value = parts.join('');
      }
    } else {
      // Sem separadores, apenas números
      value = value.replace(/[^\d-]/g, '');
    }
    
    const num = parseFloat(value);
    if (isNaN(num)) return 0;
    
    // Arredondar para 2 casas decimais (centavos) para evitar erros de ponto flutuante
    // Exemplo: 120403.20000000003 → 120403.20
    return Math.round(num * 100) / 100;
  }

  /**
   * Obtém o valor de uma célula, suportando fórmulas
   */
  private static getCellValue(cell: ExcelJS.Cell): any {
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
        // Se é string formatada, retornar para processamento (será arredondado em normalizeMonetaryValue)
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
          if (/^[\d.]+(\+[\d.]+)+$/.test(expression)) {
            // Calcular soma simples e arredondar para 2 casas decimais
            const sum = expression.split('+').reduce((acc, val) => {
              const num = parseFloat(val);
              return acc + (isNaN(num) ? 0 : num);
            }, 0);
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
    // IMPORTANTE: Aceitar 0 como valor válido (não tratar como falsy)
    if (typeof cell.value === 'number') {
      // Se for 0, retornar 0 diretamente (não arredondar, pois roundMonetary(0) = 0)
      if (cell.value === 0) {
        return 0;
      }
      return roundMonetary(cell.value);
    }
    // Se for string "0", retornar como está
    if (cell.value === '0') {
      return cell.value;
    }
    return cell.value;
  }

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

      // Verificar se a planilha tem colunas de orçamento (valores mensais ou total)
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

      // Se tiver colunas de orçamento, processar usando CostCenterService para obter valores mensais e totais
      let budgetItemsMap: Map<string, { totalAnual: number; monthlyValues: number[] }> = new Map();
      if (hasBudgetColumns || totalColumnIndex) {
        try {
          const { CostCenterService } = await import('./costCenterService');
          const { processedItems: budgetItems } = await CostCenterService.parseSpreadsheet(buffer);
          
          // Criar mapa para buscar valores por item e código
          budgetItems.forEach(budgetItem => {
            const key = `${budgetItem.item}|${budgetItem.code}`;
            budgetItemsMap.set(key, {
              totalAnual: budgetItem.totalAnual || 0,
              monthlyValues: budgetItem.monthlyValues || []
            });
          });
        } catch (error: any) {
          // Se não conseguir processar como planilha de orçamento, continuar sem valores de orçamento
          logger.warn('Não foi possível processar colunas de orçamento no processSpreadsheet:', error.message);
        }
      }

      // Encontrar linha de cabeçalho (primeira linha)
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
          const itemUpper = item.toUpperCase().trim();

          // Pular linhas vazias (sem ITEM)
          if (!item) {
            result.skippedItems++;
            continue;
          }

          // Pular linhas de totais (ex.: "Total", "Total mensal", "TOTAL", "Total mês", etc.)
          // Verificar se é exatamente "total" ou começa com "total" seguido de espaço ou fim
          const isTotalLine = itemUpper === 'TOTAL' || 
                              itemUpper.startsWith('TOTAL ') || 
                              itemUpper === 'TOTAL MENSAL' ||
                              itemUpper === 'TOTAL MÊS' ||
                              itemUpper === 'TOTAL MES';
          if (isTotalLine) {
            result.skippedItems++;
            continue;
          }

          // Obter valores opcionais (usar valor padrão se coluna não existir ou célula vazia)
          const codeCol = headers['code'];
          const categoryCol = headers['category'];
          const companyCol = headers['company'];
          const valueCol = headers['value'];

          // Extrair código - aceitar 0 como valor válido
          let code = '';
          if (codeCol) {
            const codeCell = row.getCell(codeCol);
            // Tentar obter valor de diferentes formas
            let codeValue = this.getCellValue(codeCell);
            let rawValue = codeCell.value;
            
            // Se getCellValue retornou null mas a célula tem valor, usar rawValue
            if ((codeValue === null || codeValue === undefined) && rawValue !== null && rawValue !== undefined) {
              codeValue = rawValue;
            }
            
            // Verificar PRIMEIRO se o valor é 0 (número ou string) - antes de qualquer outra coisa
            // Isso garante que células com valor 0 sejam capturadas imediatamente
            // Usar comparação mais flexível para capturar 0 em diferentes formatos
            const isZero = (val: any): boolean => {
              if (val === 0 || val === '0') return true;
              if (val === null || val === undefined) return false;
              const numVal = Number(val);
              return numVal === 0 && !isNaN(numVal);
            };
            
            if (isZero(codeValue) || isZero(rawValue) || isZero(codeCell.value)) {
              code = '0';
            } else {
              // Função auxiliar para normalizar código
              const normalizeCode = (val: any): string | null => {
                // PRIMEIRO: Verificar se é exatamente 0 (número ou string) - ANTES de outras verificações
                if (val === 0 || val === '0') {
                  return '0';
                }
                
                // Se é null ou undefined, retornar '0' (tratar células vazias como código "0")
                if (val === null || val === undefined) {
                  return '0';
                }
                
                // Converter para string e fazer trim
                const str = String(val).trim();
                
                // Se após trim é "0", retornar '0'
                if (str === '0') {
                  return '0';
                }
                
                // Se após trim ficou vazio, tratar como '0' (célula vazia = código "0")
                if (str === '') {
                  return '0';
                }
                
                // Se tem conteúdo, retornar
                return str;
              };
              
              // Tentar primeiro com codeValue (que pode ser de getCellValue ou rawValue)
              code = normalizeCode(codeValue) || '';
              
              // Se ainda não tem código, tentar com rawValue diretamente (fallback)
              if (!code && rawValue !== null && rawValue !== undefined) {
                code = normalizeCode(rawValue) || '';
              }
              
              // Última tentativa: verificar se a célula tem valor 0 de outras formas
              if (!code) {
                // Verificar se há algum valor numérico 0 escondido
                const cellText = (codeCell as any).text || String(codeCell.value || '').trim();
                const cellNumValue = Number(codeCell.value);
                const cellValueStr = String(codeCell.value || '').trim();
                
                // Se o texto é "0" ou o valor numérico é 0, aceitar como código "0"
                if (cellText === '0' || 
                    cellValueStr === '0' || 
                    (cellNumValue === 0 && !isNaN(cellNumValue) && codeCell.value !== null && codeCell.value !== undefined)) {
                  code = '0';
                } else if (cellText === '' || cellValueStr === '') {
                  // Se o texto está vazio, tratar como código "0"
                  code = '0';
                }
              }
            }
            
            // Log para debug (remover depois) - mais detalhado
            logger.info(`Linha ${rowNumber} - Extraindo código:`, {
              codeValue,
              codeValueType: typeof codeValue,
              codeValueIsZero: codeValue === 0,
              rawValue,
              rawValueType: typeof rawValue,
              rawValueIsZero: rawValue === 0,
              finalCode: code,
              cellHasValue: codeCell.value !== null && codeCell.value !== undefined,
              cellValue: codeCell.value,
              cellValueType: typeof codeCell.value,
              cellText: (codeCell as any).text,
            });
          }
          
          let category = categoryCol ? String(row.getCell(categoryCol).value || '').trim() : '';
          let company = companyCol ? String(row.getCell(companyCol).value || '').trim() : '';
          
          // Processar valor (número)
          let value = 0;
          if (valueCol) {
            const valueCell = row.getCell(valueCol);
            const valueRaw = this.getCellValue(valueCell);
            if (valueRaw !== null && valueRaw !== undefined && valueRaw !== '') {
              if (typeof valueRaw === 'number') {
                value = valueRaw;
              } else if (typeof valueRaw === 'string') {
                // Usar função auxiliar para normalizar valor monetário
                value = this.normalizeMonetaryValue(valueRaw);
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
          // Aceitar "0" como código válido, rejeitar apenas string vazia
          
          // Log para debug (remover depois)
          logger.debug(`Linha ${rowNumber} - Validação código:`, {
            code,
            codeType: typeof code,
            codeLength: code?.length,
            isEmpty: !code,
            isZero: code === '0',
          });
          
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
          
          // Se temos valores de orçamento do CostCenterService, usar o totalAnual
          // Tentar buscar por chave exata primeiro
          const budgetKey = `${item}|${code}`;
          let budgetData = budgetItemsMap.get(budgetKey);
          
          // Se não encontrou, tentar buscar por código apenas (caso o item tenha pequenas diferenças)
          if (!budgetData && budgetItemsMap.size > 0) {
            // Buscar o primeiro item com o mesmo código
            for (const [key, data] of budgetItemsMap.entries()) {
              if (key.endsWith(`|${code}`)) {
                budgetData = data;
                break;
              }
            }
          }
          
          if (budgetData && budgetData.totalAnual > 0) {
            // Usar totalAnual calculado das colunas de meses
            itemData.value = budgetData.totalAnual;
          } else if (value > 0) {
            // Usar valor da coluna de valor genérica se disponível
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
   * Implementa soft-delete: marca itens antigos como inativos e reativa/cria os da planilha
   * Propaga mudanças de categoria para solicitações vinculadas (onde itemId referencia o item)
   */
  static async saveItemsFromSpreadsheet(
    items: ExpenseItemData[],
    costCenterId: string,
    departmentId?: string
  ): Promise<{ created: number; updated: number; errors: number; categoryUpdates: number }> {
    let created = 0;
    let updated = 0;
    let errors = 0;
    let categoryUpdates = 0;

    try {
      // Verificar se centro de custo existe
      const costCenter = await prisma.costCenter.findUnique({
        where: { id: costCenterId },
        include: { department: true }
      });

      if (!costCenter) {
        throw new Error('Centro de custo não encontrado');
      }

      // PASSO 1: Marcar todos os itens existentes como inativos (soft delete)
      // Isso preserva o histórico - solicitações antigas continuam vinculadas
      await prisma.expenseItem.updateMany({
        where: { costCenterId },
        data: { isActive: false },
      });

      // PASSO 2: Buscar itens existentes para verificar se já existem (para reativar ou criar)
      const existingItems = await prisma.expenseItem.findMany({
        where: { costCenterId },
        select: {
          id: true,
          item: true,
          code: true,
          category: true,
          company: true,
          isActive: true,
        },
      });

      // Criar mapa para busca rápida (chave = code+item+company para identificar duplicatas)
      const existingItemsMap = new Map(
        existingItems.map((item) => [`${item.code}|${item.item}|${item.company}`, item])
      );

      // Lista de itens com categoria alterada (para propagar para solicitações)
      const categoryChanges: Array<{ itemId: string; oldCategory: string; newCategory: string }> = [];

      // PASSO 3: Para cada item da planilha, reativar se existir ou criar se não existir
      for (const itemData of items) {
        try {
          const itemKey = `${itemData.code}|${itemData.item}|${itemData.company}`;
          const existing = existingItemsMap.get(itemKey);

          if (existing) {
            // Verificar se a categoria mudou
            const categoryChanged = existing.category !== itemData.category;
            
            // Item já existe: reativar e atualizar categoria se mudou
            await prisma.expenseItem.update({
              where: { id: existing.id },
              data: {
                isActive: true,
                category: itemData.category,
                departmentId: departmentId || costCenter.departmentId,
              },
            });
            updated++;

            // Registrar mudança de categoria para propagar
            if (categoryChanged) {
              categoryChanges.push({
                itemId: existing.id,
                oldCategory: existing.category,
                newCategory: itemData.category,
              });
            }
          } else {
            // Item novo: criar
            await prisma.expenseItem.create({
              data: {
                item: itemData.item,
                code: itemData.code,
                category: itemData.category,
                company: itemData.company,
                costCenterId,
                departmentId: departmentId || costCenter.departmentId,
                isActive: true,
              },
            });
            created++;
          }
        } catch (error: any) {
          errors++;
          logger.error(`Erro ao processar item ${itemData.code}:`, error);
        }
      }

      // PASSO 4: Propagar mudanças de categoria para solicitações vinculadas
      // Atualiza somente onde itemId referencia o ExpenseItem (não tenta "adivinhar" por código)
      if (categoryChanges.length > 0) {
        for (const change of categoryChanges) {
          try {
            // Atualizar PaymentRequest.itemCategory onde itemId == change.itemId
            const requestUpdateResult = await prisma.paymentRequest.updateMany({
              where: { itemId: change.itemId },
              data: { itemCategory: change.newCategory },
            });

            // Atualizar PaymentRequestItem.itemCategory onde itemId == change.itemId
            const itemUpdateResult = await prisma.paymentRequestItem.updateMany({
              where: { itemId: change.itemId },
              data: { itemCategory: change.newCategory },
            });

            const totalUpdated = requestUpdateResult.count + itemUpdateResult.count;
            if (totalUpdated > 0) {
              categoryUpdates += totalUpdated;
              logger.info('📋 Categoria propagada para solicitações', {
                itemId: change.itemId,
                oldCategory: change.oldCategory,
                newCategory: change.newCategory,
                paymentRequestsUpdated: requestUpdateResult.count,
                paymentRequestItemsUpdated: itemUpdateResult.count,
              });
            }
          } catch (error: any) {
            logger.error(`Erro ao propagar categoria do item ${change.itemId}:`, error);
          }
        }
      }

      logger.info('✅ Itens salvos com soft-delete', {
        costCenterId,
        created,
        updated,
        errors,
        categoryChanges: categoryChanges.length,
        categoryUpdates,
      });

      return { created, updated, errors, categoryUpdates };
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
    activeOnly?: boolean;
  }) {
    try {
      const where: any = {};

      if (filters.costCenterId) {
        where.costCenterId = filters.costCenterId;
      }

      if (filters.departmentId) {
        where.departmentId = filters.departmentId;
      }

      // Filtrar apenas itens ativos se solicitado (padrão = retornar todos)
      if (filters.activeOnly === true) {
        where.isActive = true;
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
          const value = this.getCellValue(cell);
          if (value && typeof value === 'number') {
            sum += value;
          } else if (value && typeof value === 'string') {
            // Usar função auxiliar para normalizar valor monetário
            const numValue = this.normalizeMonetaryValue(value);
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
      const baseCode = departmentName
        .substring(0, 10)
        .toUpperCase()
        .replace(/\s+/g, '-')
        .replace(/[^A-Z0-9-]/g, '');

      // Função para gerar código único
      const generateUniqueCode = async (base: string, year: number): Promise<string> => {
        let code = base;
        let suffix = 1;
        
        // Tentar código base primeiro
        const existing = await prisma.costCenter.findUnique({
          where: { code },
        });
        
        if (!existing) {
          return code;
        }
        
        // Se código existe, adicionar sufixo numérico até encontrar um único
        while (suffix < 1000) {
          code = `${base}-${year}`;
          const exists = await prisma.costCenter.findUnique({
            where: { code },
          });
          
          if (!exists) {
            return code;
          }
          
          code = `${base}-${year}-${suffix}`;
          const existsWithSuffix = await prisma.costCenter.findUnique({
            where: { code },
          });
          
          if (!existsWithSuffix) {
            return code;
          }
          
          suffix++;
        }
        
        // Se não conseguir gerar código único, usar timestamp como fallback
        return `${base}-${Date.now()}`;
      };

      // Buscar centro existente
      let costCenter = await prisma.costCenter.findFirst({
        where: {
          departmentId: department.id,
          budgetYear,
        },
      });

      let wasCreated = false;

      if (!costCenter) {
        // Gerar código único antes de criar
        const costCenterCode = await generateUniqueCode(baseCode, budgetYear);
        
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

