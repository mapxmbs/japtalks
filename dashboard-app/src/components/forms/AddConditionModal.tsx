import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { X, Plus, Eye, EyeOff, GitBranch } from 'lucide-react';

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
  value?: string; // Para ações de set_value
}

export const AddConditionModal: React.FC<AddConditionModalProps> = ({
  isOpen,
  onClose,
  fields,
  onAddCondition,
  editingCondition
}) => {
  const [selectedConditionType, setSelectedConditionType] = useState<string>('show_hide_field');
  const [rules, setRules] = useState<ConditionRuleItem[]>([]);
  const [actions, setActions] = useState<ConditionAction[]>([]);
  const [logic, setLogic] = useState<'AND' | 'OR'>('AND');

  // Carregar dados da condição sendo editada
  React.useEffect(() => {
    if (editingCondition) {
      // Converter nomes únicos para IDs (se necessário) para o modal funcionar
      const convertedRules = editingCondition.rules.map(rule => {
        // Buscar campo por nome único ou ID
        const field = fields.find(f => f.name === rule.field) || fields.find(f => f.id === rule.field);
        return {
          ...rule,
          field: field?.id || rule.field // Usar ID para o select
        };
      });

      const convertedActions = editingCondition.actions.map(action => {
        // Buscar campo por nome único ou ID
        const field = fields.find(f => f.name === action.targetField) || fields.find(f => f.id === action.targetField);
        return {
          ...action,
          targetField: field?.id || action.targetField // Usar ID para o select
        };
      });

      setRules(convertedRules);
      setActions(convertedActions);
      setLogic(editingCondition.logic || 'AND');
      setSelectedConditionType('show_hide_field');
    } else {
      setRules([]);
      setActions([]);
      setLogic('AND');
      setSelectedConditionType('show_hide_field');
    }
  }, [editingCondition, isOpen, fields]);

  // Opções de tipos de condição
  const conditionTypes = [
    {
      id: 'show_hide_field',
      title: 'Exibir/Ocultar Campo',
      description: 'Mostrar ou esconder campos baseado em condições',
      icon: Eye,
      color: 'blue'
    },
    // Futuras opções podem ser adicionadas aqui
    // {
    //   id: 'set_field_value',
    //   title: 'Definir Valor do Campo',
    //   description: 'Preencher automaticamente campos baseado em condições',
    //   icon: Edit,
    //   color: 'green'
    // }
  ];

  // Operadores disponíveis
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

  // Ações disponíveis
  const actionTypes = [
    { value: 'show', label: 'Exibir campo', icon: Eye, color: 'green' },
    { value: 'hide', label: 'Ocultar campo', icon: EyeOff, color: 'red' },
    { value: 'set_value', label: 'Definir valor', icon: Plus, color: 'blue' },
    { value: 'clear_value', label: 'Limpar valor', icon: X, color: 'orange' }
  ];

  const handleAddRule = () => {
    const newRule: ConditionRuleItem = {
      id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      field: fields.length > 0 ? fields[0].id : '',
      operator: 'equals',
      value: ''
    };
    setRules([...rules, newRule]);
  };

  const handleUpdateRule = (ruleId: string, updates: Partial<ConditionRuleItem>) => {
    setRules(rules.map(rule => 
      rule.id === ruleId ? { ...rule, ...updates } : rule
    ));
  };

  const handleRemoveRule = (ruleId: string) => {
    setRules(rules.filter(rule => rule.id !== ruleId));
  };

  const handleAddAction = () => {
    const newAction: ConditionAction = {
      type: 'show',
      targetField: '',
      value: ''
    };
    setActions([...actions, newAction]);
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
    if (rules.length === 0) {
      alert('Adicione pelo menos uma regra');
      return;
    }

    if (actions.length === 0) {
      alert('Adicione pelo menos uma ação');
      return;
    }

    // Validar que todas as regras têm campo selecionado
    const invalidRules = rules.filter(r => !r.field);
    if (invalidRules.length > 0) {
      alert('Preencha todos os campos das regras');
      return;
    }

    // Validar que todas as ações têm campo alvo selecionado
    const invalidActions = actions.filter(a => !a.targetField);
    if (invalidActions.length > 0) {
      alert('Selecione os campos alvo para todas as ações');
      return;
    }

    // Converter IDs para nomes únicos (se existirem) para manter compatibilidade com backend
    // As condições do backend usam field.name (nome único), mas o modal trabalha com field.id
    const convertedRules = rules.map(rule => {
      const field = findFieldByIdentifier(rule.field);
      // Se o campo tem nome único, usar ele. Caso contrário, manter o ID
      return {
        ...rule,
        field: field?.name || field?.id || rule.field
      };
    });

    const convertedActions = actions.map(action => {
      const field = findFieldByIdentifier(action.targetField);
      // Se o campo tem nome único, usar ele. Caso contrário, manter o ID
      return {
        ...action,
        targetField: field?.name || field?.id || action.targetField
      };
    });

    const condition: ConditionRule = {
      id: editingCondition?.id || `condition_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      rules: convertedRules,
      logic: logic,
      actions: convertedActions,
      targetFields: convertedActions.map(a => a.targetField)
    };

    onAddCondition(condition);
    handleClose();
  };

  const handleClose = () => {
    setSelectedConditionType('');
    setRules([]);
    setActions([]);
    setLogic('AND');
    onClose();
  };

  const getFieldLabel = (fieldIdentifier: string) => {
    // Primeiro tentar buscar por ID
    let field = fields.find(f => f.id === fieldIdentifier);
    
    // Se não encontrar, tentar buscar por nome único (name)
    if (!field) {
      field = fields.find(f => f.name === fieldIdentifier);
    }
    
    return field ? field.label : fieldIdentifier;
  };

  const getOperatorLabel = (operator: string) => {
    const op = operators.find(o => o.value === operator);
    return op ? op.label : operator;
  };

  // Função para obter label do tipo de campo
  const getFieldTypeLabel = (fieldType: string) => {
    const typeLabels: { [key: string]: string } = {
      'text': 'Texto',
      'email': 'Email',
      'number': 'Número',
      'date': 'Data',
      'select': 'Seleção',
      'textarea': 'Texto Longo',
      'file': 'Arquivo',
      'signature': 'Assinatura',
      'table': 'Tabela',
      'checkbox': 'Caixa de Seleção',
      'radio': 'Múltipla Escolha',
      'rating': 'Avaliação',
      'url': 'URL',
      'phone': 'Telefone',
      'cep': 'CEP',
      'cpf': 'CPF',
      'cnpj': 'CNPJ'
    };
    return typeLabels[fieldType] || fieldType;
  };

  // Função para obter dica do input de valor
  const getValueInputHint = (fieldType: string) => {
    const hints: { [key: string]: string } = {
      'select': 'Selecione uma das opções disponíveis',
      'radio': 'Escolha uma das opções disponíveis',
      'checkbox': 'Selecione as opções desejadas',
      'date': 'Selecione uma data',
      'number': 'Digite um número',
      'rating': 'Digite a nota (ex: 1-5)',
      'email': 'Digite um endereço de email válido',
      'url': 'Digite uma URL válida',
      'phone': 'Digite o número de telefone',
      'cep': 'Digite o CEP (00000-000)',
      'cpf': 'Digite o CPF (000.000.000-00)',
      'cnpj': 'Digite o CNPJ (00.000.000/0000-00)',
      'textarea': 'Digite o texto desejado',
      'signature': 'Campo de assinatura (sempre vazio)',
      'file': 'Nome do arquivo enviado',
      'table': 'Valor da célula da tabela'
    };
    return hints[fieldType] || 'Digite o valor desejado';
  };

  // Função auxiliar para buscar campo por ID ou nome único
  const findFieldByIdentifier = (identifier: string) => {
    return fields.find(f => f.id === identifier) || fields.find(f => f.name === identifier);
  };

  // Função para renderizar o input de valor baseado no tipo de campo
  const renderValueInput = (rule: ConditionRuleItem) => {
    const selectedField = findFieldByIdentifier(rule.field);
    
    // Se não há campo selecionado ou operador não precisa de valor
    if (!selectedField || rule.operator === 'is_empty' || rule.operator === 'is_not_empty') {
      return (
        <input
          type="text"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="Digite o valor"
          disabled={rule.operator === 'is_empty' || rule.operator === 'is_not_empty'}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
        />
      );
    }

    // Para campos de seleção (select, radio, checkbox)
    if (selectedField.type === 'select' || selectedField.type === 'radio' || selectedField.type === 'checkbox') {
      return (
        <select
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Selecione uma opção</option>
          {selectedField.options?.map((option, index) => (
            <option key={index} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }

    // Para campos de data
    if (selectedField.type === 'date') {
      return (
        <input
          type="date"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos numéricos
    if (selectedField.type === 'number' || selectedField.type === 'rating') {
      return (
        <input
          type="number"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="Digite o número"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de email
    if (selectedField.type === 'email') {
      return (
        <input
          type="email"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="exemplo@email.com"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de URL
    if (selectedField.type === 'url') {
      return (
        <input
          type="url"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="https://exemplo.com"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de telefone
    if (selectedField.type === 'phone') {
      return (
        <input
          type="tel"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="(11) 99999-9999"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de CPF/CNPJ
    if (selectedField.type === 'cpf' || selectedField.type === 'cnpj') {
      return (
        <input
          type="text"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder={selectedField.type === 'cpf' ? '000.000.000-00' : '00.000.000/0000-00'}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de CEP
    if (selectedField.type === 'cep') {
      return (
        <input
          type="text"
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="00000-000"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      );
    }

    // Para campos de assinatura (sempre vazio)
    if (selectedField.type === 'signature') {
      return (
        <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm">
          Campo de assinatura (sempre vazio)
        </div>
      );
    }

    // Para campos de arquivo
    if (selectedField.type === 'file') {
      return (
        <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm">
          Campo de arquivo (nome do arquivo)
        </div>
      );
    }

    // Para campos de tabela
    if (selectedField.type === 'table') {
      return (
        <div className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 text-sm">
          Campo de tabela (valor da célula)
        </div>
      );
    }

    // Para campos de textarea
    if (selectedField.type === 'textarea') {
      return (
        <textarea
          value={rule.value}
          onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
          placeholder="Digite o texto"
          rows={2}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      );
    }

    // Padrão: input de texto
    return (
      <input
        type="text"
        value={rule.value}
        onChange={(e) => handleUpdateRule(rule.id, { value: e.target.value })}
        placeholder="Digite o valor"
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 via-blue-600 to-indigo-600 text-white p-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-black bg-opacity-10"></div>
          <div className="relative flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white bg-opacity-20 rounded-xl backdrop-blur-sm">
                <GitBranch className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Adicionar Condição</h2>
                <p className="text-purple-100 text-sm">Configure regras condicionais inteligentes para o formulário</p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-2.5 hover:bg-white hover:bg-opacity-20 rounded-xl transition-all duration-200 backdrop-blur-sm"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {/* Seleção do tipo de condição */}
          {!selectedConditionType && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Escolha o tipo de condição:</h3>
              <div className="grid grid-cols-1 gap-4">
                {conditionTypes.map((type) => {
                  const IconComponent = type.icon;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setSelectedConditionType(type.id)}
                      className="p-4 border-2 border-gray-200 rounded-xl hover:border-purple-300 hover:shadow-md transition-all duration-200 text-left"
                    >
                      <div className="flex items-start space-x-4">
                        <div className={`p-3 rounded-lg bg-${type.color}-100`}>
                          <IconComponent className={`h-6 w-6 text-${type.color}-600`} />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-lg font-semibold text-gray-900">{type.title}</h4>
                          <p className="text-gray-600 mt-1">{type.description}</p>
                        </div>
                        <div className="text-purple-600">
                          <Plus className="h-5 w-5" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Configuração da condição */}
          {selectedConditionType && (
            <div className="space-y-6">
              {/* Regras (SE) */}
              <div className="bg-white border-2 border-blue-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center font-bold">
                      SE
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Condições</h3>
                  </div>
                  <button
                    onClick={handleAddRule}
                    className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar Regra</span>
                  </button>
                </div>

                {rules.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <GitBranch className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhuma regra adicionada</p>
                    <p className="text-sm">Clique em "Adicionar Regra" para começar</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {rules.map((rule, index) => (
                      <div key={rule.id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <span className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                              {index + 1}
                            </span>
                            <span className="text-sm font-medium text-gray-700">Regra {index + 1}</span>
                          </div>
                          {rules.length > 1 && (
                            <button
                              onClick={() => handleRemoveRule(rule.id)}
                              className="text-red-500 hover:text-red-700 transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          {/* Campo */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Campo</label>
                            <select
                              value={rule.field}
                              onChange={(e) => handleUpdateRule(rule.id, { field: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                              <option value="">Selecione um campo</option>
                              {fields.map(field => (
                                <option key={field.id} value={field.id}>
                                  {field.label} ({field.type})
                                </option>
                              ))}
                            </select>
                            {rule.field && (() => {
                              const field = fields.find(f => f.id === rule.field) || fields.find(f => f.name === rule.field);
                              return field ? (
                                <div className="mt-1 text-xs text-gray-500">
                                  {getFieldLabel(rule.field)} - {field.type}
                                </div>
                              ) : null;
                            })()}
                          </div>

                          {/* Operador */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                            <select
                              value={rule.operator}
                              onChange={(e) => handleUpdateRule(rule.id, { operator: e.target.value })}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {operators.map(op => (
                                <option key={op.value} value={op.value}>
                                  {op.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Valor */}
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Valor
                              {rule.field && (() => {
                                const field = findFieldByIdentifier(rule.field);
                                return field?.type ? (
                                  <span className="ml-2 text-xs text-blue-600 font-normal">
                                    ({getFieldTypeLabel(field.type)})
                                  </span>
                                ) : null;
                              })()}
                            </label>
                            {renderValueInput(rule)}
                            {rule.field && (() => {
                              const field = findFieldByIdentifier(rule.field);
                              return field?.type ? (
                                <div className="mt-1 text-xs text-gray-500">
                                  {getValueInputHint(field.type)}
                                </div>
                              ) : null;
                            })()}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Lógica de combinação */}
                    {rules.length > 1 && (
                      <div className="flex items-center justify-center space-x-4">
                        <span className="text-sm text-gray-600">Combinar regras com:</span>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setLogic('AND')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              logic === 'AND'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                          >
                            E (AND)
                          </button>
                          <button
                            onClick={() => setLogic('OR')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              logic === 'OR'
                                ? 'bg-yellow-600 text-white'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }`}
                          >
                            OU (OR)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Ações (FAZER) */}
              <div className="bg-white border-2 border-green-200 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-green-600 text-white rounded-lg flex items-center justify-center font-bold">
                      FAZER
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Ações</h3>
                  </div>
                  <button
                    onClick={handleAddAction}
                    className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar Ação</span>
                  </button>
                </div>

                {actions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <GitBranch className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                    <p>Nenhuma ação adicionada</p>
                    <p className="text-sm">Clique em "Adicionar Ação" para começar</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {actions.map((action, index) => {
                      const ActionIcon = actionTypes.find(t => t.value === action.type)?.icon || Eye;
                      return (
                        <div key={index} className="bg-gray-50 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-bold">
                                {index + 1}
                              </div>
                              <span className="text-sm font-medium text-gray-700">Ação {index + 1}</span>
                            </div>
                            {actions.length > 1 && (
                              <button
                                onClick={() => handleRemoveAction(index)}
                                className="text-red-500 hover:text-red-700 transition-colors"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Tipo de ação */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Ação</label>
                              <select
                                value={action.type}
                                onChange={(e) => handleUpdateAction(index, { type: e.target.value as any })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
                              >
                                {actionTypes.map(type => (
                                  <option key={type.value} value={type.value}>
                                    {type.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Campo alvo */}
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Campo</label>
                              <select
                                value={action.targetField}
                                onChange={(e) => handleUpdateAction(index, { targetField: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
                              >
                                <option value="">Selecione um campo</option>
                                {fields.map(field => (
                                  <option key={field.id} value={field.id}>
                                    {field.label} ({field.type})
                                  </option>
                                ))}
                              </select>
                              {action.targetField && (() => {
                                const field = findFieldByIdentifier(action.targetField);
                                return field ? (
                                  <div className="mt-1 text-xs text-gray-500">
                                    {getFieldLabel(action.targetField)} - {field.type}
                                  </div>
                                ) : null;
                              })()}
                            </div>

                            {/* Valor (apenas para set_value) */}
                            {action.type === 'set_value' && (
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Valor</label>
                                <input
                                  type="text"
                                  value={action.value || ''}
                                  onChange={(e) => handleUpdateAction(index, { value: e.target.value })}
                                  placeholder="Digite o valor"
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Preview da lógica */}
        {rules.length > 0 && actions.length > 0 && (
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-t border-gray-200 px-6 py-4">
            <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
              <GitBranch className="h-4 w-4 mr-2 text-purple-600" />
              Preview da Lógica
            </h4>
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="text-sm text-gray-700">
                <span className="font-medium">SE</span> {rules.map((rule, index) => (
                  <span key={rule.id}>
                    {index > 0 && <span className="mx-2 font-bold text-purple-600">{logic}</span>}
                    <span className="font-medium">{getFieldLabel(rule.field)}</span> {getOperatorLabel(rule.operator)}
                    {rule.value && rule.operator !== 'is_empty' && rule.operator !== 'is_not_empty' && (
                      <span className="text-purple-600"> "{rule.value}"</span>
                    )}
                  </span>
                ))}
                <br />
                <span className="font-medium text-green-600">FAZER</span> {actions.map((action, index) => {
                  const actionType = actionTypes.find(t => t.value === action.type);
                  return (
                    <span key={index}>
                      {index > 0 && <span className="mx-2 text-gray-400">•</span>}
                      <span className="font-medium">{actionType?.label}</span> <span className="text-green-600">{getFieldLabel(action.targetField)}</span>
                      {action.type === 'set_value' && action.value && (
                        <span className="text-blue-600"> = "{action.value}"</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 flex items-center justify-between">
          <div className="text-sm text-gray-500">
            {rules.length > 0 && actions.length > 0 ? (
              <span className="text-green-600 font-medium">✓ Condição pronta para salvar</span>
            ) : (
              <span>Configure pelo menos uma regra e uma ação</span>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={rules.length === 0 || actions.length === 0}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              Salvar Condição
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
