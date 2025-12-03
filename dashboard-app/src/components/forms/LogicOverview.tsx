import React, { useState, useMemo } from 'react';
import { FormField } from '../../types/form';
import { AddConditionModal } from './AddConditionModal';
import { 
  GitBranch, 
  AlertTriangle, 
  CheckCircle, 
  Eye, 
  EyeOff,
  Search,
  Filter,
  Sparkles,
  X,
  Plus
} from 'lucide-react';

interface LogicOverviewProps {
  fields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
}

export const LogicOverview: React.FC<LogicOverviewProps> = ({ fields, onUpdateField }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showOnlyConditional, setShowOnlyConditional] = useState(false);
  const [showAddConditionModal, setShowAddConditionModal] = useState(false);

  // Campos com lógica condicional
  const fieldsWithLogic = useMemo(() => {
    return fields.filter(f => f.conditional && (
      (f.conditional.rules && f.conditional.rules.length > 0) ||
      f.conditional.field
    ));
  }, [fields]);

  // Campos filtrados
  const filteredFields = useMemo(() => {
    let result = showOnlyConditional ? fieldsWithLogic : fields;
    
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(f => 
        f.label.toLowerCase().includes(term) ||
        f.type.toLowerCase().includes(term)
      );
    }
    
    return result;
  }, [fields, fieldsWithLogic, showOnlyConditional, searchTerm]);

  // Estatísticas
  const stats = useMemo(() => {
    const totalRules = fieldsWithLogic.reduce((sum, field) => {
      if (field.conditional?.rules) {
        return sum + field.conditional.rules.length;
      } else if (field.conditional?.field) {
        return sum + 1;
      }
      return sum;
    }, 0);

    return {
      totalFields: fields.length,
      fieldsWithLogic: fieldsWithLogic.length,
      totalRules: totalRules
    };
  }, [fields, fieldsWithLogic]);

  const handleAddCondition = (condition: any) => {
    // Aplicar a lógica condicional aos campos alvo das ações
    condition.actions.forEach((action: any) => {
      const targetField = fields.find(f => f.id === action.targetField);
      
      if (targetField) {
        // Criar uma nova lógica condicional para o campo alvo
        const newConditional = {
          rules: condition.rules,
          logic: condition.logic,
          actions: [action] // Cada campo alvo recebe apenas sua ação específica
        };

        onUpdateField(targetField.id, {
          conditional: newConditional
        });
      }
    });
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header super compacto */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <GitBranch className="h-5 w-5 text-purple-600" />
            <h2 className="text-lg font-bold text-gray-900">Lógica Condicional</h2>
          </div>

          {/* Estatísticas e botão adicionar */}
          <div className="flex items-center space-x-3">
            {/* Estatísticas compactas */}
            <div className="flex items-center space-x-3 text-xs">
              <div className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-blue-50 border border-blue-200 rounded-md">
                <Eye className="h-3.5 w-3.5 text-blue-600" />
                <span className="text-blue-700 font-semibold">{stats.totalFields} Campos</span>
              </div>
              
              <div className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-purple-50 border border-purple-200 rounded-md">
                <GitBranch className="h-3.5 w-3.5 text-purple-600" />
                <span className="text-purple-700 font-semibold">{stats.fieldsWithLogic} Com Lógica</span>
              </div>
              
              <div className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-green-50 border border-green-200 rounded-md">
                <Sparkles className="h-3.5 w-3.5 text-green-600" />
                <span className="text-green-700 font-semibold">{stats.totalRules} Regras</span>
              </div>
            </div>

            {/* Botão Adicionar Condição */}
            <button
              onClick={() => setShowAddConditionModal(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar Condição</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filtros compactos */}
      <div className="bg-white border-b border-gray-200 px-6 py-2 flex-shrink-0">
        <div className="flex items-center space-x-3">
          {/* Busca */}
          <div className="flex-1 relative">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar campos..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
            />
          </div>

          {/* Toggle apenas com lógica */}
          <button
            onClick={() => setShowOnlyConditional(!showOnlyConditional)}
            className={`px-3 py-1.5 text-sm rounded-lg font-medium transition-all duration-200 flex items-center space-x-1.5 ${
              showOnlyConditional
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Apenas com Lógica</span>
          </button>
        </div>
      </div>

      {/* Lista de campos - ocupa todo espaço restante */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll">
        <div className="p-4">
          {fields.length === 0 ? (
            <div className="text-center py-16">
              <GitBranch className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-600 mb-2">Nenhum campo no formulário</p>
              <p className="text-sm text-gray-500">Vá para a aba "Construir" para adicionar campos</p>
            </div>
          ) : filteredFields.length === 0 ? (
            <div className="text-center py-16">
              <EyeOff className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-500">Nenhum campo encontrado</p>
              <p className="text-sm text-gray-400 mt-1">Tente ajustar os filtros de busca</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredFields.map((field) => {
                const hasLogic = field.conditional && (
                  (field.conditional.rules && field.conditional.rules.length > 0) ||
                  field.conditional.field
                );

                return (
                  <div
                    key={field.id}
                    className={`bg-white border-2 rounded-lg transition-all duration-200 ${
                      hasLogic
                        ? 'border-purple-200 hover:border-purple-300 hover:shadow-md'
                        : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                    }`}
                  >
                    <div className="px-4 py-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-2.5 flex-1 min-w-0">
                          {hasLogic ? (
                            <div className="p-1.5 bg-purple-100 rounded-lg flex-shrink-0">
                              <GitBranch className="h-4 w-4 text-purple-600" />
                            </div>
                          ) : (
                            <div className="p-1.5 bg-gray-100 rounded-lg flex-shrink-0">
                              <EyeOff className="h-4 w-4 text-gray-400" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <h3 className="text-sm font-semibold text-gray-900 truncate">{field.label}</h3>
                              <span className="text-xs text-gray-500 capitalize flex-shrink-0">{field.type}</span>
                              {field.required && (
                                <span className="px-1.5 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded flex-shrink-0">
                                  Obrigatório
                                </span>
                              )}
                            </div>
                            
                            {/* Preview compacto das regras */}
                            {hasLogic && field.conditional && (
                              <div className="mt-1.5">
                                {field.conditional.rules && field.conditional.rules.length > 0 ? (
                                  <div className="text-xs text-gray-600">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-medium">
                                      {field.conditional.rules.length} regra(s) · {field.conditional.logic || 'AND'}
                                    </span>
                                    {field.conditional.actions && field.conditional.actions.length > 0 && (
                                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full bg-green-100 text-green-700 font-medium">
                                        {field.conditional.actions.length} ação(ões)
                                      </span>
                                    )}
                                  </div>
                                ) : field.conditional.field && (
                                  <div className="text-xs text-gray-600">
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-medium">
                                      1 regra (legado)
                                    </span>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status badge e ações */}
                        <div className="flex-shrink-0 ml-3 flex items-center space-x-2">
                          {hasLogic ? (
                            <div className="flex items-center space-x-1 px-2 py-1 bg-purple-100 text-purple-700 rounded-md text-xs font-medium">
                              <CheckCircle className="h-3 w-3" />
                              <span>Ativa</span>
                            </div>
                          ) : (
                            <div className="flex items-center space-x-1 px-2 py-1 bg-gray-100 text-gray-500 rounded-md text-xs font-medium">
                              <Eye className="h-3 w-3" />
                              <span>Sempre</span>
                            </div>
                          )}
                          
                          {hasLogic && (
                            <button
                              onClick={() => {
                                // Por enquanto, apenas remove a lógica condicional
                                onUpdateField(field.id, { conditional: undefined });
                              }}
                              className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                              title="Remover lógica condicional"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Adicionar Condição */}
      <AddConditionModal
        isOpen={showAddConditionModal}
        onClose={() => setShowAddConditionModal(false)}
        fields={fields}
        onAddCondition={handleAddCondition}
      />
    </div>
  );
};
