import React, { useState, useMemo } from 'react';
import { FormField } from '../../types/form';
import { AddConditionModal } from './AddConditionModal';
import { 
  GitBranch, 
  Plus,
  Eye,
  EyeOff,
  Edit,
  Trash2,
  MoreVertical,
  ArrowRight,
  CheckCircle2,
  X,
  AlertCircle
} from 'lucide-react';

interface LogicOverviewProps {
  fields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
}

// Interface para representar uma condição completa (como no JotForm)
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
  // Campos afetados (para facilitar a busca e edição)
  targetFields: string[];
}

export const LogicOverview: React.FC<LogicOverviewProps> = ({ fields, onUpdateField }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingCondition, setEditingCondition] = useState<ConditionRule | null>(null);
  const [expandedConditions, setExpandedConditions] = useState<Set<string>>(new Set());

  // Função para criar uma chave única baseada nas regras e lógica
  const createConditionKey = React.useCallback((rules: Array<{ field: string; operator: string; value: string }>, logic: string): string => {
    // Ordenar regras para garantir que a ordem não importe
    const sortedRules = [...rules].sort((a, b) => {
      if (a.field !== b.field) return a.field.localeCompare(b.field);
      if (a.operator !== b.operator) return a.operator.localeCompare(b.operator);
      return a.value.localeCompare(b.value);
    });
    
    // Criar chave baseada nas regras e lógica
    return JSON.stringify({ rules: sortedRules, logic });
  }, []);

  // Extrair todas as condições dos campos e agrupar por regras e lógica
  const allConditions = useMemo(() => {
    // Map para agrupar condições: chave (regras + lógica) -> ConditionRule
    const conditionsMap = new Map<string, ConditionRule>();

    fields.forEach(field => {
      if (field.conditional) {
        const conditional = field.conditional;
        
        // Obter regras (pode ser nova estrutura ou antiga)
        let rules = conditional.rules || [];
        if (rules.length === 0 && conditional.field) {
          // Converter estrutura antiga para nova
          rules = [{
            id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            field: conditional.field,
            operator: conditional.operator || 'equals',
            value: conditional.value || ''
          }];
        }

        if (rules.length === 0) return;

        const logic = conditional.logic || 'AND';
        
        // Criar chave única para agrupamento
        const conditionKey = createConditionKey(rules, logic);
        
        // Obter ações (pode estar explícita ou implícita)
        let actions: Array<{ type: string; targetField: string; value?: string }> = [];
        
        if (conditional.actions && conditional.actions.length > 0) {
          actions = conditional.actions;
        } else {
          // Se não tem ações explícitas, assumir que a ação é "show" no próprio campo
          actions = [{
            type: 'show',
            targetField: field.name || field.id
          }];
        }

        // Se já existe uma condição com essas regras e lógica, mesclar ações
        if (conditionsMap.has(conditionKey)) {
          const existingCondition = conditionsMap.get(conditionKey)!;
          
          // Adicionar ações que ainda não existem (evitar duplicatas)
          actions.forEach(newAction => {
            const actionExists = existingCondition.actions.some(existingAction =>
              existingAction.type === newAction.type &&
              existingAction.targetField === newAction.targetField &&
              existingAction.value === newAction.value
            );
            
            if (!actionExists) {
              existingCondition.actions.push(newAction);
              if (!existingCondition.targetFields.includes(newAction.targetField)) {
                existingCondition.targetFields.push(newAction.targetField);
              }
            }
          });
        } else {
          // Criar nova condição agrupada
          const conditionId = `condition_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          conditionsMap.set(conditionKey, {
            id: conditionId,
            rules: rules,
            logic: logic,
            actions: [...actions],
            targetFields: actions.map(a => a.targetField)
          });
        }
      }
    });

    return Array.from(conditionsMap.values());
  }, [fields, createConditionKey]);

  const getFieldLabel = (fieldIdentifier: string) => {
    // Primeiro tentar buscar por ID
    let field = fields.find(f => f.id === fieldIdentifier);
    
    // Se não encontrar, tentar buscar por nome único (name)
    if (!field) {
      field = fields.find(f => f.name === fieldIdentifier);
    }
    
    return field ? field.label : 'Campo não encontrado';
  };

  // Função para buscar campo por identificador (ID ou nome único)
  const findFieldByIdentifier = (fieldIdentifier: string) => {
    let field = fields.find(f => f.id === fieldIdentifier);
    if (!field) {
      field = fields.find(f => f.name === fieldIdentifier);
    }
    return field;
  };

  // Função para validar se um valor existe nas opções do campo
  const isValueValidForField = (fieldIdentifier: string, value: string): boolean => {
    const field = findFieldByIdentifier(fieldIdentifier);
    if (!field) return false;
    
    // Para campos com opções (select, radio, checkbox), verificar se o valor existe
    if (['select', 'radio', 'checkbox'].includes(field.type)) {
      if (!field.options || field.options.length === 0) return true; // Se não tem opções, aceitar qualquer valor
      return field.options.includes(value);
    }
    
    // Para outros tipos de campo, aceitar qualquer valor
    return true;
  };

  // Função para verificar se uma regra tem problemas
  const getRuleIssues = (rule: { field: string; operator: string; value: string }): string[] => {
    const issues: string[] = [];
    
    // Verificar se o campo existe
    const field = findFieldByIdentifier(rule.field);
    if (!field) {
      issues.push('Campo de referência não encontrado');
      return issues;
    }
    
    // Verificar se o valor existe nas opções (para campos com opções)
    if (rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty' && rule.value) {
      if (['select', 'radio', 'checkbox'].includes(field.type)) {
        if (field.options && field.options.length > 0) {
          if (!field.options.includes(rule.value)) {
            issues.push(`Valor "${rule.value}" não existe nas opções do campo`);
          }
        }
      }
    }
    
    return issues;
  };

  // Função para verificar se uma ação tem problemas
  const getActionIssues = (action: { type: string; targetField: string }): string[] => {
    const issues: string[] = [];
    
    // Verificar se o campo alvo existe
    const field = findFieldByIdentifier(action.targetField);
    if (!field) {
      issues.push('Campo alvo não encontrado');
    }
    
    return issues;
  };

  const getOperatorLabel = (operator: string) => {
    const operators: Record<string, string> = {
      equals: 'FOR IGUAL A',
      not_equals: 'NÃO FOR IGUAL A',
      contains: 'CONTIVER',
      not_contains: 'NÃO CONTIVER',
      greater_than: 'FOR MAIOR QUE',
      less_than: 'FOR MENOR QUE',
      is_empty: 'ESTIVER VAZIO',
      is_not_empty: 'NÃO ESTIVER VAZIO',
      starts_with: 'COMEÇAR COM',
      ends_with: 'TERMINAR COM'
    };
    return operators[operator] || operator.toUpperCase();
  };

  const getActionLabel = (action: { type: string; targetField: string }) => {
    const actionLabels: Record<string, string> = {
      show: 'EXIBIR',
      hide: 'OCULTAR',
      set_value: 'DEFINIR VALOR',
      clear_value: 'LIMPAR VALOR'
    };
    return actionLabels[action.type] || action.type.toUpperCase();
  };

  const handleAddCondition = (condition: ConditionRule) => {
    // Se está editando, remover todas as condições que têm as mesmas regras e lógica
    if (editingCondition) {
      const conditionKey = createConditionKey(editingCondition.rules, editingCondition.logic);
      
      // Encontrar todos os campos que têm condições com essa chave
      fields.forEach(field => {
        if (field.conditional) {
          const conditional = field.conditional;
          let rules = conditional.rules || [];
          
          if (rules.length === 0 && conditional.field) {
            rules = [{
              id: `rule_temp`,
              field: conditional.field,
              operator: conditional.operator || 'equals',
              value: conditional.value || ''
            }];
          }
          
          if (rules.length > 0) {
            const logic = conditional.logic || 'AND';
            const fieldConditionKey = createConditionKey(rules, logic);
            
            // Se a chave corresponde, remover a condição deste campo
            if (fieldConditionKey === conditionKey) {
              onUpdateField(field.id, {
                conditional: undefined
              });
            }
          }
        }
      });
    }

    // Aplicar a nova condição aos campos alvo
    // Agrupar ações por campo alvo para evitar múltiplas atualizações
    const actionsByTarget = new Map<string, Array<{ type: string; targetField: string; value?: string }>>();
    
    condition.actions.forEach(action => {
      if (!actionsByTarget.has(action.targetField)) {
        actionsByTarget.set(action.targetField, []);
      }
      actionsByTarget.get(action.targetField)!.push(action);
    });

    // Aplicar condição a cada campo alvo
    // O targetField pode ser um ID ou um nome único (name)
    actionsByTarget.forEach((actions, targetFieldIdentifier) => {
      // Tentar buscar por ID primeiro
      let targetField = fields.find(f => f.id === targetFieldIdentifier);
      
      // Se não encontrar, tentar buscar por nome único
      if (!targetField) {
        targetField = fields.find(f => f.name === targetFieldIdentifier);
      }
      
      if (targetField) {
        // Usar o ID do campo para atualizar
        onUpdateField(targetField.id, {
          conditional: {
            rules: condition.rules,
            logic: condition.logic,
            actions: actions
          }
        });
      }
    });

    setShowAddModal(false);
    setEditingCondition(null);
  };

  const handleEditCondition = (condition: ConditionRule) => {
    setEditingCondition(condition);
    setShowAddModal(true);
  };

  const handleDeleteCondition = (conditionId: string) => {
    const condition = allConditions.find(c => c.id === conditionId);
    if (!condition) return;

    // Criar chave da condição para encontrar todas as condições agrupadas
    const conditionKey = createConditionKey(condition.rules, condition.logic);
    
    // Remover todas as condições que têm as mesmas regras e lógica
    fields.forEach(field => {
      if (field.conditional) {
        const conditional = field.conditional;
        let rules = conditional.rules || [];
        
        if (rules.length === 0 && conditional.field) {
          rules = [{
            id: `rule_temp`,
            field: conditional.field,
            operator: conditional.operator || 'equals',
            value: conditional.value || ''
          }];
        }
        
        if (rules.length > 0) {
          const logic = conditional.logic || 'AND';
          const fieldConditionKey = createConditionKey(rules, logic);
          
          // Se a chave corresponde, remover a condição deste campo
          if (fieldConditionKey === conditionKey) {
            onUpdateField(field.id, {
              conditional: undefined
            });
          }
        }
      }
    });
  };

  const toggleConditionExpansion = (conditionId: string) => {
    setExpandedConditions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(conditionId)) {
        newSet.delete(conditionId);
      } else {
        newSet.add(conditionId);
      }
      return newSet;
    });
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <GitBranch className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Lógica Condicional</h2>
              <p className="text-sm text-gray-500">Configure quando campos aparecem ou desaparecem</p>
            </div>
          </div>

          {/* Botão Adicionar Condição */}
          <button
            onClick={() => {
              setEditingCondition(null);
              setShowAddModal(true);
            }}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar Condição</span>
          </button>
        </div>
      </div>

      {/* Lista de Condições - Estilo JotForm */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll p-6">
        {allConditions.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <GitBranch className="h-10 w-10 text-gray-400" />
            </div>
            <p className="text-lg font-semibold text-gray-600 mb-2">Nenhuma condição configurada</p>
            <p className="text-sm text-gray-500 mb-4">
              Clique em "Adicionar Condição" para criar regras condicionais
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Criar Primeira Condição</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3 max-w-4xl mx-auto">
            {allConditions.map((condition, index) => {
              const isExpanded = expandedConditions.has(condition.id);
              const logicLabel = condition.logic === 'AND' ? 'E' : 'OU';
              
              // Verificar se há problemas na condição
              const conditionIssues: string[] = [];
              condition.rules.forEach(rule => {
                conditionIssues.push(...getRuleIssues(rule));
              });
              condition.actions.forEach(action => {
                conditionIssues.push(...getActionIssues(action));
              });
              const hasConditionIssues = conditionIssues.length > 0;

              return (
                <div
                  key={condition.id}
                  className={`bg-white border rounded-lg shadow-sm hover:shadow-md transition-shadow ${
                    hasConditionIssues 
                      ? 'border-orange-400 border-2' 
                      : 'border-gray-300'
                  }`}
                >
                  {/* Header da Condição */}
                  <div className="flex items-start">
                    {/* Barra lateral numerada (estilo JotForm) */}
                    <div className={`text-white px-4 py-4 rounded-l-lg flex flex-col items-center justify-between min-w-[60px] ${
                      hasConditionIssues ? 'bg-orange-500' : 'bg-blue-500'
                    }`}>
                      <div className="flex flex-col items-center">
                        <div className="text-2xl font-bold">{index + 1}</div>
                        {hasConditionIssues && (
                          <AlertCircle className="h-4 w-4 mt-1" title="Esta condição tem problemas" />
                        )}
                      </div>
                      <div className="flex flex-col items-center space-y-2 mt-4">
                        <button
                          onClick={() => toggleConditionExpansion(condition.id)}
                          className="p-1 hover:bg-blue-600 rounded transition-colors"
                          title={isExpanded ? 'Recolher' : 'Expandir'}
                        >
                          {isExpanded ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleEditCondition(condition)}
                          className="p-1 hover:bg-blue-600 rounded transition-colors"
                          title="Editar"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Tem certeza que deseja excluir esta condição?')) {
                              handleDeleteCondition(condition.id);
                            }
                          }}
                          className="p-1 hover:bg-red-600 rounded transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Conteúdo da Condição */}
                    <div className="flex-1 p-4">
                      {/* SE (Condições) */}
                      <div className="mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-gray-700">SE</span>
                          {condition.rules.map((rule, ruleIndex) => {
                            const needsValue = rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty';
                            const ruleIssues = getRuleIssues(rule);
                            const hasIssues = ruleIssues.length > 0;
                            
                            return (
                              <React.Fragment key={rule.id}>
                                {ruleIndex > 0 && (
                                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-semibold">
                                    {logicLabel}
                                  </span>
                                )}
                                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md ${
                                  hasIssues 
                                    ? 'bg-orange-50 border-2 border-orange-300' 
                                    : 'bg-blue-50 border border-blue-200'
                                }`}>
                                  {hasIssues && (
                                    <AlertCircle className="h-4 w-4 text-orange-600 flex-shrink-0" title={ruleIssues.join(', ')} />
                                  )}
                                  <span className={`text-sm font-medium ${
                                    hasIssues ? 'text-orange-900' : 'text-blue-900'
                                  }`}>
                                    {getFieldLabel(rule.field)}
                                  </span>
                                  <span className={`text-sm font-semibold ${
                                    hasIssues ? 'text-orange-700' : 'text-blue-700'
                                  }`}>
                                    {getOperatorLabel(rule.operator)}
                                  </span>
                                  {needsValue && rule.value && (
                                    <>
                                      <span className={`text-sm ${hasIssues ? 'text-orange-600' : 'text-blue-600'}`}>"</span>
                                      <span className={`text-sm font-semibold ${
                                        hasIssues ? 'text-orange-900 line-through' : 'text-blue-900'
                                      }`}>{rule.value}</span>
                                      <span className={`text-sm ${hasIssues ? 'text-orange-600' : 'text-blue-600'}`}>"</span>
                                    </>
                                  )}
                                </div>
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>

                      {/* ENTÃO (Ações) */}
                      <div className="border-t border-gray-200 pt-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-gray-700">ENTÃO</span>
                          {condition.actions.map((action, actionIndex) => {
                            const actionIssues = getActionIssues(action);
                            const hasIssues = actionIssues.length > 0;
                            
                            const actionColor = hasIssues
                              ? 'bg-orange-50 border-2 border-orange-300 text-orange-700'
                              : action.type === 'hide' 
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : action.type === 'show'
                              ? 'bg-green-50 border-green-200 text-green-700'
                              : 'bg-blue-50 border-blue-200 text-blue-700';
                            
                            const ActionIcon = action.type === 'hide' ? EyeOff : Eye;

                            return (
                              <div key={actionIndex} className={`flex items-center gap-2 px-3 py-1.5 border rounded-md ${actionColor}`}>
                                {hasIssues && (
                                  <AlertCircle className="h-4 w-4 text-orange-600 flex-shrink-0" title={actionIssues.join(', ')} />
                                )}
                                <ActionIcon className="h-4 w-4" />
                                <span className="text-sm font-semibold">
                                  {getActionLabel(action)}
                                </span>
                                <span className={`text-sm font-medium ${
                                  hasIssues ? 'line-through' : ''
                                }`}>
                                  {getFieldLabel(action.targetField)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Detalhes expandidos */}
                      {isExpanded && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <div className="space-y-2 text-xs">
                            {hasConditionIssues && (
                              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mb-3">
                                <div className="flex items-start gap-2">
                                  <AlertCircle className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                                  <div className="flex-1">
                                    <div className="font-semibold text-orange-900 mb-1">Problemas encontrados:</div>
                                    <ul className="list-disc list-inside space-y-1 text-orange-800">
                                      {conditionIssues.map((issue, idx) => (
                                        <li key={idx}>{issue}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </div>
                            )}
                            <div className="text-gray-600">
                              <span className="font-semibold">Lógica:</span> {condition.logic === 'AND' ? 'Todas as condições devem ser verdadeiras' : 'Pelo menos uma condição deve ser verdadeira'}
                            </div>
                            <div className="text-gray-600">
                              <span className="font-semibold">Campos afetados:</span> {condition.targetFields.map(id => getFieldLabel(id)).join(', ')}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Adicionar/Editar Condição */}
      <AddConditionModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingCondition(null);
        }}
        fields={fields}
        onAddCondition={handleAddCondition}
        editingCondition={editingCondition}
      />
    </div>
  );
};
