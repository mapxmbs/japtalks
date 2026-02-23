/**
 * Engine de avaliação de regras condicionais para formulários
 * Suporta show/hide, set_value, clear_value baseado em condições
 */

import { FormField } from '../types/form';

export interface ConditionalRule {
  id: string;
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty' | 'starts_with' | 'ends_with';
  value: string;
}

export interface ConditionalAction {
  type: 'show' | 'hide' | 'set_value' | 'clear_value';
  targetField: string;
  value?: string;
}

/**
 * Avalia uma única regra contra um valor
 */
export function evaluateRule(rule: ConditionalRule, fieldValue: any): boolean {
  const value = fieldValue !== null && fieldValue !== undefined ? String(fieldValue) : '';
  const compareValue = rule.value || '';

  switch (rule.operator) {
    case 'equals':
      return value === compareValue;
    
    case 'not_equals':
      return value !== compareValue;
    
    case 'contains':
      return value.toLowerCase().includes(compareValue.toLowerCase());
    
    case 'not_contains':
      return !value.toLowerCase().includes(compareValue.toLowerCase());
    
    case 'greater_than':
      return Number(value) > Number(compareValue);
    
    case 'less_than':
      return Number(value) < Number(compareValue);
    
    case 'is_empty':
      return !value || value.trim() === '';
    
    case 'is_not_empty':
      return !!value && value.trim() !== '';
    
    case 'starts_with':
      return value.toLowerCase().startsWith(compareValue.toLowerCase());
    
    case 'ends_with':
      return value.toLowerCase().endsWith(compareValue.toLowerCase());
    
    default:
      return false;
  }
}

/**
 * Avalia múltiplas regras com lógica AND/OR
 */
export function evaluateRules(
  rules: ConditionalRule[],
  logic: 'AND' | 'OR',
  formData: Record<string, any>
): boolean {
  if (rules.length === 0) return false;

  const results = rules.map(rule => {
    const fieldValue = formData[rule.field];
    return evaluateRule(rule, fieldValue);
  });

  if (logic === 'AND') {
    return results.every(r => r === true);
  } else {
    return results.some(r => r === true);
  }
}

/**
 * Verifica se um campo deve estar visível baseado em suas condições
 */
export function isFieldVisible(
  field: FormField,
  formData: Record<string, any>
): boolean {
  // Se não tem conditional, está sempre visível
  if (!field.conditional) return true;

  // Verificar estrutura nova (rules + logic)
  if (field.conditional.rules && field.conditional.rules.length > 0) {
    const logic = field.conditional.logic || 'AND';
    return evaluateRules(field.conditional.rules, logic, formData);
  }

  // Verificar estrutura antiga (single rule) - retrocompatibilidade
  if (field.conditional.field && field.conditional.operator) {
    const rule: ConditionalRule = {
      id: 'legacy',
      field: field.conditional.field,
      operator: field.conditional.operator,
      value: field.conditional.value || ''
    };
    const fieldValue = formData[rule.field];
    return evaluateRule(rule, fieldValue);
  }

  // Se tem conditional mas não tem regras, considerar visível
  return true;
}

/**
 * Aplica ações condicionais (set_value, clear_value) baseado nas condições
 */
export function applyConditionalActions(
  fields: FormField[],
  formData: Record<string, any>
): Record<string, any> {
  const newData = { ...formData };

  fields.forEach(field => {
    if (!field.conditional || !field.conditional.rules || !field.conditional.actions) {
      return;
    }

    // Avaliar se as condições são atendidas
    const logic = field.conditional.logic || 'AND';
    const conditionsMet = evaluateRules(field.conditional.rules, logic, formData);

    // Se condições atendidas, aplicar ações
    if (conditionsMet && field.conditional.actions) {
      field.conditional.actions.forEach(action => {
        if (action.type === 'set_value' && action.value !== undefined) {
          newData[action.targetField] = action.value;
        } else if (action.type === 'clear_value') {
          newData[action.targetField] = '';
        }
      });
    }
  });

  return newData;
}

/**
 * Obtém todos os campos visíveis baseado nas condições
 */
export function getVisibleFields(
  fields: FormField[],
  formData: Record<string, any>
): FormField[] {
  return fields.filter(field => isFieldVisible(field, formData));
}
