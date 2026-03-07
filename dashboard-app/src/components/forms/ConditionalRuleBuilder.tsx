import React, { useState, useEffect } from 'react';
import { FormField } from '../../types/form';
import { 
  ChevronDown, 
  Plus, 
  Trash2, 
  Eye, 
  EyeOff, 
  AlertCircle,
  GitBranch,
  Sparkles
} from 'lucide-react';

interface ConditionalRuleBuilderProps {
  field: FormField;
  allFields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
}

type OperatorType = 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'is_empty' | 'is_not_empty' | 'starts_with' | 'ends_with';

interface ConditionalRule {
  id: string;
  field: string;
  operator: OperatorType;
  value: string;
}

export const ConditionalRuleBuilder: React.FC<ConditionalRuleBuilderProps> = ({
  field,
  allFields,
  onUpdateField
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [rules, setRules] = useState<ConditionalRule[]>([]);
  const [logic, setLogic] = useState<'AND' | 'OR'>('AND');

  // Campos disponíveis para criar regras (excluindo o próprio campo)
  const availableFields = allFields.filter(f => f.id !== field.id);

  // Carregar regras existentes ao montar o componente
  useEffect(() => {
    if (field.conditional) {
      // Verificar se é estrutura antiga (single rule) ou nova (multiple rules)
      if (field.conditional.rules && field.conditional.rules.length > 0) {
        // Nova estrutura
        setRules(field.conditional.rules);
        setLogic(field.conditional.logic || 'AND');
      } else if (field.conditional.field) {
        // Estrutura antiga - migrar para nova
        const oldRule: ConditionalRule = {
          id: `rule_${Date.now()}`,
          field: field.conditional.field,
          operator: field.conditional.operator || 'equals',
          value: field.conditional.value || ''
        };
        setRules([oldRule]);
        setLogic('AND');
      }
    }
  }, [field.conditional]);

  const handleAddRule = () => {
    if (availableFields.length === 0) {
      alert('Não há campos disponíveis para criar regras condicionais');
      return;
    }

    const newRule: ConditionalRule = {
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      field: availableFields[0]?.id || '',
      operator: 'equals',
      value: ''
    };

    const updatedRules = [...rules, newRule];
    setRules(updatedRules);
    
    // Atualizar o campo com nova estrutura
    onUpdateField(field.id, {
      conditional: {
        rules: updatedRules,
        logic: logic
      }
    });
  };

  const handleRemoveRule = (ruleId: string) => {
    const updatedRules = rules.filter(r => r.id !== ruleId);
    setRules(updatedRules);
    
    if (updatedRules.length === 0) {
      // Se não há mais regras, remover conditional completamente
      onUpdateField(field.id, {
        conditional: undefined
      });
    } else {
      onUpdateField(field.id, {
        conditional: {
          rules: updatedRules,
          logic: logic
        }
      });
    }
  };

  const handleUpdateRule = (ruleId: string, key: 'field' | 'operator' | 'value', value: any) => {
    const updatedRules = rules.map(rule => 
      rule.id === ruleId ? { ...rule, [key]: value } : rule
    );
    setRules(updatedRules);
    
    onUpdateField(field.id, {
      conditional: {
        rules: updatedRules,
        logic: logic
      }
    });
  };

  const handleLogicChange = (newLogic: 'AND' | 'OR') => {
    setLogic(newLogic);
    
    if (rules.length > 0) {
      onUpdateField(field.id, {
        conditional: {
          rules: rules,
          logic: newLogic
        }
      });
    }
  };

  const getFieldLabel = (fieldId: string) => {
    const targetField = allFields.find(f => f.id === fieldId);
    return targetField ? targetField.label : 'Campo não encontrado';
  };

  const getOperatorLabel = (operator: string) => {
    const operators: Record<string, string> = {
      equals: 'é igual a',
      not_equals: 'não é igual a',
      contains: 'contém',
      not_contains: 'não contém',
      greater_than: 'é maior que',
      less_than: 'é menor que',
      is_empty: 'está vazio',
      is_not_empty: 'não está vazio',
      starts_with: 'começa com',
      ends_with: 'termina com'
    };
    return operators[operator] || operator;
  };

  const getOperatorsByFieldType = (fieldId: string) => {
    const targetField = allFields.find(f => f.id === fieldId);
    if (!targetField) return ['equals', 'not_equals'];

    const type = targetField.type;

    if (type === 'number' || type === 'date') {
      return ['equals', 'not_equals', 'greater_than', 'less_than', 'is_empty', 'is_not_empty'];
    } else if (type === 'text' || type === 'textarea' || type === 'email') {
      return ['equals', 'not_equals', 'contains', 'not_contains', 'starts_with', 'ends_with', 'is_empty', 'is_not_empty'];
    } else {
      return ['equals', 'not_equals', 'is_empty', 'is_not_empty'];
    }
  };

  const needsValue = (operator: string) => {
    return operator !== 'is_empty' && operator !== 'is_not_empty';
  };

  const renderRuleSummary = () => {
    if (rules.length === 0) return 'Campo sempre visível';
    
    if (rules.length === 1) {
      const rule = rules[0];
      return `Mostrar quando ${getFieldLabel(rule.field)} ${getOperatorLabel(rule.operator)}${needsValue(rule.operator) ? ` "${rule.value}"` : ''}`;
    }

    return `${rules.length} regras ativas (${logic})`;
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-japhub-gray-light transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-3 flex-1">
          <div className={`p-2 rounded-lg ${rules.length > 0 ? 'bg-purple-100' : 'bg-japhub-gray-light'}`}>
            {rules.length > 0 ? (
              <Eye className="h-4 w-4 text-purple-600" />
            ) : (
              <EyeOff className="h-4 w-4 text-gray-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-japhub-black flex items-center space-x-2">
              <span>Lógica Condicional</span>
              {rules.length > 1 && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  logic === 'AND' 
                    ? 'bg-green-100 text-green-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {logic}
                </span>
              )}
            </h4>
            <p className="text-sm text-japhub-gray-medium truncate">
              {renderRuleSummary()}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {rules.length === 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleAddRule();
              }}
              className="flex items-center space-x-1 px-3 py-1.5 text-sm bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors"
            >
              <Plus className="h-3 w-3" />
              <span>Adicionar Regra</span>
            </button>
          )}
          
          <ChevronDown 
            className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${
              isExpanded ? 'rotate-180' : ''
            }`} 
          />
        </div>
      </div>

      {/* Content */}
      {isExpanded && (
        <div className="border-t border-gray-200 p-4 bg-japhub-gray-light space-y-4">
          {/* Lógica AND/OR - só mostra se tiver mais de 1 regra */}
          {rules.length > 1 && (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <label className="block text-sm font-medium text-japhub-gray-dark mb-3">
                Como combinar as regras?
              </label>
              <div className="flex space-x-3">
                <button
                  onClick={() => handleLogicChange('AND')}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all duration-200 ${
                    logic === 'AND'
                      ? 'border-green-500 bg-green-50 text-green-700 shadow-sm'
                      : 'border-gray-200 bg-white text-japhub-gray-medium hover:border-gray-200'
                  }`}
                >
                  <div className="font-semibold mb-1">E (AND)</div>
                  <div className="text-xs opacity-75">Todas as regras devem ser verdadeiras</div>
                </button>
                <button
                  onClick={() => handleLogicChange('OR')}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all duration-200 ${
                    logic === 'OR'
                      ? 'border-yellow-500 bg-yellow-50 text-yellow-700 shadow-sm'
                      : 'border-gray-200 bg-white text-japhub-gray-medium hover:border-gray-200'
                  }`}
                >
                  <div className="font-semibold mb-1">OU (OR)</div>
                  <div className="text-xs opacity-75">Pelo menos uma regra deve ser verdadeira</div>
                </button>
              </div>
            </div>
          )}

          {/* Lista de Regras */}
          {rules.length > 0 ? (
            <div className="space-y-3">
              {rules.map((rule, index) => (
                <div key={rule.id} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                  {/* Header da regra */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className={`flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        logic === 'AND' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-japhub-gray-dark">
                        Regra {index + 1}
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveRule(rule.id)}
                      className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remover regra"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Configuração da regra */}
                  <div className="space-y-3">
                    {/* Campo de referência */}
                    <div>
                      <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5">
                        Quando este campo:
                      </label>
                      <select
                        value={rule.field}
                        onChange={(e) => handleUpdateRule(rule.id, 'field', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      >
                        {availableFields.map(f => (
                          <option key={f.id} value={f.id}>
                            {f.label} ({f.type})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Operador */}
                    <div>
                      <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5">
                        Operador:
                      </label>
                      <select
                        value={rule.operator}
                        onChange={(e) => handleUpdateRule(rule.id, 'operator', e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                      >
                        {getOperatorsByFieldType(rule.field).map(op => (
                          <option key={op} value={op}>
                            {getOperatorLabel(op)}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Valor - só mostra se o operador precisar */}
                    {needsValue(rule.operator) && (
                      <div>
                        <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5">
                          Valor:
                        </label>
                        <input
                          type="text"
                          value={rule.value}
                          onChange={(e) => handleUpdateRule(rule.id, 'value', e.target.value)}
                          placeholder="Digite o valor para comparação"
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        />
                      </div>
                    )}

                    {/* Preview da regra */}
                    <div className="mt-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
                      <div className="flex items-start space-x-2">
                        <Sparkles className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                        <div className="text-sm text-purple-800">
                          <span className="font-medium">Preview:</span> Mostrar quando{' '}
                          <span className="font-semibold">{getFieldLabel(rule.field)}</span>{' '}
                          {getOperatorLabel(rule.operator)}
                          {needsValue(rule.operator) && rule.value && (
                            <> "<span className="font-semibold">{rule.value}</span>"</>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-japhub-gray-light rounded-full flex items-center justify-center mx-auto mb-4">
                <GitBranch className="h-8 w-8 text-gray-400" />
              </div>
              <p className="text-japhub-gray-medium font-medium mb-2">Nenhuma regra condicional definida</p>
              <p className="text-sm text-japhub-gray-medium mb-4">
                Este campo será sempre visível no formulário
              </p>
              <button
                onClick={handleAddRule}
                className="inline-flex items-center space-x-2 px-4 py-2 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Adicionar Primeira Regra</span>
              </button>
            </div>
          )}

          {/* Botão adicionar mais regras */}
          {rules.length > 0 && rules.length < availableFields.length && (
            <button
              onClick={handleAddRule}
              className="w-full py-3 border-2 border-dashed border-gray-200 rounded-lg text-japhub-gray-medium hover:border-purple-400 hover:text-purple-600 hover:bg-purple-50 transition-all duration-200 flex items-center justify-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span className="font-medium">Adicionar Outra Regra</span>
            </button>
          )}

          {/* Aviso se não houver campos disponíveis */}
          {availableFields.length === 0 && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-yellow-800">
                  <p className="font-medium">Sem campos disponíveis</p>
                  <p className="mt-1">
                    Adicione mais campos ao formulário para criar regras condicionais
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
