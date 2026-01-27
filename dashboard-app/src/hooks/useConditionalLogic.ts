import { useState, useEffect, useMemo } from 'react';
import { FormField } from '../types/form';

interface ConditionalLogicHook {
  visibleFields: FormField[];
  updateFieldValue: (fieldId: string, value: any) => void;
  fieldValues: Record<string, any>;
}

export const useConditionalLogic = (fields: FormField[]): ConditionalLogicHook => {
  const [fieldValues, setFieldValues] = useState<Record<string, any>>({});

  // Função para verificar se uma regra individual é verdadeira
  const evaluateRule = (rule: any, values: Record<string, any>, fields: FormField[]): boolean => {
    if (!rule || !rule.field) return true;

    // A regra usa field.name (nome único) do campo de referência
    const { field: fieldName, operator, value: conditionValue } = rule;
    
    // Buscar o valor do campo usando o nome único
    // Primeiro tentar buscar diretamente pelo nome
    let fieldValue = values[fieldName];
    
    // Se não encontrar, tentar buscar pelo ID do campo
    if (fieldValue === undefined) {
      const referencedField = fields.find(f => f.name === fieldName);
      if (referencedField) {
        fieldValue = values[referencedField.id];
      }
    }

    // Operadores que não precisam de valor
    if (operator === 'is_empty') {
      return fieldValue === undefined || fieldValue === null || fieldValue === '';
    }

    if (operator === 'is_not_empty') {
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== '';
    }

    // Se o campo está vazio e não é um operador de vazio
    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

    // Conversão para string para comparações de texto
    const fieldValueStr = String(fieldValue).toLowerCase();
    const conditionValueStr = String(conditionValue).toLowerCase();

    switch (operator) {
      case 'equals':
        return fieldValue === conditionValue || fieldValueStr === conditionValueStr;
      
      case 'not_equals':
        return fieldValue !== conditionValue && fieldValueStr !== conditionValueStr;
      
      case 'contains':
        return fieldValueStr.includes(conditionValueStr);
      
      case 'not_contains':
        return !fieldValueStr.includes(conditionValueStr);
      
      case 'starts_with':
        return fieldValueStr.startsWith(conditionValueStr);
      
      case 'ends_with':
        return fieldValueStr.endsWith(conditionValueStr);
      
      case 'greater_than':
        // Tentar comparação numérica
        const numField = parseFloat(fieldValue);
        const numCondition = parseFloat(conditionValue);
        if (!isNaN(numField) && !isNaN(numCondition)) {
          return numField > numCondition;
        }
        // Fallback para comparação de string
        return fieldValueStr > conditionValueStr;
      
      case 'less_than':
        // Tentar comparação numérica
        const numFieldLess = parseFloat(fieldValue);
        const numConditionLess = parseFloat(conditionValue);
        if (!isNaN(numFieldLess) && !isNaN(numConditionLess)) {
          return numFieldLess < numConditionLess;
        }
        // Fallback para comparação de string
        return fieldValueStr < conditionValueStr;
      
      default:
        return true;
    }
  };

  // Função para verificar se todas as condições de um campo são verdadeiras
  const evaluateConditional = (conditional: FormField['conditional'], values: Record<string, any>, fields: FormField[]): boolean => {
    if (!conditional) return true;

    // Nova estrutura (múltiplas regras)
    if (conditional.rules && conditional.rules.length > 0) {
      const logic = conditional.logic || 'AND';
      
      if (logic === 'AND') {
        // Todas as regras devem ser verdadeiras
        return conditional.rules.every(rule => evaluateRule(rule, values, fields));
      } else {
        // Pelo menos uma regra deve ser verdadeira
        return conditional.rules.some(rule => evaluateRule(rule, values, fields));
      }
    }

    // Estrutura antiga (single rule) - retrocompatibilidade
    if (conditional.field) {
      return evaluateRule(conditional, values, fields);
    }

    return true;
  };

  // Função para determinar quais campos devem ser visíveis
  const visibleFields = useMemo(() => {
    return fields.filter(field => {
      if (!field.conditional) return true;
      
      const conditionMet = evaluateConditional(field.conditional, fieldValues, fields);
      
      // Se há ações definidas, verificar o tipo de ação
      if (field.conditional.actions && field.conditional.actions.length > 0) {
        // Verificar se há ação 'hide' - se sim, ocultar quando condição for atendida
        const hasHideAction = field.conditional.actions.some((action: any) => action.type === 'hide');
        if (hasHideAction) {
          return !conditionMet; // Ocultar quando condição for atendida
        }
        // Se há ação 'show' ou nenhuma ação específica, mostrar quando condição for atendida
        return conditionMet;
      }
      
      // Comportamento padrão: mostrar quando condição for atendida
      return conditionMet;
    });
  }, [fields, fieldValues]);

  // Função para atualizar o valor de um campo
  const updateFieldValue = (fieldId: string, value: any) => {
    setFieldValues(prev => {
      const newValues = {
        ...prev,
        [fieldId]: value
      };
      
      // Aplicar ações condicionais após atualizar valor
      return applyConditionalActions(fields, newValues);
    });
  };

  // Aplica ações condicionais (set_value, clear_value) aos campos
  const applyConditionalActions = (fields: FormField[], values: Record<string, any>): Record<string, any> => {
    const newValues = { ...values };
    
    fields.forEach(field => {
      if (!field.conditional || !field.conditional.rules || !field.conditional.actions) {
        return;
      }
      
      // Avaliar se as condições são atendidas
      const conditionMet = evaluateConditional(field.conditional, values, fields);
      
      // Se condições atendidas, aplicar ações
      if (conditionMet && field.conditional.actions) {
        field.conditional.actions.forEach((action: any) => {
          // Buscar o ID do campo alvo (pode estar usando name em vez de id)
          let targetFieldId = action.targetField;
          
          // Se targetField é um name, buscar o ID
          const targetField = fields.find(f => f.name === action.targetField || f.id === action.targetField);
          if (targetField) {
            targetFieldId = targetField.id;
          }
          
          if (action.type === 'set_value' && action.value !== undefined) {
            newValues[targetFieldId] = action.value;
          } else if (action.type === 'clear_value') {
            newValues[targetFieldId] = '';
          }
        });
      }
    });
    
    return newValues;
  };

  // Log de debug (pode ser removido em produção)
  useEffect(() => {
    if (import.meta.env.DEV) {
      const fieldsWithConditional = fields.filter(f => f.conditional);
      if (fieldsWithConditional.length > 0) {
        console.log('[ConditionalLogic] Campos visíveis:', visibleFields.map(f => f.label));
        console.log('[ConditionalLogic] Valores atuais:', fieldValues);
      }
    }
  }, [visibleFields, fieldValues, fields]);

  return {
    visibleFields,
    updateFieldValue,
    fieldValues
  };
};
