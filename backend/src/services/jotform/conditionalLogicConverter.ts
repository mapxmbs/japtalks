import { logger } from '../../utils/logger';

/**
 * Conversor de lógica condicional do JotForm para JAPFORM
 */
export class ConditionalLogicConverter {
  /**
   * Mapear operadores do JotForm para operadores do JAPFORM
   */
  private static mapOperator(jotformOp: string): string {
    const operatorMap: Record<string, string> = {
      'is': 'equals',
      'is_not': 'not_equals',
      'equals': 'equals',
      'notEquals': 'not_equals',
      'not_equals': 'not_equals',
      'contains': 'contains',
      'not_contains': 'not_contains',
      'greater_than': 'greater_than',
      'less_than': 'less_than',
      'is_empty': 'is_empty',
      'is_not_empty': 'is_not_empty',
      'starts_with': 'starts_with',
      'ends_with': 'ends_with'
    };

    return operatorMap[jotformOp] || 'equals';
  }

  /**
   * Mapear ações do JotForm para ações do JAPFORM
   */
  private static mapAction(jotformAction: string): 'show' | 'hide' | 'set_value' | 'clear_value' {
    const actionMap: Record<string, 'show' | 'hide' | 'set_value' | 'clear_value'> = {
      'show': 'show',
      'hide': 'hide',
      'set_value': 'set_value',
      'clear_value': 'clear_value'
    };

    return actionMap[jotformAction] || 'show';
  }

  /**
   * Converter lógica condicional do JotForm para JAPFORM
   */
  static convertJotFormConditional(
    jotformConditional: any,
    fieldId: string,
    fieldNameMap: Map<string, string> // Mapeamento: JotForm QID → Nome Único JAPFORM
  ): any {
    if (!jotformConditional) {
      return undefined;
    }

    try {
      // JotForm pode ter diferentes formatos de lógica condicional
      // Formato 1: { name: "q1", action: "show", operator: "is", value: "option1", dependents: ["q2"] }
      // Formato 2: { conditions: [...], actions: [...] }
      // Formato 3: { if: [{ field: "q1", operator: "is", value: "x" }], then: [{ action: "show", target: "q2" }] }
      // Formato 4: Array de condições [{ name: "q1", ... }, { name: "q2", ... }]

      let rules: Array<{ id: string; field: string; operator: string; value: string }> = [];
      let actions: Array<{ type: string; targetField: string; value?: string }> = [];
      let logic: 'AND' | 'OR' = 'AND';

      // Formato 1: Lógica simples (campo → ação)
      if (jotformConditional.name || jotformConditional.field) {
        const fieldQid = jotformConditional.name || jotformConditional.field;
        const referenceFieldName = fieldNameMap.get(fieldQid);

        if (!referenceFieldName) {
          logger.warn('Campo de referência não encontrado na lógica condicional', {
            fieldId,
            referenceField: fieldQid
          });
          return undefined;
        }

        rules.push({
          id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          field: referenceFieldName, // ✅ Usar nome único em vez de ID
          operator: this.mapOperator(jotformConditional.operator || 'is'),
          value: String(jotformConditional.value || jotformConditional.values?.[0] || '')
        });

        // Processar dependentes (campos afetados pela ação)
        const dependents = jotformConditional.dependents || jotformConditional.targets || [];
        if (Array.isArray(dependents) && dependents.length > 0) {
          actions = dependents
            .map((dependentQid: string) => {
              const targetFieldName = fieldNameMap.get(dependentQid);
              if (!targetFieldName) {
                logger.warn('Campo dependente não encontrado', { dependentQid });
                return null;
              }
              return {
                type: this.mapAction(jotformConditional.action || 'show'),
                targetField: targetFieldName // ✅ Usar nome único em vez de ID
              };
            })
            .filter(Boolean) as Array<{ type: string; targetField: string }>;
        }
      }
      // Formato 2: Lógica complexa (múltiplas condições)
      else if (jotformConditional.conditions && Array.isArray(jotformConditional.conditions)) {
        rules = jotformConditional.conditions
          .map((condition: any, index: number) => {
            const fieldQid = condition.name || condition.field;
            const referenceFieldName = fieldNameMap.get(fieldQid);
            if (!referenceFieldName) {
              logger.warn('Campo de referência não encontrado', { condition, fieldQid });
              return null;
            }
            return {
              id: `rule_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
              field: referenceFieldName,
              operator: this.mapOperator(condition.operator || 'is'),
              value: String(condition.value || condition.values?.[0] || '')
            };
          })
          .filter(Boolean) as Array<{ id: string; field: string; operator: string; value: string }>;

        logic = (jotformConditional.logic || 'AND').toUpperCase() as 'AND' | 'OR';

        if (jotformConditional.actions && Array.isArray(jotformConditional.actions)) {
          actions = jotformConditional.actions
            .map((action: any) => {
              const targetQid = action.target || action.targetField;
              const targetFieldName = fieldNameMap.get(targetQid);
              if (!targetFieldName) {
                logger.warn('Campo alvo não encontrado', { action, targetQid });
                return null;
              }
              return {
                type: this.mapAction(action.type || action.action || 'show'),
                targetField: targetFieldName,
                value: action.value ? String(action.value) : undefined
              };
            })
            .filter(Boolean) as Array<{ type: string; targetField: string; value?: string }>;
        }
      }
      // Formato 3: Formato if/then
      else if (jotformConditional.if && Array.isArray(jotformConditional.if)) {
        rules = jotformConditional.if
          .map((condition: any, index: number) => {
            const fieldQid = condition.field || condition.name;
            const referenceFieldName = fieldNameMap.get(fieldQid);
            if (!referenceFieldName) {
              logger.warn('Campo de referência não encontrado no formato if/then', { condition, fieldQid });
              return null;
            }
            return {
              id: `rule_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
              field: referenceFieldName,
              operator: this.mapOperator(condition.operator || 'is'),
              value: String(condition.value || condition.values?.[0] || '')
            };
          })
          .filter(Boolean) as Array<{ id: string; field: string; operator: string; value: string }>;

        logic = (jotformConditional.logic || 'AND').toUpperCase() as 'AND' | 'OR';

        if (jotformConditional.then && Array.isArray(jotformConditional.then)) {
          actions = jotformConditional.then
            .map((action: any) => {
              const targetQid = action.target || action.targetField;
              const targetFieldName = fieldNameMap.get(targetQid);
              if (!targetFieldName) {
                logger.warn('Campo alvo não encontrado no formato if/then', { action, targetQid });
                return null;
              }
              return {
                type: this.mapAction(action.action || action.type || 'show'),
                targetField: targetFieldName,
                value: action.value ? String(action.value) : undefined
              };
            })
            .filter(Boolean) as Array<{ type: string; targetField: string; value?: string }>;
        }
      }
      // Formato 4: Array de condições (múltiplas regras independentes)
      else if (Array.isArray(jotformConditional)) {
        // Processar cada condição no array
        jotformConditional.forEach((cond: any, index: number) => {
          const fieldQid = cond.name || cond.field;
          const referenceFieldName = fieldNameMap.get(fieldQid);
          if (referenceFieldName) {
            rules.push({
              id: `rule_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
              field: referenceFieldName,
              operator: this.mapOperator(cond.operator || 'is'),
              value: String(cond.value || cond.values?.[0] || '')
            });
          }
        });
      }

      if (rules.length === 0) {
        return undefined;
      }

      return {
        rules,
        logic: logic,
        actions: actions.length > 0 ? actions : undefined
      };
    } catch (error: any) {
      logger.error('Erro ao converter lógica condicional do JotForm', {
        fieldId,
        error: error.message,
        stack: error.stack,
        conditional: JSON.stringify(jotformConditional)
      });
      return undefined;
    }
  }

  /**
   * Converter array de condições do formato properties.conditions para o formato esperado
   * Formato JotForm: [{ type: "field", link: "Any", terms: "[{...}]", action: "[{...}]" }]
   * Formato JAPFORM: { "qid": { rules: [...], logic: "AND"|"OR", actions: [...] } }
   */
  static convertConditionsArray(
    conditionsArray: any[],
    fieldNameMap: Map<string, string>
  ): Record<string, any> {
    const result: Record<string, any> = {};

    if (!Array.isArray(conditionsArray) || conditionsArray.length === 0) {
      return result;
    }

    logger.info('Convertendo array de condições do JotForm', {
      conditionsCount: conditionsArray.length
    });

    let processedCount = 0;
    let skippedCount = 0;
    const skipReasons: Record<string, number> = {};

    conditionsArray.forEach((condition, index) => {
      try {
        // Ignorar condições desabilitadas
        if (condition.disabled === '1' || condition.disabled === 1) {
          skippedCount++;
          skipReasons['disabled'] = (skipReasons['disabled'] || 0) + 1;
          logger.debug('Condição desabilitada ignorada', { index, conditionId: condition.id });
          return;
        }

        // Processar apenas condições do tipo "field" (mostrar/ocultar campos)
        // Ignorar tipo "email" por enquanto (são notificações condicionais)
        if (condition.type !== 'field') {
          skippedCount++;
          skipReasons[`type_${condition.type}`] = (skipReasons[`type_${condition.type}`] || 0) + 1;
          logger.debug('Condição do tipo não-field ignorada', { 
            index, 
            type: condition.type,
            conditionId: condition.id,
            disabled: condition.disabled
          });
          return;
        }
        
        // Log para debug de condições que estão sendo processadas
        logger.debug('Processando condição do tipo field', {
          index,
          conditionId: condition.id,
          disabled: condition.disabled,
          isError: condition.isError,
          link: condition.link,
          hasTerms: !!condition.terms,
          hasAction: !!condition.action
        });

        // Parsear terms e action (são strings JSON)
        let terms: any[] = [];
        let actions: any[] = [];

        try {
          if (typeof condition.terms === 'string') {
            terms = JSON.parse(condition.terms);
          } else if (Array.isArray(condition.terms)) {
            terms = condition.terms;
          }

          if (typeof condition.action === 'string') {
            actions = JSON.parse(condition.action);
          } else if (Array.isArray(condition.action)) {
            actions = condition.action;
          }
        } catch (parseError: any) {
          logger.warn('Erro ao parsear terms ou action', {
            index,
            conditionId: condition.id,
            error: parseError.message,
            termsRaw: condition.terms,
            actionRaw: condition.action
          });
          return;
        }

        if (terms.length === 0) {
          skippedCount++;
          skipReasons['no_terms'] = (skipReasons['no_terms'] || 0) + 1;
          logger.warn('Condição sem terms válidos', {
            index,
            conditionId: condition.id,
            termsRaw: condition.terms,
            termsParsed: terms
          });
          return;
        }
        
        if (actions.length === 0) {
          skippedCount++;
          skipReasons['no_actions'] = (skipReasons['no_actions'] || 0) + 1;
          logger.warn('Condição sem actions válidos', {
            index,
            conditionId: condition.id,
            actionRaw: condition.action,
            actionsParsed: actions
          });
          return;
        }

        // Converter terms para regras
        const rules: Array<{ id: string; field: string; operator: string; value: string }> = [];
        
        terms.forEach((term: any, termIndex: number) => {
          const sourceFieldQid = String(term.field);
          const sourceFieldName = fieldNameMap.get(sourceFieldQid);
          
          if (!sourceFieldName) {
            logger.warn('Campo de referência não encontrado no mapeamento', {
              sourceFieldQid,
              conditionIndex: index,
              termIndex,
              conditionId: condition.id
            });
            return;
          }

          rules.push({
            id: `rule_${Date.now()}_${index}_${termIndex}_${Math.random().toString(36).substr(2, 9)}`,
            field: sourceFieldName, // Usar nome único
            operator: this.mapOperator(term.operator || 'equals'),
            value: String(term.value || '')
          });
        });

        if (rules.length === 0) {
          skippedCount++;
          skipReasons['no_rules'] = (skipReasons['no_rules'] || 0) + 1;
          logger.warn('Nenhuma regra válida encontrada na condição', {
            conditionIndex: index,
            conditionId: condition.id,
            condition
          });
          return;
        }

        // Determinar lógica (AND/OR)
        const logic: 'AND' | 'OR' = (condition.link === 'Any' || condition.link === 'OR') ? 'OR' : 'AND';

        // Contador para verificar se pelo menos uma ação foi processada
        let actionsProcessed = 0;

        // Processar ações - cada ação pode afetar um ou múltiplos campos
        actions.forEach((action: any) => {
          // Ação de visibilidade (Show/Hide/ShowMultiple/HideMultiple)
          const isShow = action.visibility === 'Show' || action.visibility === 'ShowMultiple';
          const isHide = action.visibility === 'Hide' || action.visibility === 'HideMultiple';
          
          if (isShow || isHide) {
            const actionType = isShow ? 'show' : 'hide';
            
            // Pode afetar um campo único ou múltiplos campos
            const targetFields: string[] = [];
            
            if (action.field) {
              targetFields.push(String(action.field));
            } else if (action.fields && Array.isArray(action.fields)) {
              targetFields.push(...action.fields.map((f: any) => String(f)));
            }

            if (targetFields.length === 0) {
              logger.warn('Ação sem campos alvo', {
                conditionIndex: index,
                conditionId: condition.id,
                action
              });
              return;
            }

            targetFields.forEach((targetFieldQid: string) => {
              const targetFieldName = fieldNameMap.get(targetFieldQid);
              
              if (!targetFieldName) {
                logger.warn('Campo alvo não encontrado no mapeamento', {
                  targetFieldQid,
                  conditionIndex: index,
                  conditionId: condition.id,
                  availableQids: Array.from(fieldNameMap.keys()).slice(0, 10)
                });
                return;
              }

              // Se já existe condição para este campo, mesclar regras e ações
              if (result[targetFieldQid]) {
                // Mesclar regras (evitar duplicatas)
                const existingRules = result[targetFieldQid].rules || [];
                const newRules = rules.filter(
                  newRule => !existingRules.some((existing: any) => 
                    existing.field === newRule.field && 
                    existing.operator === newRule.operator && 
                    existing.value === newRule.value
                  )
                );
                result[targetFieldQid].rules = [...existingRules, ...newRules];
                
                // Adicionar ação se não existir
                const existingActions = result[targetFieldQid].actions || [];
                const actionExists = existingActions.some((a: any) => 
                  a.type === actionType && a.targetField === targetFieldName
                );
                if (!actionExists) {
                  existingActions.push({
                    type: actionType,
                    targetField: targetFieldName
                  });
                }
                result[targetFieldQid].actions = existingActions;
                
                // Se as lógicas forem diferentes, usar OR (mais permissivo)
                if (result[targetFieldQid].logic !== logic) {
                  result[targetFieldQid].logic = 'OR';
                }
              } else {
                result[targetFieldQid] = {
                  rules: [...rules],
                  logic,
                  actions: [{
                    type: actionType,
                    targetField: targetFieldName
                  }]
                };
              }

              logger.debug('Condição convertida do array', {
                conditionIndex: index,
                conditionId: condition.id,
                targetFieldQid,
                targetFieldName,
                rulesCount: rules.length,
                logic,
                actionType,
                visibility: action.visibility
              });
              
              actionsProcessed++;
            });
          } else {
            logger.debug('Ação de visibilidade não reconhecida', {
              conditionIndex: index,
              conditionId: condition.id,
              visibility: action.visibility,
              action
            });
          }
        });
        
        // Marcar como processada se pelo menos uma ação foi processada
        if (actionsProcessed > 0) {
          processedCount++;
        } else {
          skippedCount++;
          skipReasons['no_actions_processed'] = (skipReasons['no_actions_processed'] || 0) + 1;
        }
      } catch (error: any) {
        logger.error('Erro ao converter condição do array', {
          conditionIndex: index,
          error: error.message,
          condition
        });
      }
    });

    logger.info('Conversão de array de condições concluída', {
      totalConditions: conditionsArray.length,
      processedCount,
      skippedCount,
      skipReasons,
      convertedCount: Object.keys(result).length,
      convertedQids: Object.keys(result)
    });

    return result;
  }

  /**
   * Aplicar lógica condicional a todos os campos
   * 
   * IMPORTANTE: No JotForm, a lógica condicional é armazenada no campo AFETADO (que será mostrado/escondido),
   * não no campo que causa a condição. A chave do objeto é o QID do campo afetado.
   */
  static applyConditionalLogicToFields(
    fields: any[],
    jotformConditionalLogic: Record<string, any>,
    fieldNameMap: Map<string, string>
  ): void {
    logger.info('Aplicando lógica condicional aos campos', {
      fieldsCount: fields.length,
      conditionsCount: Object.keys(jotformConditionalLogic).length,
      conditionKeys: Object.keys(jotformConditionalLogic),
      fieldNameMapSize: fieldNameMap.size,
      fieldNameMapSample: Array.from(fieldNameMap.entries()).slice(0, 5)
    });

    // Criar mapeamento reverso: nome único → campo
    const fieldByName = new Map<string, any>();
    fields.forEach(field => {
      if (field.name) {
        fieldByName.set(field.name, field);
      }
    });

    // Criar mapeamento QID → campo JAPFORM
    const fieldByQid = new Map<string, any>();
    fieldNameMap.forEach((name, qid) => {
      const field = fieldByName.get(name);
      if (field) {
        fieldByQid.set(qid, field);
      }
    });

    logger.debug('Mapeamentos criados', {
      fieldByNameSize: fieldByName.size,
      fieldByQidSize: fieldByQid.size
    });

    // Aplicar lógica condicional a cada campo
    // No JotForm, a chave do objeto de condições é o QID do campo AFETADO
    Object.entries(jotformConditionalLogic).forEach(([qid, jotformConditional]) => {
      const targetField = fieldByQid.get(qid);
      
      if (!targetField) {
        logger.warn('Campo não encontrado para aplicar lógica condicional', {
          qid,
          availableQids: Array.from(fieldByQid.keys()),
          conditionalData: jotformConditional
        });
        return;
      }

      logger.debug('Processando lógica condicional para campo', {
        qid,
        fieldId: targetField.id,
        fieldName: targetField.name,
        conditionalData: jotformConditional
      });

      // Verificar se já está no formato JAPFORM (vindo de convertConditionsArray)
      // Formato JAPFORM: { rules: [...], logic: "AND"|"OR", actions: [...] }
      let conditional: any;
      
      if (jotformConditional.rules && Array.isArray(jotformConditional.rules) && 
          (jotformConditional.logic === 'AND' || jotformConditional.logic === 'OR')) {
        // Já está no formato JAPFORM, usar diretamente
        conditional = {
          rules: jotformConditional.rules,
          logic: jotformConditional.logic,
          actions: jotformConditional.actions || []
        };
        logger.debug('Lógica condicional já está no formato JAPFORM, usando diretamente', {
          qid,
          rulesCount: conditional.rules.length,
          actionsCount: conditional.actions.length,
          logic: conditional.logic
        });
      } else {
        // Formato JotForm, precisa converter
        conditional = this.convertJotFormConditional(
          jotformConditional,
          targetField.id,
          fieldNameMap
        );
      }

      if (conditional) {
        targetField.conditional = conditional;
        logger.info('Lógica condicional aplicada ao campo', {
          fieldId: targetField.id,
          fieldName: targetField.name,
          qid,
          rulesCount: conditional.rules?.length || 0,
          actionsCount: conditional.actions?.length || 0,
          logic: conditional.logic,
          conditional: JSON.stringify(conditional).substring(0, 200)
        });
      } else {
        logger.warn('Falha ao converter lógica condicional', {
          qid,
          fieldName: targetField.name,
          conditionalData: jotformConditional
        });
      }
    });

    const fieldsWithConditional = fields.filter(f => f.conditional);
    logger.info('Resumo da aplicação de lógica condicional', {
      totalFields: fields.length,
      fieldsWithConditional: fieldsWithConditional.length,
      fieldsWithConditionalNames: fieldsWithConditional.map(f => f.name)
    });
  }
}
