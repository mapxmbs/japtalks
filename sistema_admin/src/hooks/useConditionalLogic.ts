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
  const evaluateRule = (rule: any, values: Record<string, any>): boolean => {
    if (!rule || !rule.field) return true;

    const { field: fieldId, operator, value: conditionValue } = rule;
    const fieldValue = values[fieldId];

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
  const evaluateConditional = (conditional: FormField['conditional'], values: Record<string, any>): boolean => {
    if (!conditional) return true;

    // Nova estrutura (múltiplas regras)
    if (conditional.rules && conditional.rules.length > 0) {
      const logic = conditional.logic || 'AND';
      
      if (logic === 'AND') {
        // Todas as regras devem ser verdadeiras
        return conditional.rules.every(rule => evaluateRule(rule, values));
      } else {
        // Pelo menos uma regra deve ser verdadeira
        return conditional.rules.some(rule => evaluateRule(rule, values));
      }
    }

    // Estrutura antiga (single rule) - retrocompatibilidade
    if (conditional.field) {
      return evaluateRule(conditional, values);
    }

    return true;
  };

  // Função para determinar quais campos devem ser visíveis
  const visibleFields = useMemo(() => {
    return fields.filter(field => {
      if (!field.conditional) return true;
      return evaluateConditional(field.conditional, fieldValues);
    });
  }, [fields, fieldValues]);

  // Função para atualizar o valor de um campo
  const updateFieldValue = (fieldId: string, value: any) => {
    setFieldValues(prev => ({
      ...prev,
      [fieldId]: value
    }));
  };

  // Log de debug (pode ser removido em produção)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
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
