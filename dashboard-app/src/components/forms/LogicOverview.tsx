import React, { useState, useMemo } from 'react';
import { FormField } from '../../types/form';
import { AddConditionModal } from './AddConditionModal';
import { 
  GitBranch, 
  Plus,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  ChevronDown,
  AlertTriangle,
  Zap
} from 'lucide-react';

interface LogicOverviewProps {
  fields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
}

interface ConditionRule {
  id: string;
  rules: Array<{
    id: string;
    field: string;
    operator: string;
    value: string;
  }>;
  logic: 'AND' | 'OR';
  actions: Array<{
    type: 'show' | 'hide' | 'set_value' | 'clear_value';
    targetField: string;
    value?: string;
  }>;
  targetFields?: string[];
}

export const LogicOverview: React.FC<LogicOverviewProps> = ({ fields, onUpdateField }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCondition, setEditingCondition] = useState<ConditionRule | null>(null);
  const [expandedConditions, setExpandedConditions] = useState<Set<string>>(new Set());

  const normalizeFieldRef = React.useCallback((ref: string): string => {
    const field = fields.find(f => f.id === ref) || fields.find(f => f.name === ref);
    return field?.id || ref;
  }, [fields]);

  const createConditionKey = React.useCallback((rules: Array<{ field: string; operator: string; value: string }>, logic: string): string => {
    const sortedRules = [...rules]
      .map(({ field, operator, value }) => ({ field: normalizeFieldRef(field), operator, value }))
      .sort((a, b) => {
        if (a.field !== b.field) return a.field.localeCompare(b.field);
        if (a.operator !== b.operator) return a.operator.localeCompare(b.operator);
        return a.value.localeCompare(b.value);
      });
    return JSON.stringify({ rules: sortedRules, logic });
  }, [normalizeFieldRef]);

  const allConditions = useMemo(() => {
    const conditionsMap = new Map<string, ConditionRule>();

    fields.forEach(field => {
      if (field.conditional) {
        const conditional = field.conditional;
        let rules = conditional.rules || [];
        if (rules.length === 0 && conditional.field) {
          rules = [{
            id: `legacy_${field.id}`,
            field: conditional.field,
            operator: conditional.operator || 'equals',
            value: conditional.value || ''
          }];
        }
        if (rules.length === 0) return;

        const logic = conditional.logic || 'AND';
        const conditionKey = createConditionKey(rules, logic);

        let actions: Array<{ type: 'show' | 'hide' | 'set_value' | 'clear_value'; targetField: string; value?: string }> = [];
        if (conditional.actions && conditional.actions.length > 0) {
          actions = conditional.actions.map(a => ({
            ...a,
            targetField: normalizeFieldRef(a.targetField)
          }));
        } else {
          actions = [{ type: 'show', targetField: field.id }];
        }

        if (conditionsMap.has(conditionKey)) {
          const existing = conditionsMap.get(conditionKey)!;
          actions.forEach(newAction => {
            const normalizedTarget = newAction.targetField;
            const exists = existing.actions.some(a =>
              a.type === newAction.type && a.targetField === normalizedTarget && a.value === newAction.value
            );
            if (!exists) {
              existing.actions.push(newAction as any);
              if (!existing.targetFields?.includes(normalizedTarget)) {
                if (!existing.targetFields) existing.targetFields = [];
                existing.targetFields.push(normalizedTarget);
              }
            }
          });
        } else {
          conditionsMap.set(conditionKey, {
            id: `condition_${field.id}_${Date.now()}`,
            rules, logic, actions: [...actions] as any,
            targetFields: actions.map(a => a.targetField)
          });
        }
      }
    });

    return Array.from(conditionsMap.values());
  }, [fields, createConditionKey, normalizeFieldRef]);

  const getFieldLabel = (id: string) => {
    const field = fields.find(f => f.id === id) || fields.find(f => f.name === id);
    return field ? field.label : 'Campo removido';
  };

  const findFieldByIdentifier = (id: string) => {
    return fields.find(f => f.id === id) || fields.find(f => f.name === id);
  };

  const getRuleIssues = (rule: { field: string; operator: string; value: string }): string[] => {
    const issues: string[] = [];
    const field = findFieldByIdentifier(rule.field);
    if (!field) {
      issues.push('Campo de referência não encontrado');
      return issues;
    }
    if (rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty' && rule.value) {
      if (['select', 'radio', 'checkbox'].includes(field.type)) {
        if (field.options && field.options.length > 0 && !field.options.includes(rule.value)) {
          issues.push(`Valor "${rule.value}" não existe nas opções`);
        }
      }
    }
    return issues;
  };

  const getActionIssues = (action: { type: string; targetField: string }): string[] => {
    const field = findFieldByIdentifier(action.targetField);
    return field ? [] : ['Campo alvo não encontrado'];
  };

  const getOperatorLabel = (op: string) => {
    const map: Record<string, string> = {
      equals: 'for igual a',
      not_equals: 'não for igual a',
      contains: 'contiver',
      not_contains: 'não contiver',
      greater_than: 'for maior que',
      less_than: 'for menor que',
      is_empty: 'estiver vazio',
      is_not_empty: 'não estiver vazio',
      starts_with: 'começar com',
      ends_with: 'terminar com'
    };
    return map[op] || op;
  };

  const getActionLabel = (type: string) => {
    const map: Record<string, string> = {
      show: 'Exibir',
      hide: 'Ocultar',
      set_value: 'Definir valor de',
      clear_value: 'Limpar valor de'
    };
    return map[type] || type;
  };

  const handleAddCondition = (condition: ConditionRule) => {
    if (editingCondition) {
      const conditionKey = createConditionKey(editingCondition.rules, editingCondition.logic);
      fields.forEach(field => {
        if (field.conditional) {
          const c = field.conditional;
          let rules = c.rules || [];
          if (rules.length === 0 && c.field) {
            rules = [{ id: 'temp', field: c.field, operator: c.operator || 'equals', value: c.value || '' }];
          }
          if (rules.length > 0) {
            const key = createConditionKey(rules, c.logic || 'AND');
            if (key === conditionKey) {
              onUpdateField(field.id, { conditional: undefined });
            }
          }
        }
      });
    }

    const resolveField = (ref: string) =>
      fields.find(f => f.id === ref) || fields.find(f => f.name === ref);

    const actionsByTarget = new Map<string, Array<{ type: 'show' | 'hide' | 'set_value' | 'clear_value'; targetField: string; value?: string }>>();
    condition.actions.forEach(action => {
      const target = resolveField(action.targetField);
      const targetId = target?.id || action.targetField;
      if (!actionsByTarget.has(targetId)) actionsByTarget.set(targetId, []);
      actionsByTarget.get(targetId)!.push({ ...action, targetField: targetId });
    });

    actionsByTarget.forEach((actions, targetId) => {
      const target = fields.find(f => f.id === targetId);
      if (target) {
        onUpdateField(target.id, {
          conditional: { rules: condition.rules as any, logic: condition.logic, actions: actions as any }
        });
      }
    });

    setShowAddModal(false);
    setEditingCondition(null);
  };

  const handleDeleteCondition = (conditionId: string) => {
    const condition = allConditions.find(c => c.id === conditionId);
    if (!condition) return;
    const conditionKey = createConditionKey(condition.rules, condition.logic);
    
    fields.forEach(field => {
      if (field.conditional) {
        const c = field.conditional;
        let rules = c.rules || [];
        if (rules.length === 0 && c.field) {
          rules = [{ id: 'temp', field: c.field, operator: c.operator || 'equals', value: c.value || '' }];
        }
        if (rules.length > 0) {
          const key = createConditionKey(rules, c.logic || 'AND');
          if (key === conditionKey) {
            onUpdateField(field.id, { conditional: undefined });
          }
        }
      }
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedConditions(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="h-full flex flex-col bg-japhub-gray-light">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div>
            <h2 className="text-lg font-semibold text-japhub-text flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-japhub-text" />
              Lógica Condicional
            </h2>
            <p className="text-sm text-japhub-gray-medium mt-0.5">
              {allConditions.length === 0 
                ? 'Configure quando campos aparecem ou desaparecem'
                : `${allConditions.length} condição${allConditions.length !== 1 ? 'ões' : ''} configurada${allConditions.length !== 1 ? 's' : ''}`
              }
            </p>
          </div>

          <button
            onClick={() => { setEditingCondition(null); setShowAddModal(true); }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-japhub-gray-dark text-white rounded-lg text-sm font-medium hover:bg-black transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Nova Condição
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll p-6">
        <div className="max-w-4xl mx-auto">
          {allConditions.length === 0 ? (
            /* Empty State */
            <div className="text-center py-20">
              <div className="w-16 h-16 bg-japhub-gray-light rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-base font-semibold text-japhub-text mb-1">Nenhuma condição configurada</h3>
              <p className="text-sm text-gray-400 mb-6 max-w-sm mx-auto">
                Crie regras para mostrar ou ocultar campos baseado nas respostas do usuário
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-japhub-gray-dark text-white rounded-lg text-sm font-medium hover:bg-black transition-colors"
              >
                <Plus className="h-4 w-4" />
                Criar Primeira Condição
              </button>
            </div>
          ) : (
            /* Condition List */
            <div className="space-y-3">
              {allConditions.map((condition, index) => {
                const isExpanded = expandedConditions.has(condition.id);
                const logicLabel = condition.logic === 'AND' ? 'E' : 'OU';
                
                const issues: string[] = [];
                condition.rules.forEach(r => issues.push(...getRuleIssues(r)));
                condition.actions.forEach(a => issues.push(...getActionIssues(a)));
                const hasIssues = issues.length > 0;

                return (
                  <div
                    key={condition.id}
                    className={`bg-white rounded-xl border transition-shadow hover:shadow-md ${
                      hasIssues ? 'border-amber-300' : 'border-gray-200'
                    }`}
                  >
                    {/* Card Header */}
                    <div className="flex items-start p-4 gap-3">
                      {/* Number */}
                      <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                        hasIssues 
                          ? 'bg-amber-100 text-amber-700' 
                          : 'bg-blue-50 text-japhub-text'
                      }`}>
                        {index + 1}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        {/* SE */}
                        <div className="flex items-center gap-1.5 flex-wrap text-sm">
                          <span className="font-semibold text-japhub-gray-medium uppercase text-[10px] tracking-wider">Se</span>
                          {condition.rules.map((rule, ri) => {
                            const ruleIssues = getRuleIssues(rule);
                            const needsValue = rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty';
                            
                            return (
                              <React.Fragment key={rule.id}>
                                {ri > 0 && (
                                  <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[10px] font-bold">
                                    {logicLabel}
                                  </span>
                                )}
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs ${
                                  ruleIssues.length > 0 
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                                    : 'bg-blue-50 text-blue-800'
                                }`}>
                                  {ruleIssues.length > 0 && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                                  <span className="font-semibold">{getFieldLabel(rule.field)}</span>
                                  <span className="text-japhub-text">{getOperatorLabel(rule.operator)}</span>
                                  {needsValue && rule.value && (
                                    <span className="font-semibold">"{rule.value}"</span>
                                  )}
                                </span>
                              </React.Fragment>
                            );
                          })}
                        </div>

                        {/* ENTÃO */}
                        <div className="flex items-center gap-1.5 flex-wrap text-sm mt-2">
                          <span className="font-semibold text-japhub-gray-medium uppercase text-[10px] tracking-wider">Então</span>
                          {condition.actions.map((action, ai) => {
                            const actionIssues = getActionIssues(action);
                            const isHide = action.type === 'hide';
                            
                            return (
                              <span 
                                key={ai} 
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs ${
                                  actionIssues.length > 0
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                    : isHide 
                                      ? 'bg-red-50 text-red-700'
                                      : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                {actionIssues.length > 0 && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                                {isHide ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                <span className="font-medium">{getActionLabel(action.type)}</span>
                                <span className="font-semibold">{getFieldLabel(action.targetField)}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => toggleExpand(condition.id)}
                          className={`p-1.5 rounded-md text-gray-400 hover:text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors ${
                            isExpanded ? 'bg-japhub-gray-light text-japhub-gray-medium' : ''
                          }`}
                          title={isExpanded ? 'Recolher' : 'Expandir'}
                        >
                          <ChevronDown className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        </button>
                        <button
                          onClick={() => { setEditingCondition(condition); setShowAddModal(true); }}
                          className="p-1.5 rounded-md text-gray-400 hover:text-japhub-text hover:bg-japhub-gray-light transition-colors"
                          title="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Excluir esta condição?')) {
                              handleDeleteCondition(condition.id);
                            }
                          }}
                          className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-0">
                        <div className="border-t border-gray-100 pt-3 space-y-2">
                          {hasIssues && (
                            <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 mt-0.5 flex-shrink-0" />
                              <div>
                                <span className="font-semibold text-amber-800">Problemas:</span>
                                <ul className="mt-0.5 text-amber-700 space-y-0.5">
                                  {issues.map((issue, i) => (
                                    <li key={i}>{issue}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          )}
                          <div className="text-xs text-japhub-gray-medium space-y-1">
                            <p>
                              <span className="font-medium text-japhub-text">Lógica:</span>{' '}
                              {condition.logic === 'AND' ? 'Todas as condições verdadeiras' : 'Pelo menos uma verdadeira'}
                            </p>
                            <p>
                              <span className="font-medium text-japhub-text">Campos afetados:</span>{' '}
                              {condition.targetFields?.map(id => getFieldLabel(id)).join(', ') || 'Nenhum'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      <AddConditionModal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingCondition(null); }}
        fields={fields}
        onAddCondition={handleAddCondition as any}
        editingCondition={editingCondition}
      />
    </div>
  );
};
