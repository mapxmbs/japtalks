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

  const fieldLookupMaps = useMemo(() => {
    const byName = new Map<string, FormField>();
    const byNameLower = new Map<string, FormField>();
    const byId = new Map<string, FormField>();

    fields.forEach(f => {
      byId.set(f.id, f);
      if (f.name) {
        byName.set(f.name, f);
        byNameLower.set(f.name.toLowerCase(), f);
      }
    });

    return { byName, byNameLower, byId };
  }, [fields]);

  const resolveFieldValue = useCallback((fieldRef: string, values: Record<string, any>): any => {
    if (values[fieldRef] !== undefined) return values[fieldRef];

    const byName = fieldLookupMaps.byName.get(fieldRef);
    if (byName) return values[byName.id];

    const byNameLower = fieldLookupMaps.byNameLower.get(fieldRef.toLowerCase());
    if (byNameLower) return values[byNameLower.id];

    const byId = fieldLookupMaps.byId.get(fieldRef);
    if (byId && byId.name && values[byId.name] !== undefined) return values[byId.name];

    return undefined;
  }, [fieldLookupMaps]);

  const evaluateRule = useCallback((rule: any, values: Record<string, any>): boolean => {
    if (!rule || !rule.field) return true;

    const { field: fieldRef, operator, value: conditionValue } = rule;
    const fieldValue = resolveFieldValue(fieldRef, values);

    if (operator === 'is_empty') {
      return fieldValue === undefined || fieldValue === null || fieldValue === '';
    }

    if (operator === 'is_not_empty') {
      return fieldValue !== undefined && fieldValue !== null && fieldValue !== '';
    }

    if (fieldValue === undefined || fieldValue === null || fieldValue === '') {
      return false;
    }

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

      case 'greater_than': {
        const numField = parseFloat(fieldValue);
        const numCondition = parseFloat(conditionValue);
        if (!isNaN(numField) && !isNaN(numCondition)) {
          return numField > numCondition;
        }
        return fieldValueStr > conditionValueStr;
      }

      case 'less_than': {
        const numField = parseFloat(fieldValue);
        const numCondition = parseFloat(conditionValue);
        if (!isNaN(numField) && !isNaN(numCondition)) {
          return numField < numCondition;
        }
        return fieldValueStr < conditionValueStr;
      }

      default:
        return true;
    }
  }, [resolveFieldValue]);

  const evaluateConditional = useCallback((conditional: any, values: Record<string, any>): boolean => {
    if (!conditional) return true;

    // Format: conditionalLogic { fieldId, operator, value }
    if (conditional.fieldId && conditional.operator) {
      return evaluateRule(
        { field: conditional.fieldId, operator: conditional.operator, value: conditional.value },
        values
      );
    }

    // Format: conditional { rules[], logic, actions[] }
    if (conditional.rules && conditional.rules.length > 0) {
      const logic = conditional.logic || 'AND';
      if (logic === 'AND') {
        return conditional.rules.every((rule: any) => evaluateRule(rule, values));
      } else {
        return conditional.rules.some((rule: any) => evaluateRule(rule, values));
      }
    }

    // Format: single rule { field, operator, value }
    if (conditional.field) {
      return evaluateRule(conditional, values);
    }

    return true;
  }, [evaluateRule]);

  const visibleFields = useMemo(() => {
    return fields.filter(field => {
      const conditional = field.conditionalLogic || field.conditional;
      if (!conditional) return true;

      const conditionMet = evaluateConditional(conditional, fieldValues);

      if ('actions' in conditional && conditional.actions && conditional.actions.length > 0) {
        const hasHideAction = conditional.actions.some((action: any) => action.type === 'hide');
        if (hasHideAction) {
          return !conditionMet;
        }
        return conditionMet;
      }

      return conditionMet;
    });
  }, [fields, fieldValues, evaluateConditional]);

  const updateFieldValue = useCallback((fieldId: string, value: any) => {
    setFieldValues(prev => {
      if (prev[fieldId] === value) {
        return prev;
      }
      return {
        ...prev,
        [fieldId]: value
      };
    });
  }, []);

  const applyConditionalActions = useCallback((fieldId: string, value: any) => {
    setFieldValues(prev => {
      if (prev[fieldId] === value) {
        return prev;
      }
      return {
        ...prev,
        [fieldId]: value
      };
    });
  }, []);

  useEffect(() => {
    if (import.meta.env.DEV) {
      const fieldsWithConditional = fields.filter(f => f.conditionalLogic || f.conditional);
      if (fieldsWithConditional.length > 0) {
        console.log('[ConditionalLogic] Campos com condição:', fieldsWithConditional.length);
        console.log('[ConditionalLogic] Campos visíveis:', visibleFields.length, '/', fields.length);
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
