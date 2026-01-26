import React, { useState } from 'react';
import { FormField } from '../../types/form';
import { 
  X, 
  Plus, 
  Trash2, 
  ChevronDown,
  Type, 
  Settings, 
  Info,
  Tag,
  Lock,
  Unlock,
  Hash,
  Calendar,
  Mail,
  FileText,
  CheckSquare,
  Circle,
  Upload,
  PenTool,
  Grid3X3,
  List,
  Copy
} from 'lucide-react';

interface FieldPropertiesProps {
  field: FormField | null;
  allFields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
  onDuplicateField?: (fieldId: string) => void;
}

interface CollapsibleSectionProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  defaultOpen?: boolean;
  color?: string;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
  color = 'blue'
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const colorClasses = {
    blue: {
      header: 'text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100',
      icon: 'text-blue-600',
      content: 'bg-blue-25 border-blue-100'
    },
    green: {
      header: 'text-green-700 bg-green-50 border-green-200 hover:bg-green-100',
      icon: 'text-green-600',
      content: 'bg-green-25 border-green-100'
    },
    orange: {
      header: 'text-orange-700 bg-orange-50 border-orange-200 hover:bg-orange-100',
      icon: 'text-orange-600',
      content: 'bg-orange-25 border-orange-100'
    },
    purple: {
      header: 'text-purple-700 bg-purple-50 border-purple-200 hover:bg-purple-100',
      icon: 'text-purple-600',
      content: 'bg-purple-25 border-purple-100'
    }
  };

  const colors = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-200">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-4 py-3 flex items-center justify-between transition-all duration-200 ${colors.header}`}
      >
        <div className="flex items-center space-x-3">
          <div className={`p-1 rounded-md ${colors.icon} bg-white/50`}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-sm font-semibold">{title}</span>
        </div>
        <div className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`}>
          <ChevronDown className="h-4 w-4" />
        </div>
      </button>
      <div className={`transition-all duration-300 ease-in-out ${
        isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
      }`}>
        <div className={`p-4 bg-white border-t ${colors.content}`}>
          {children}
        </div>
      </div>
    </div>
  );
};

// PropertyField component removido - não mais necessário

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'h-4 w-7',
    md: 'h-5 w-9',
    lg: 'h-6 w-11'
  };

  const thumbSizeClasses = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5'
  };

  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className={`
        relative inline-flex items-center rounded-full transition-all duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        ${sizeClasses[size]}
        ${checked ? 'bg-blue-600 shadow-lg' : 'bg-gray-200 hover:bg-gray-300'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-105'}
      `}
    >
      <span
        className={`
          inline-block rounded-full bg-white shadow-md transform transition-all duration-300 ease-in-out
          ${thumbSizeClasses[size]}
          ${checked ? 'translate-x-4' : 'translate-x-0.5'}
          ${checked ? 'scale-110' : 'scale-100'}
        `}
      />
    </button>
  );
};

interface FieldIconProps {
  type: string;
  className?: string;
}

const FieldIcon: React.FC<FieldIconProps> = ({ type, className = "h-5 w-5" }) => {
  const iconMap = {
    text: Type,
    email: Mail,
    number: Hash,
    date: Calendar,
    textarea: FileText,
    select: List,
    checkbox: CheckSquare,
    radio: Circle,
    file: Upload,
    signature: PenTool,
    table: Grid3X3
  };

  const IconComponent = iconMap[type as keyof typeof iconMap] || Type;
  return <IconComponent className={className} />;
};

export const FieldProperties: React.FC<FieldPropertiesProps> = ({
  field,
  allFields,
  onUpdateField,
  onDuplicateField,
}) => {
  if (!field) {
    return (
      <div className="p-8 text-center text-gray-500">
        <div className="h-16 w-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
          <X className="h-8 w-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-700 mb-2">Nenhum campo selecionado</h3>
        <p className="text-sm text-gray-500 leading-relaxed">Selecione um campo para editar suas propriedades</p>
      </div>
    );
  }

  // Função para gerar nome único a partir do label
  const generateUniqueName = (label: string): string => {
    if (!label) return '';
    
    // Normalizar: remover acentos, converter para minúsculas, substituir espaços por underscore
    const normalized = label
      .toLowerCase()
      .normalize('NFD') // Decompor caracteres acentuados
      .replace(/[\u0300-\u036f]/g, '') // Remover diacríticos (acentos)
      .replace(/[^a-z0-9]+/g, '_') // Substituir caracteres não alfanuméricos por underscore
      .replace(/^_+|_+$/g, '') // Remover underscores no início/fim
      .substring(0, 50); // Limitar tamanho
    
    // Garantir que seja único
    let uniqueName = normalized;
    let counter = 1;
    while (allFields.some(f => f.id !== field.id && f.name === uniqueName)) {
      uniqueName = `${normalized}_${counter}`;
      counter++;
    }
    
    return uniqueName;
  };

  // Verificar se o nome único atual corresponde ao que seria gerado automaticamente do label
  const isNameAutoGenerated = (): boolean => {
    if (!field.name || !field.label) return false;
    const autoName = generateUniqueName(field.label);
    return field.name === autoName;
  };

  const handleUpdate = (updates: Partial<FormField>) => {
    // Se o label foi alterado e o nome único foi gerado automaticamente (não editado manualmente),
    // atualizar o nome único automaticamente
    if (updates.label !== undefined) {
      const wasAutoGenerated = isNameAutoGenerated();
      if (wasAutoGenerated || !field.name) {
        const autoName = generateUniqueName(updates.label);
        if (autoName) {
          updates.name = autoName;
        }
      }
    }
    
    onUpdateField(field.id, updates);
  };

  // Verificar se o nome único já está em uso por outro campo
  const isNameUnique = (name: string): boolean => {
    if (!name) return true; // Nome vazio é permitido
    return !allFields.some(f => f.id !== field.id && f.name === name);
  };

  const handleAddOption = () => {
    const newOption = prompt('Nova opção:');
    if (newOption) {
      const currentOptions = field.options || [];
      handleUpdate({ options: [...currentOptions, newOption] });
    }
  };

  const handleRemoveOption = (index: number) => {
    const currentOptions = field.options || [];
    const newOptions = currentOptions.filter((_, i) => i !== index);
    handleUpdate({ options: newOptions });
  };

  const handleUpdateOption = (index: number, value: string) => {
    const currentOptions = field.options || [];
    const newOptions = [...currentOptions];
    newOptions[index] = value;
    handleUpdate({ options: newOptions });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll">
        <div className="p-6">
          {/* Cabeçalho com botão de duplicar */}
          <div className="mb-6">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center shadow-sm">
                <FieldIcon type={field.type} className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900">
                  Propriedades do Campo
                </h3>
                <p className="text-xs text-gray-600 capitalize font-medium">
                  {field.type}
                </p>
              </div>
            </div>
            {onDuplicateField && (
              <button
                onClick={() => onDuplicateField(field.id)}
                className="px-3 py-2 bg-white text-blue-600 text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors flex items-center space-x-2 shadow-sm border border-blue-200"
                title="Duplicar este campo"
              >
                <Copy className="h-4 w-4" />
                <span>Duplicar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Seção Essencial - Sempre Aberta */}
        <CollapsibleSection
          title="Propriedades Essenciais"
          icon={Tag}
          color="blue"
          defaultOpen={true}
        >
          <div className="space-y-4">
            {/* Label */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-800">
                Label do Campo <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={field.label}
                onChange={(e) => handleUpdate({ label: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Nome do campo"
              />
            </div>

            {/* Nome Único */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span>Nome Único</span>
                  <div className="relative group">
                    <Info className="h-4 w-4 text-gray-400 cursor-help" />
                    <div className="absolute left-0 bottom-full mb-2 w-64 p-2 bg-gray-900 text-white text-xs rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10 shadow-lg">
                      Este pode ser usado para popular campos a partir de uma URL e passar dados para outro formulário automaticamente. Não pode incluir espaços. Gerado automaticamente a partir do label.
                    </div>
                  </div>
                </div>
                {isNameAutoGenerated() && (
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-md font-medium">
                    Auto
                  </span>
                )}
              </label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 font-mono text-sm">
                  {'{'}
                </div>
                <input
                  type="text"
                  value={field.name || ''}
                  onChange={(e) => {
                    // Remover espaços e caracteres especiais, apenas permitir letras, números e underscore
                    const sanitized = e.target.value
                      .replace(/\s+/g, '_') // Substituir espaços por underscore
                      .replace(/[^a-zA-Z0-9_]/g, '') // Remover caracteres especiais
                      .toLowerCase(); // Converter para minúsculas
                    
                    // Verificar se o nome é único antes de atualizar
                    if (isNameUnique(sanitized) || sanitized === field.name) {
                      handleUpdate({ name: sanitized });
                    }
                  }}
                  className={`w-full pl-8 pr-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-all font-mono text-sm ${
                    field.name && !isNameUnique(field.name)
                      ? 'border-red-300 focus:ring-red-500 bg-red-50'
                      : 'border-gray-300 focus:ring-blue-500 focus:border-transparent'
                  }`}
                  placeholder="nome_do_campo"
                />
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 font-mono text-sm">
                  {'}'}
                </div>
              </div>
              {field.name && !isNameUnique(field.name) && (
                <p className="text-xs text-red-600 flex items-center space-x-1">
                  <span>⚠️</span>
                  <span>Este nome já está em uso por outro campo</span>
                </p>
              )}
              {(!field.name || isNameUnique(field.name)) && (
                <p className="text-xs text-gray-500">
                  Usado para identificar o campo nas submissões e integrações
                </p>
              )}
            </div>

            {/* Placeholder */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-800">
                Placeholder
              </label>
              <input
                type="text"
                value={field.placeholder || ''}
                onChange={(e) => handleUpdate({ placeholder: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Digite aqui..."
              />
            </div>

            {/* Campo Obrigatório */}
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center space-x-3">
                <Switch
                  checked={field.required}
                  onChange={(checked) => handleUpdate({ required: checked })}
                />
                <div>
                  <span className="text-sm font-semibold text-gray-800 block">
                    Campo Obrigatório
                  </span>
                  <span className="text-xs text-gray-500">
                    Usuário deve preencher este campo
                  </span>
                </div>
              </div>
              {field.required ? (
                <div className="flex items-center space-x-1 text-red-600 bg-red-50 px-2 py-1 rounded-md">
                  <Lock className="h-3 w-3" />
                  <span className="text-xs font-medium">Obrigatório</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                  <Unlock className="h-3 w-3" />
                  <span className="text-xs font-medium">Opcional</span>
                </div>
              )}
            </div>

            {/* Texto de Ajuda */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-800">
                Texto de Ajuda
              </label>
              <input
                type="text"
                value={field.properties?.helpText || ''}
                onChange={(e) => handleUpdate({ 
                  properties: { 
                    ...field.properties, 
                    helpText: e.target.value 
                  } 
                })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Texto explicativo para o usuário"
              />
              <p className="text-xs text-gray-500">
                Aparece abaixo do campo para orientar o usuário
              </p>
            </div>
          </div>
        </CollapsibleSection>

        {/* Seção de Opções - Apenas para Select, Radio e Checkbox */}
        {(field.type === 'select' || field.type === 'checkbox' || field.type === 'radio') && (
          <CollapsibleSection
            title="Opções de Escolha"
            icon={List}
            color="green"
            defaultOpen={true}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-600">
                  Adicione as opções que o usuário poderá escolher
                </span>
                <button
                  onClick={handleAddOption}
                  className="px-3 py-1.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-1 shadow-sm"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>
              
              <div className="space-y-2">
                {(field.options || []).map((option, index) => (
                  <div key={index} className="flex items-center space-x-2 group">
                    <div className="flex-shrink-0 w-6 h-6 bg-green-100 rounded-full flex items-center justify-center text-xs font-semibold text-green-700">
                      {index + 1}
                    </div>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleUpdateOption(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                      placeholder={`Opção ${index + 1}`}
                    />
                    <button
                      onClick={() => handleRemoveOption(index)}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors opacity-0 group-hover:opacity-100"
                      title="Remover opção"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                
                {(!field.options || field.options.length === 0) && (
                  <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg bg-gray-50">
                    <List className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600 font-medium mb-1">
                      Nenhuma opção adicionada
                    </p>
                    <p className="text-xs text-gray-500">
                      Clique em "Adicionar" para criar opções
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CollapsibleSection>
        )}

        {/* Seção de Opções Específicas - Fechada por padrão */}
        {(field.type === 'number' || field.type === 'textarea' || field.type === 'file') && (
          <CollapsibleSection
            title="Opções Específicas"
            icon={Settings}
            color="orange"
            defaultOpen={false}
          >
            <div className="space-y-4">
              {/* Number - Apenas o essencial */}
              {field.type === 'number' && (
                <>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-800">
                      Prefixo (Opcional)
                    </label>
                    <input
                      type="text"
                      value={field.properties?.prefix || ''}
                      onChange={(e) => handleUpdate({ 
                        properties: { 
                          ...field.properties, 
                          prefix: e.target.value 
                        } 
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                      placeholder="R$"
                    />
                    <p className="text-xs text-gray-500">
                      Texto que aparece antes do número (Ex: R$, US$)
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-800">
                      Sufixo (Opcional)
                    </label>
                    <input
                      type="text"
                      value={field.properties?.suffix || ''}
                      onChange={(e) => handleUpdate({ 
                        properties: { 
                          ...field.properties, 
                          suffix: e.target.value 
                        } 
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                      placeholder="kg"
                    />
                    <p className="text-xs text-gray-500">
                      Texto que aparece depois do número (Ex: kg, m², anos)
                    </p>
                  </div>
                </>
              )}

              {/* Textarea - Apenas linhas */}
              {field.type === 'textarea' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-800">
                    Número de Linhas
                  </label>
                  <input
                    type="number"
                    value={field.properties?.rows || 3}
                    onChange={(e) => handleUpdate({ 
                      properties: { 
                        ...field.properties, 
                        rows: parseInt(e.target.value) || 3 
                      } 
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    min="1"
                    max="10"
                  />
                  <p className="text-xs text-gray-500">
                    Altura inicial do campo (entre 1 e 10 linhas)
                  </p>
                </div>
              )}

              {/* File - Apenas tipos aceitos */}
              {field.type === 'file' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-800">
                    Tipos de Arquivo Aceitos
                  </label>
                  <input
                    type="text"
                    value={field.properties?.accept || ''}
                    onChange={(e) => handleUpdate({ 
                      properties: { 
                        ...field.properties, 
                        accept: e.target.value 
                      } 
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all"
                    placeholder="image/*, .pdf, .doc"
                  />
                  <p className="text-xs text-gray-500">
                    Exemplo: image/* (todas as imagens), .pdf, .doc, .docx
                  </p>
                </div>
              )}
            </div>
          </CollapsibleSection>
        )}

          </div>
        </div>
      </div>
    </div>
  );
};
