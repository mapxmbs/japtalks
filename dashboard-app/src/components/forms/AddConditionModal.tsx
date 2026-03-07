import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { X, Plus, Eye, EyeOff, GitBranch, Trash2 } from 'lucide-react';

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

interface AddConditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  fields: FormField[];
  onAddCondition: (condition: ConditionRule) => void;
  editingCondition?: ConditionRule | null;
}

interface ConditionRuleItem {
  id: string;
  field: string;
  operator: string;
  value: string;
}

interface ConditionAction {
  type: 'show' | 'hide' | 'set_value' | 'clear_value';
  targetField: string;
  value?: string;
}

export const AddConditionModal: React.FC<AddConditionModalProps> = ({
  isOpen,
  onClose,
  fields,
  onAddCondition,
  editingCondition
}) => {
  const [rules, setRules] = useState<ConditionRuleItem[]>([]);
  const [actions, setActions] = useState<ConditionAction[]>([]);
  const [logic, setLogic] = useState<'AND' | 'OR'>('AND');

  // Carregar dados da condição sendo editada
  React.useEffect(() => {
    if (editingCondition) {
      const convertedRules = editingCondition.rules.map(rule => {
        const field = fields.find(f => f.name === rule.field) || fields.find(f => f.id === rule.field);
        return { ...rule, field: field?.id || rule.field };
      });
      const convertedActions = editingCondition.actions.map(action => {
        const field = fields.find(f => f.name === action.targetField) || fields.find(f => f.id === action.targetField);
        return { ...action, targetField: field?.id || action.targetField };
      });
      setRules(convertedRules);
      setActions(convertedActions);
      setLogic(editingCondition.logic || 'AND');
    } else {
      setRules([]);
      setActions([]);
      setLogic('AND');
    }
  }, [editingCondition, isOpen, fields]);

  const operators = [
    { value: 'equals', label: 'é igual a' },
    { value: 'not_equals', label: 'não é igual a' },
    { value: 'contains', label: 'contém' },
    { value: 'not_contains', label: 'não contém' },
    { value: 'is_empty', label: 'está vazio' },
    { value: 'is_not_empty', label: 'não está vazio' },
    { value: 'greater_than', label: 'é maior que' },
    { value: 'less_than', label: 'é menor que' },
    { value: 'starts_with', label: 'começa com' },
    { value: 'ends_with', label: 'termina com' }
  ];

  const actionTypes = [
    { value: 'show', label: 'Exibir campo', icon: Eye },
    { value: 'hide', label: 'Ocultar campo', icon: EyeOff },
    { value: 'set_value', label: 'Definir valor', icon: Plus },
    { value: 'clear_value', label: 'Limpar valor', icon: X }
  ];

  const findFieldByIdentifier = (identifier: string) => {
    return fields.find(f => f.id === identifier) || fields.find(f => f.name === identifier);
  };

  const getFieldLabel = (id: string) => {
    const f = findFieldByIdentifier(id);
    return f ? f.label : id;
  };

  const getOperatorLabel = (op: string) => {
    return operators.find(o => o.value === op)?.label || op;
  };

  const handleAddRule = () => {
    setRules([...rules, {
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      field: fields.length > 0 ? fields[0].id : '',
      operator: 'equals',
      value: ''
    }]);
  };

  const handleUpdateRule = (ruleId: string, updates: Partial<ConditionRuleItem>) => {
    setRules(rules.map(r => r.id === ruleId ? { ...r, ...updates } : r));
  };

  const handleRemoveRule = (ruleId: string) => {
    setRules(rules.filter(r => r.id !== ruleId));
  };

  const handleAddAction = () => {
    setActions([...actions, { type: 'show', targetField: '', value: '' }]);
  };

  const handleUpdateAction = (index: number, updates: Partial<ConditionAction>) => {
    const newActions = [...actions];
    newActions[index] = { ...newActions[index], ...updates };
    setActions(newActions);
  };

  const handleRemoveAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (rules.length === 0) { alert('Adicione pelo menos uma regra'); return; }
    if (actions.length === 0) { alert('Adicione pelo menos uma ação'); return; }
    if (rules.some(r => !r.field)) { alert('Preencha todos os campos das regras'); return; }
    if (actions.some(a => !a.targetField)) { alert('Selecione os campos alvo para todas as ações'); return; }

    const convertedRules = rules.map(rule => {
      const field = findFieldByIdentifier(rule.field);
      return { ...rule, field: field?.name || field?.id || rule.field };
    });
    const convertedActions = actions.map(action => {
      const field = findFieldByIdentifier(action.targetField);
      return { ...action, targetField: field?.name || field?.id || action.targetField };
    });

    onAddCondition({
      id: editingCondition?.id || `condition_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      rules: convertedRules,
      logic,
      actions: convertedActions,
      targetFields: convertedActions.map(a => a.targetField)
    });
    handleClose();
  };

  const handleClose = () => {
    setRules([]);
    setActions([]);
    setLogic('AND');
    onClose();
  };

  // Render do input de valor baseado no tipo do campo
  const renderValueInput = (rule: ConditionRuleItem) => {
    const selectedField = findFieldByIdentifier(rule.field);
    const isDisabled = rule.operator === 'is_empty' || rule.operator === 'is_not_empty';

    if (isDisabled) {
      return (
        <input type="text" disabled placeholder="—"
          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md bg-japhub-gray-light text-gray-400" />
      );
    }

    if (selectedField && ['select', 'radio', 'checkbox'].includes(selectedField.type) && selectedField.options?.length) {
      return (
        <select value={rule.value} onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500">
          <option value="">Selecione...</option>
          {selectedField.options.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
        </select>
      );
    }

    if (selectedField?.type === 'date') {
      return (
        <input type="date" value={rule.value} onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500" />
      );
    }

    if (selectedField?.type === 'number' || selectedField?.type === 'rating') {
      return (
        <input type="number" value={rule.value} onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="Número" className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500" />
      );
    }

    return (
      <input type="text" value={rule.value} onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
        placeholder="Valor" className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500" />
    );
  };

  if (!isOpen) return null;

  const isValid = rules.length > 0 && actions.length > 0 && rules.every(r => r.field) && actions.every(a => a.targetField);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 rounded-lg">
              <GitBranch className="h-4 w-4 text-japhub-gray-dark" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-japhub-black">
                {editingCondition ? 'Editar Condição' : 'Nova Condição'}
              </h2>
              <p className="text-xs text-japhub-gray-medium">Configure regras e ações condicionais</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-1.5 rounded-md text-gray-400 hover:text-japhub-gray-medium hover:bg-japhub-gray-light transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* SE - Rules */}
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-blue-50">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-japhub-gray-dark text-white text-[10px] font-bold rounded uppercase tracking-wider">Se</span>
                <span className="text-xs text-japhub-gray-dark font-medium">Condições</span>
              </div>
              <button onClick={handleAddRule}
                className="flex items-center gap-1 px-2.5 py-1 bg-japhub-gray-dark text-white rounded-md text-xs font-medium hover:bg-black transition-colors">
                <Plus className="h-3 w-3" />
                Regra
              </button>
            </div>

            <div className="p-4 space-y-3">
              {rules.length === 0 ? (
                <div className="text-center py-6 text-gray-400">
                  <GitBranch className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhuma regra adicionada</p>
                </div>
              ) : (
                <>
                  {rules.map((rule, index) => (
                    <div key={rule.id} className="bg-japhub-gray-light rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 bg-blue-100 text-japhub-gray-dark rounded flex items-center justify-center text-[10px] font-bold">
                            {index + 1}
                          </span>
                          {index > 0 && (
                            <span className="text-[10px] font-bold text-japhub-gray-medium uppercase">
                              {logic === 'AND' ? 'E' : 'OU'}
                            </span>
                          )}
                        </div>
                        <button onClick={() => handleRemoveRule(rule.id)}
                          className="p-1 text-gray-400 hover:text-red-500 transition-colors">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Campo</label>
                          <select value={rule.field} onChange={(e) => handleUpdateRule(rule.id, { field: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500">
                            <option value="">Selecione...</option>
                            {fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Operador</label>
                          <select value={rule.operator} onChange={(e) => handleUpdateRule(rule.id, { operator: e.target.value })}
                            className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500">
                            {operators.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Valor</label>
                          {renderValueInput(rule)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Logic toggle */}
                  {rules.length > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <span className="text-xs text-japhub-gray-medium">Combinar com:</span>
                      <div className="flex bg-japhub-gray-light rounded-md p-0.5">
                        <button onClick={() => setLogic('AND')}
                          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                            logic === 'AND' ? 'bg-white text-japhub-black shadow-sm' : 'text-japhub-gray-medium'
                          }`}>
                          E (AND)
                        </button>
                        <button onClick={() => setLogic('OR')}
                          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                            logic === 'OR' ? 'bg-white text-japhub-black shadow-sm' : 'text-japhub-gray-medium'
                          }`}>
                          OU (OR)
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* ENTÃO - Actions */}
          <div className="border border-emerald-200 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-emerald-50">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded uppercase tracking-wider">Então</span>
                <span className="text-xs text-emerald-700 font-medium">Ações</span>
              </div>
              <button onClick={handleAddAction}
                className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-md text-xs font-medium hover:bg-emerald-700 transition-colors">
                <Plus className="h-3 w-3" />
                Ação
              </button>
            </div>

            <div className="p-4 space-y-3">
              {actions.length === 0 ? (
                <div className="text-center py-6 text-gray-400">
                  <Eye className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">Nenhuma ação adicionada</p>
                </div>
              ) : (
                actions.map((action, index) => (
                  <div key={index} className="bg-japhub-gray-light rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="w-5 h-5 bg-emerald-100 text-emerald-700 rounded flex items-center justify-center text-[10px] font-bold">
                        {index + 1}
                      </span>
                      <button onClick={() => handleRemoveAction(index)}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    <div className={`grid gap-2 ${action.type === 'set_value' ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      <div>
                        <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Ação</label>
                        <select value={action.type} onChange={(e) => handleUpdateAction(index, { type: e.target.value as any })}
                          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                          {actionTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Campo alvo</label>
                        <select value={action.targetField} onChange={(e) => handleUpdateAction(index, { targetField: e.target.value })}
                          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500">
                          <option value="">Selecione...</option>
                          {fields.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                        </select>
                      </div>
                      {action.type === 'set_value' && (
                        <div>
                          <label className="block text-[10px] font-medium text-japhub-gray-medium mb-1">Valor</label>
                          <input type="text" value={action.value || ''} onChange={(e) => handleUpdateAction(index, { value: e.target.value })}
                            placeholder="Valor" className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500" />
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Preview */}
          {rules.length > 0 && actions.length > 0 && (
            <div className="bg-japhub-gray-light rounded-xl p-4 border border-gray-200">
              <h4 className="text-[10px] font-semibold text-japhub-gray-medium uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <GitBranch className="h-3 w-3" />
                Preview
              </h4>
              <div className="text-sm text-japhub-gray-dark">
                <span className="font-semibold text-japhub-gray-dark">Se </span>
                {rules.map((rule, i) => (
                  <span key={rule.id}>
                    {i > 0 && <span className="font-bold text-japhub-gray-medium"> {logic} </span>}
                    <span className="font-medium">{getFieldLabel(rule.field)}</span>{' '}
                    <span className="text-japhub-gray-medium">{getOperatorLabel(rule.operator)}</span>
                    {rule.value && rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty' && (
                      <span className="text-japhub-gray-dark"> "{rule.value}"</span>
                    )}
                  </span>
                ))}
                <br />
                <span className="font-semibold text-emerald-700">Então </span>
                {actions.map((action, i) => (
                  <span key={i}>
                    {i > 0 && <span className="text-gray-400"> , </span>}
                    <span className="font-medium">{actionTypes.find(t => t.value === action.type)?.label}</span>{' '}
                    <span className="text-emerald-600 font-medium">{getFieldLabel(action.targetField)}</span>
                    {action.type === 'set_value' && action.value && (
                      <span className="text-japhub-gray-dark"> = "{action.value}"</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-gray-200 bg-japhub-gray-light flex-shrink-0">
          <div className="text-xs text-japhub-gray-medium">
            {isValid ? (
              <span className="text-emerald-600 font-medium">Pronto para salvar</span>
            ) : (
              <span>Configure regras e ações</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleClose}
              className="px-3 py-1.5 text-sm text-japhub-gray-dark bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={!isValid}
              className="px-4 py-1.5 text-sm bg-japhub-gray-dark text-white rounded-lg hover:bg-black disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium">
              {editingCondition ? 'Salvar Alterações' : 'Criar Condição'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
