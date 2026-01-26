import { useState, useEffect, useMemo, useCallback } from 'react';
import { FormField } from '../types/form';

interface ConditionalLogicHook {
  visibleFields: FormField[];
  updateFieldValue: (fieldId: string, value: any) => void;
  fieldValues: Record<string, any>;
  applyConditionalActions: (fieldId: string, value: any) => void;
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
  const evaluateConditional = (conditional: any, values: Record<string, any>, fields: FormField[]): boolean => {
    if (!conditional) return true;

    // Estrutura do submission-app (conditionalLogic) - formato simples
    if (conditional.fieldId && conditional.operator) {
      return evaluateRule(
        {
          field: conditional.fieldId,
          operator: conditional.operator,
          value: conditional.value
        },
        values,
        fields
      );
    }

    // Estrutura do dashboard-app (conditional) - formato completo do backend
    if (conditional.rules && conditional.rules.length > 0) {
      const logic = conditional.logic || 'AND';
      
      if (logic === 'AND') {
        return conditional.rules.every((rule: any) => evaluateRule(rule, values, fields));
      } else {
        return conditional.rules.some((rule: any) => evaluateRule(rule, values, fields));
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
      // Suportar tanto conditionalLogic (submission-app) quanto conditional (backend)
      const conditional = (field as any).conditionalLogic || (field as any).conditional;
      if (!conditional) return true;
      
      const conditionMet = evaluateConditional(conditional, fieldValues, fields);
      
      // Se há ações definidas, verificar o tipo de ação
      if (conditional.actions && conditional.actions.length > 0) {
        // Verificar se há ação 'hide' - se sim, ocultar quando condição for atendida
        const hasHideAction = conditional.actions.some((action: any) => action.type === 'hide');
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
  // Usar useCallback para evitar recriação da função
  const updateFieldValue = useCallback((fieldId: string, value: any) => {
    setFieldValues(prev => {
      // Só atualizar se o valor realmente mudou
      if (prev[fieldId] === value) {
        return prev;
      }
      return {
        ...prev,
        [fieldId]: value
      };
    });
  }, []);

  // Função para aplicar ações condicionais (set_value, clear_value)
  // Usar useCallback para evitar recriação da função
  const applyConditionalActions = useCallback((fieldId: string, value: any) => {
    // Atualizar valor do campo e verificar ações condicionais em uma única atualização
    setFieldValues(prev => {
      // Só atualizar se o valor realmente mudou
      if (prev[fieldId] === value) {
        return prev;
      }

      const updatedValues = {
        ...prev,
        [fieldId]: value
      };

      // Verificar se há ações condicionais que devem ser aplicadas
      fields.forEach(field => {
        const conditional = (field as any).conditionalLogic || (field as any).conditional;
        if (conditional) {
          // Verificar se a regra referencia o campo que foi alterado
          const referencesField = 
            (conditional.fieldId === fieldId) ||
            (conditional.field === fieldId) ||
            (conditional.rules && conditional.rules.some((rule: any) => rule.field === fieldId));
          
          if (referencesField) {
            const conditionMet = evaluateConditional(conditional, updatedValues, fields);

            // Se a condição for atendida e houver ações, aplicá-las
            // Por enquanto, apenas atualizamos os valores visíveis
            // Ações mais complexas (set_value, clear_value) serão implementadas depois
          }
        }
      });

      return updatedValues;
    });
  }, [fields]);

  // Log de debug (pode ser removido em produção)
  useEffect(() => {
    if (import.meta.env.DEV) {
      const fieldsWithConditional = fields.filter(f => f.conditionalLogic);
      if (fieldsWithConditional.length > 0) {
        console.log('[ConditionalLogic] Campos visíveis:', visibleFields.map(f => f.label));
        console.log('[ConditionalLogic] Valores atuais:', fieldValues);
      }
    }
  }, [visibleFields, fieldValues, fields]);

  return {
    visibleFields,
    updateFieldValue,
    fieldValues,
    applyConditionalActions
  };
};
