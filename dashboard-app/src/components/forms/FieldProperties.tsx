import React, { useState, useRef } from 'react';
import { FormField, FormHeaderStyle } from '../../types/form';
import { filesApi } from '../../services/filesApi';
import toast from 'react-hot-toast';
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
  Loader2,
  PenTool,
  Grid3X3,
  List,
  Copy,
  Star,
  Link,
  Phone,
  MapPin,
  CreditCard,
  Building2,
  Repeat,
  GripVertical,
  LayoutList,
  Image
} from 'lucide-react';
import { RepeaterSubField } from '../../types/form';

interface FieldPropertiesProps {
  field: FormField | null;
  allFields: FormField[];
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
  onDuplicateField?: (fieldId: string) => void;
  onClose?: () => void;
}

interface CollapsibleSectionProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-zinc-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2.5 flex items-center justify-between bg-japhub-gray-light hover:bg-japhub-gray-light transition-colors"
      >
        <div className="flex items-center gap-2">
          <Icon className="h-3.5 w-3.5 text-japhub-gray-medium" />
          <span className="text-sm font-semibold text-japhub-text">{title}</span>
        </div>
        <ChevronDown className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
          isOpen ? 'rotate-180' : 'rotate-0'
        }`} />
      </button>
      <div className={`transition-all duration-200 ease-in-out ${
        isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
      }`}>
        <div className="p-3 bg-white border-t border-zinc-100">
          {children}
        </div>
      </div>
    </div>
  );
};

interface FieldIconProps {
  type: string;
  className?: string;
}

const FieldIcon: React.FC<FieldIconProps> = ({ type, className = "h-4 w-4" }) => {
  const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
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
    table: Grid3X3,
    rating: Star,
    url: Link,
    phone: Phone,
    cep: MapPin,
    cpf: CreditCard,
    cnpj: Building2,
    repeater: Repeat,
    header: LayoutList,
    display_image: Image,
  };

  const IconComponent = iconMap[type] || Type;
  return <IconComponent className={className} />;
};

const fieldTypeLabels: Record<string, string> = {
  text: 'Texto',
  email: 'E-mail',
  number: 'Número',
  date: 'Data',
  time: 'Horário',
  datetime: 'Data e Hora',
  textarea: 'Texto Longo',
  select: 'Dropdown',
  checkbox: 'Checkbox',
  radio: 'Rádio',
  file: 'Arquivo',
  signature: 'Assinatura',
  table: 'Tabela',
  rating: 'Avaliação',
  url: 'URL',
  phone: 'Telefone',
  cep: 'CEP',
  cpf: 'CPF',
  cnpj: 'CNPJ',
  geolocation: 'Localização',
  address: 'Endereço',
  repeater: 'Repetidor',
  header: 'Cabeçalho',
  display_image: 'Imagem de orientação',
};

const DisplayImageFieldProperties: React.FC<{
  field: FormField;
  handleUpdate: (updates: Partial<FormField>) => void;
}> = ({ field, handleUpdate }) => {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearImage = () => {
    handleUpdate({
      properties: {
        ...field.properties,
        imageFileId: undefined,
        imageUrl: '',
      },
    });
    toast.success('Imagem removida');
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem (PNG, JPG, etc.)');
      return;
    }
    setUploading(true);
    try {
      const data = await filesApi.uploadFile(file);
      handleUpdate({
        properties: {
          ...field.properties,
          imageFileId: data.id,
          imageUrl: '',
        },
      });
      toast.success('Imagem enviada. Ela aparecerá no formulário público após salvar.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha no upload';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-[11px] font-medium text-japhub-gray-medium mb-1.5">
          Imagem enviada
        </label>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={onFileChange}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-japhub-gray-dark text-white hover:bg-japhub-black disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {uploading ? 'Enviando...' : field.properties?.imageFileId ? 'Trocar imagem' : 'Enviar imagem'}
          </button>
          {(field.properties?.imageFileId || (field.properties?.imageUrl || '').trim()) && (
            <button
              type="button"
              onClick={clearImage}
              disabled={uploading}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium border border-gray-200 text-japhub-text hover:bg-gray-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover
            </button>
          )}
        </div>
        {field.properties?.imageFileId ? (
          <p className="text-[10px] text-japhub-gray-medium mt-1.5">
            ID do arquivo: <span className="font-mono">{field.properties.imageFileId.slice(0, 8)}…</span> — exibida no formulário público via link seguro.
          </p>
        ) : (
          <p className="text-[10px] text-japhub-gray-medium mt-1.5 leading-relaxed">
            Envie um arquivo do seu computador (recomendado). Ou use um link externo abaixo.
          </p>
        )}
      </div>

      <div>
        <label className="block text-[11px] font-medium text-japhub-gray-medium mb-1">
          URL da imagem (opcional)
        </label>
        <input
          type="url"
          value={field.properties?.imageUrl || ''}
          onChange={(e) =>
            handleUpdate({
              properties: {
                ...field.properties,
                imageUrl: e.target.value,
                ...(e.target.value.trim() ? { imageFileId: undefined } : {}),
              },
            })
          }
          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500 font-mono text-xs"
          placeholder="https://… (se não usar upload)"
        />
        <p className="text-[10px] text-japhub-gray-medium mt-1 leading-relaxed">
          Se preencher a URL, o upload acima é ignorado. Use HTTPS ou caminho /… no mesmo site.
        </p>
      </div>

      <div>
        <label className="block text-[11px] font-medium text-japhub-gray-medium mb-1">
          Texto alternativo (acessibilidade)
        </label>
        <input
          type="text"
          value={field.properties?.imageAlt || ''}
          onChange={(e) =>
            handleUpdate({
              properties: { ...field.properties, imageAlt: e.target.value },
            })
          }
          className="w-full px-2.5 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-500"
          placeholder="Descreva a imagem para leitores de tela"
        />
      </div>
    </div>
  );
};

export const FieldProperties: React.FC<FieldPropertiesProps> = ({
  field,
  allFields,
  onUpdateField,
  onDuplicateField,
  onClose,
}) => {
  if (!field) {
    return null;
  }

  // Função para gerar nome único a partir do label
  const generateUniqueName = (label: string): string => {
    if (!label) return '';
    
    const normalized = label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .substring(0, 50);
    
    let uniqueName = normalized;
    let counter = 1;
    while (allFields.some(f => f.id !== field.id && f.name === uniqueName)) {
      uniqueName = `${normalized}_${counter}`;
      counter++;
    }
    
    return uniqueName;
  };

  const isNameAutoGenerated = (): boolean => {
    if (!field.name || !field.label) return false;
    const autoName = generateUniqueName(field.label);
    return field.name === autoName;
  };

  const handleUpdate = (updates: Partial<FormField>) => {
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

  const isNameUnique = (name: string): boolean => {
    if (!name) return true;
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
    <div className="flex flex-col h-full bg-white">
      {/* Header (tema claro, estilo Inbox) */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-200 flex-shrink-0 bg-zinc-50/80">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-1.5 bg-zinc-100 border border-zinc-200 rounded-md flex-shrink-0">
            <FieldIcon type={field.type} className="h-3.5 w-3.5 text-japhub-gray-dark" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-japhub-text truncate">
              Propriedades
            </h3>
            <p className="text-sm text-japhub-gray-medium truncate">
              {fieldTypeLabels[field.type] || field.type}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {onDuplicateField && (
            <button
              onClick={() => onDuplicateField(field.id)}
              className="p-1.5 rounded-md text-japhub-gray-medium hover:text-japhub-text hover:bg-zinc-100 transition-colors"
              title="Duplicar campo"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-md text-japhub-gray-medium hover:text-japhub-text hover:bg-zinc-100 transition-colors"
              title="Fechar painel"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll bg-white">
        <div className="p-3 space-y-3">
          {/* Essenciais */}
          <CollapsibleSection title="Essencial" icon={Tag} defaultOpen={true}>
            <div className="space-y-3">
              {/* Label */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-1">
                  Label <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={field.label}
                  onChange={(e) => handleUpdate({ label: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                  placeholder="Nome do campo"
                />
              </div>

              {/* Nome Único */}
              <div>
                <label className="flex items-center justify-between text-sm font-medium text-japhub-gray-medium mb-1">
                  <div className="flex items-center gap-1">
                    <span>Identificador</span>
                    <div className="relative group">
                      <Info className="h-3 w-3 text-zinc-400 cursor-help" />
                      <div className="absolute left-0 bottom-full mb-1.5 w-52 p-2 bg-zinc-900 text-white text-sm rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 shadow-lg leading-relaxed">
                        Identificador único usado em integrações e URLs. Gerado automaticamente.
                      </div>
                    </div>
                  </div>
                  {isNameAutoGenerated() && (
                    <span className="text-sm text-japhub-text bg-zinc-50 px-1.5 py-0.5 rounded font-medium">
                      Auto
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  value={field.name || ''}
                  onChange={(e) => {
                    const sanitized = e.target.value
                      .replace(/\s+/g, '_')
                      .replace(/[^a-zA-Z0-9_]/g, '')
                      .toLowerCase();
                    
                    if (isNameUnique(sanitized) || sanitized === field.name) {
                      handleUpdate({ name: sanitized });
                    }
                  }}
                  className={`w-full px-2.5 py-1.5 text-sm font-mono border rounded-md focus:outline-none transition-all ${
                    field.name && !isNameUnique(field.name)
                      ? 'border-red-300 focus:ring-2 focus:ring-red-500/20 bg-red-50'
                      : 'border-zinc-200 focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400'
                  }`}
                  placeholder="nome_do_campo"
                />
                {field.name && !isNameUnique(field.name) && (
                  <p className="text-sm text-red-500 mt-1">Nome já em uso</p>
                )}
              </div>

              {field.type === 'display_image' && (
                <DisplayImageFieldProperties field={field} handleUpdate={handleUpdate} />
              )}

              {field.type === 'header' && (
                <div>
                  <label className="block text-[11px] font-medium text-japhub-gray-medium mb-1.5">
                    Estilo visual
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        { id: 'minimal' as const, label: 'Minimal', hint: 'Linha superior e título limpo' },
                        { id: 'accent' as const, label: 'Barra lateral', hint: 'Destaque com faixa à esquerda' },
                        { id: 'card' as const, label: 'Bloco', hint: 'Fundo suave e bordas arredondadas' },
                      ] satisfies { id: FormHeaderStyle; label: string; hint: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handleUpdate({
                            properties: { ...field.properties, headerStyle: opt.id },
                          })
                        }
                        className={`text-left px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                          (field.properties?.headerStyle ?? 'accent') === opt.id
                            ? 'border-japhub-gray-dark bg-japhub-gray-dark/5 ring-1 ring-japhub-gray-dark/20'
                            : 'border-gray-200 bg-white hover:bg-gray-50'
                        }`}
                      >
                        <span className="font-semibold text-japhub-text block">{opt.label}</span>
                        <span className="text-[10px] text-japhub-gray-medium">{opt.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {field.type !== 'header' && field.type !== 'display_image' && (
              <>
              {/* Placeholder */}
              <div>
                <label className="block text-sm font-medium text-japhub-gray-medium mb-1">
                  Placeholder
                </label>
                <input
                  type="text"
                  value={field.placeholder || ''}
                  onChange={(e) => handleUpdate({ placeholder: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                  placeholder="Texto de exemplo"
                />
              </div>

              {/* Obrigatório */}
              <label className="flex items-center justify-between p-2.5 bg-japhub-gray-light rounded-lg cursor-pointer hover:bg-japhub-gray-light transition-colors">
                <div className="flex items-center gap-2">
                  {field.required ? (
                    <Lock className="h-3.5 w-3.5 text-red-500" />
                  ) : (
                    <Unlock className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                  <div>
                    <span className="text-sm font-medium text-japhub-text block">Obrigatório</span>
                    <span className="text-sm text-zinc-400">
                      {field.required ? 'Preenchimento exigido' : 'Campo opcional'}
                    </span>
                  </div>
                </div>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => handleUpdate({ required: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-[18px] bg-zinc-300 rounded-full peer-checked:bg-japhub-gray-dark transition-colors"></div>
                  <div className="absolute top-[1px] left-[1px] w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-[14px] transition-transform"></div>
                </div>
              </label>
              </>
              )}

              {/* Help Text */}
              <div>
                <label className="block text-[11px] font-medium text-japhub-gray-medium mb-1">
                  {field.type === 'header'
                    ? 'Subtítulo (opcional)'
                    : field.type === 'display_image'
                      ? 'Legenda abaixo da imagem (opcional)'
                      : 'Texto de Ajuda'}
                </label>
                <input
                  type="text"
                  value={field.properties?.helpText || ''}
                  onChange={(e) => handleUpdate({ 
                    properties: { ...field.properties, helpText: e.target.value } 
                  })}
                  className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                  placeholder={
                    field.type === 'header'
                      ? 'Texto menor abaixo do título'
                      : field.type === 'display_image'
                        ? 'Ex.: consulte a imagem acima para o formato esperado'
                        : 'Instrução para o usuário'
                  }
                />
              </div>
            </div>
          </CollapsibleSection>

          {/* Opções (Select, Radio, Checkbox) */}
          {(field.type === 'select' || field.type === 'checkbox' || field.type === 'radio') && (
            <CollapsibleSection title="Opções" icon={List} defaultOpen={true}>
              <div className="space-y-2">
                {/* Usar pesquisa com dropdown — não exibir para campos Sim/Não */}
                {(() => {
                  const opts = field.options || [];
                  const isYesNo = opts.length === 2 &&
                    opts.some(o => /^sim$/i.test(String(o).trim())) &&
                    opts.some(o => /^n[aã]o$/i.test(String(o).trim()));
                  if (isYesNo) return null;
                  return (
                    <label className="flex items-center justify-between p-2.5 bg-japhub-gray-light rounded-lg cursor-pointer hover:bg-japhub-gray-light transition-colors mb-3">
                      <div className="flex items-center gap-2">
                        <List className="h-3.5 w-3.5 text-japhub-gray-medium" />
                        <div>
                          <span className="text-sm font-medium text-japhub-text block">Pesquisa com dropdown</span>
                          <span className="text-sm text-zinc-400">
                            Ao clicar, exibe lista e barra de pesquisa em vez de lista estática
                          </span>
                        </div>
                      </div>
                      <div className="relative">
                        <input
                          type="checkbox"
                          checked={
                            field.type === 'radio' || field.type === 'checkbox'
                              ? field.properties?.useSearchDropdown === true
                              : field.properties?.useSearchDropdown !== false
                          }
                          onChange={(e) => handleUpdate({
                            properties: { ...field.properties, useSearchDropdown: e.target.checked }
                          })}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-[18px] bg-zinc-300 rounded-full peer-checked:bg-japhub-gray-dark transition-colors"></div>
                        <div className="absolute top-[1px] left-[1px] w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-[14px] transition-transform"></div>
                      </div>
                    </label>
                  );
                })()}
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-japhub-gray-medium">
                    {(field.options || []).length} opç{(field.options || []).length === 1 ? 'ão' : 'ões'}
                  </span>
                  <button
                    onClick={handleAddOption}
                    className="flex items-center gap-1 px-2 py-1 text-sm font-medium text-japhub-text bg-zinc-50 rounded-md hover:bg-zinc-100 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    Adicionar
                  </button>
                </div>
                
                {(field.options || []).map((option, index) => (
                  <div key={index} className="flex items-center gap-1.5 group">
                    <span className="flex-shrink-0 w-5 h-5 bg-japhub-gray-light rounded flex items-center justify-center text-sm font-mono text-zinc-400">
                      {index + 1}
                    </span>
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => handleUpdateOption(index, e.target.value)}
                      className="flex-1 px-2 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                      placeholder={`Opção ${index + 1}`}
                    />
                    <button
                      onClick={() => handleRemoveOption(index)}
                      className="flex-shrink-0 p-1 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                
                {(!field.options || field.options.length === 0) && (
                  <div className="text-center py-6 border border-dashed border-zinc-200 rounded-lg">
                    <List className="h-6 w-6 text-zinc-300 mx-auto mb-1.5" />
                    <p className="text-sm text-zinc-400">
                      Nenhuma opção adicionada
                    </p>
                  </div>
                )}
              </div>
            </CollapsibleSection>
          )}

          {/* Subcampos do Repetidor */}
          {field.type === 'repeater' && (
            <CollapsibleSection title="Subcampos" icon={Repeat} defaultOpen={true}>
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-japhub-gray-medium">
                    {(field.properties?.subFields || []).length} subcampo{(field.properties?.subFields || []).length !== 1 ? 's' : ''}
                  </span>
                  <button
                    onClick={() => {
                      const subFields = field.properties?.subFields || [];
                      const newSf: RepeaterSubField = {
                        id: `sf_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                        type: 'text',
                        label: `Campo ${subFields.length + 1}`,
                        placeholder: '',
                      };
                      handleUpdate({
                        properties: { ...field.properties, subFields: [...subFields, newSf] }
                      });
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-sm font-medium text-japhub-text bg-zinc-50 rounded-md hover:bg-zinc-100 transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    Adicionar
                  </button>
                </div>

                {(field.properties?.subFields || []).map((sf, index) => (
                  <div key={sf.id} className="border border-zinc-200 rounded-lg p-2.5 space-y-2 bg-zinc-50/50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-3 w-3 text-zinc-300" />
                        <span className="text-sm font-bold text-japhub-gray-medium">#{index + 1}</span>
                      </div>
                      <button
                        onClick={() => {
                          const subFields = (field.properties?.subFields || []).filter((_, i) => i !== index);
                          handleUpdate({
                            properties: { ...field.properties, subFields }
                          });
                        }}
                        className="p-1 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">Label</label>
                      <input
                        type="text"
                        value={sf.label}
                        onChange={(e) => {
                          const subFields = [...(field.properties?.subFields || [])];
                          subFields[index] = { ...sf, label: e.target.value };
                          handleUpdate({ properties: { ...field.properties, subFields } });
                        }}
                        className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        placeholder="Nome do subcampo"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">Tipo</label>
                      <select
                        value={sf.type}
                        onChange={(e) => {
                          const subFields = [...(field.properties?.subFields || [])];
                          subFields[index] = { ...sf, type: e.target.value as RepeaterSubField['type'] };
                          handleUpdate({ properties: { ...field.properties, subFields } });
                        }}
                        className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                      >
                        <option value="text">Texto</option>
                        <option value="number">Número</option>
                        <option value="email">E-mail</option>
                        <option value="select">Seleção</option>
                        <option value="date">Data</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">Placeholder</label>
                      <input
                        type="text"
                        value={sf.placeholder || ''}
                        onChange={(e) => {
                          const subFields = [...(field.properties?.subFields || [])];
                          subFields[index] = { ...sf, placeholder: e.target.value };
                          handleUpdate({ properties: { ...field.properties, subFields } });
                        }}
                        className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        placeholder="Texto de exemplo"
                      />
                    </div>

                    {sf.type === 'select' && (
                      <div>
                        <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">
                          Opções (uma por linha)
                        </label>
                        <textarea
                          value={(sf.options || []).join('\n')}
                          onChange={(e) => {
                            const subFields = [...(field.properties?.subFields || [])];
                            subFields[index] = { ...sf, options: e.target.value.split('\n').filter(o => o.trim()) };
                            handleUpdate({ properties: { ...field.properties, subFields } });
                          }}
                          rows={3}
                          className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 resize-none"
                          placeholder="Opção 1&#10;Opção 2&#10;Opção 3"
                        />
                      </div>
                    )}

                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sf.required || false}
                        onChange={(e) => {
                          const subFields = [...(field.properties?.subFields || [])];
                          subFields[index] = { ...sf, required: e.target.checked };
                          handleUpdate({ properties: { ...field.properties, subFields } });
                        }}
                        className="h-3 w-3 rounded border-zinc-300"
                      />
                      <span className="text-sm text-japhub-gray-medium">Obrigatório</span>
                    </label>
                  </div>
                ))}

                {(field.properties?.subFields || []).length === 0 && (
                  <div className="text-center py-4 border border-dashed border-zinc-200 rounded-lg">
                    <Repeat className="h-5 w-5 text-zinc-300 mx-auto mb-1" />
                    <p className="text-sm text-zinc-400">Adicione subcampos ao repetidor</p>
                  </div>
                )}

                <div className="border-t border-zinc-100 pt-3 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">Mín. linhas</label>
                      <input
                        type="number"
                        value={field.properties?.minRows || 1}
                        onChange={(e) => handleUpdate({
                          properties: { ...field.properties, minRows: Math.max(0, parseInt(e.target.value) || 1) }
                        })}
                        className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        min="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-0.5">Máx. linhas</label>
                      <input
                        type="number"
                        value={field.properties?.maxRows || 20}
                        onChange={(e) => handleUpdate({
                          properties: { ...field.properties, maxRows: Math.max(1, parseInt(e.target.value) || 20) }
                        })}
                        className="w-full px-2 py-1 text-sm border border-zinc-200 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                        min="1"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CollapsibleSection>
          )}

          {/* Opções Específicas */}
          {(field.type === 'number' || field.type === 'textarea' || field.type === 'file') && (
            <CollapsibleSection title="Específico" icon={Settings} defaultOpen={false}>
              <div className="space-y-3">
                {field.type === 'number' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-1">Prefixo</label>
                      <input
                        type="text"
                        value={field.properties?.prefix || ''}
                        onChange={(e) => handleUpdate({ 
                          properties: { ...field.properties, prefix: e.target.value } 
                        })}
                        className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                        placeholder="R$"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-1">Sufixo</label>
                      <input
                        type="text"
                        value={field.properties?.suffix || ''}
                        onChange={(e) => handleUpdate({ 
                          properties: { ...field.properties, suffix: e.target.value } 
                        })}
                        className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                        placeholder="kg"
                      />
                    </div>
                  </>
                )}

                {field.type === 'textarea' && (
                  <div>
                    <label className="block text-sm font-medium text-japhub-gray-medium mb-1">Linhas</label>
                    <input
                      type="number"
                      value={field.properties?.rows || 3}
                      onChange={(e) => handleUpdate({ 
                        properties: { ...field.properties, rows: parseInt(e.target.value) || 3 } 
                      })}
                      className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                      min="1"
                      max="10"
                    />
                  </div>
                )}

                {field.type === 'file' && (
                  <>
                    <label className="flex items-center justify-between p-2.5 bg-japhub-gray-light rounded-lg cursor-pointer hover:bg-japhub-gray-light transition-colors">
                      <div className="flex items-center gap-2">
                        <Upload className="h-3.5 w-3.5 text-japhub-gray-medium" />
                        <div>
                          <span className="text-sm font-medium text-japhub-text block">Múltiplos arquivos</span>
                          <span className="text-sm text-zinc-400">
                            {field.properties?.multiple !== false ? 'Aceita vários anexos' : 'Aceita apenas um arquivo'}
                          </span>
                        </div>
                      </div>
                      <div className="relative">
                        <input
                          type="checkbox"
                          checked={field.properties?.multiple !== false}
                          onChange={(e) => handleUpdate({
                            properties: { ...field.properties, multiple: e.target.checked }
                          })}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-[18px] bg-zinc-300 rounded-full peer-checked:bg-japhub-gray-dark transition-colors"></div>
                        <div className="absolute top-[1px] left-[1px] w-4 h-4 bg-white rounded-full shadow-sm peer-checked:translate-x-[14px] transition-transform"></div>
                      </div>
                    </label>
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-1">
                        Tipos (legado / informativo)
                      </label>
                      <input
                        type="text"
                        value={field.properties?.accept || ''}
                        onChange={(e) => handleUpdate({ 
                          properties: { ...field.properties, accept: e.target.value } 
                        })}
                        className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                        placeholder="Opcional — não restringe o envio"
                      />
                      <p className="text-sm text-zinc-400 mt-1">
                        O formulário público aceita qualquer tipo de arquivo; só vale o tamanho máximo abaixo. Este texto pode
                        permanecer de migrações antigas sem bloquear MP4 ou outros formatos.
                      </p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-japhub-gray-medium mb-1">Tamanho máximo (MB)</label>
                      <input
                        type="number"
                        value={field.properties?.maxSize || 10}
                        onChange={(e) => handleUpdate({
                          properties: { ...field.properties, maxSize: Math.max(1, parseInt(e.target.value) || 10) }
                        })}
                        className="w-full px-2.5 py-1.5 text-sm border border-zinc-200 rounded-md focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all"
                        min="1"
                        max="100"
                      />
                    </div>
                  </>
                )}
              </div>
            </CollapsibleSection>
          )}
        </div>
      </div>
    </div>
  );
};
