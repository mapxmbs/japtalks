import React, { useState, useMemo } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { 
  Type, 
  Mail, 
  Calendar, 
  Hash, 
  FileText, 
  CheckSquare, 
  Circle, 
  List, 
  Upload, 
  PenTool,
  Table,
  Star,
  Link,
  Phone,
  MapPin,
  CreditCard,
  Building2,
  Clock,
  CalendarClock,
  Navigation,
  Home,
  Search,
  ChevronDown,
  GripVertical,
  Repeat,
  LayoutList,
  Image
} from 'lucide-react';
import { FormFieldType } from '../../types/form';

interface FieldPaletteProps {
  onAddField: (fieldType: FormFieldType) => void;
}

interface FieldTypeConfig {
  type: FormFieldType;
  label: string;
  icon: any;
  description: string;
}

interface FieldCategory {
  id: string;
  label: string;
  fields: FieldTypeConfig[];
}

interface DraggableFieldProps {
  fieldType: FieldTypeConfig;
  onAddField: (fieldType: FormFieldType) => void;
}

const DraggableField: React.FC<DraggableFieldProps> = ({ fieldType, onAddField }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: fieldType.type,
    data: {
      type: 'field',
      fieldType: fieldType.type,
    },
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  const Icon = fieldType.icon;

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onAddField(fieldType.type)}
      title={fieldType.description}
      className={`group relative flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg border border-zinc-200 bg-white text-left transition-all duration-200 shadow-sm ${
        isDragging 
          ? 'opacity-50 scale-[0.98] border-japhub-gray-dark shadow-lg z-50' 
          : 'hover:border-japhub-gray-dark/40 hover:bg-zinc-50 hover:shadow active:scale-[0.99]'
      }`}
    >
      <div className="flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center bg-zinc-100 border border-zinc-200 transition-colors group-hover:bg-zinc-200">
        <Icon className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
      </div>
      <div className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-japhub-text truncate">
          {fieldType.label}
        </span>
        <span className="block text-sm text-japhub-gray-medium truncate mt-0.5">
          {fieldType.description}
        </span>
      </div>
      <GripVertical className="flex-shrink-0 h-4 w-4 text-japhub-gray-medium opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={2} />
    </button>
  );
};

const fieldCategories: FieldCategory[] = [
  {
    id: 'layout',
    label: 'Layout',
    fields: [
      { type: 'header', label: 'Cabeçalho', icon: LayoutList, description: 'Título de seção para organizar campos' },
      { type: 'display_image', label: 'Imagem de orientação', icon: Image, description: 'Mostra uma imagem fixa para orientar o preenchimento' },
    ]
  },
  {
    id: 'basic',
    label: 'Básico',
    fields: [
      { type: 'text', label: 'Texto', icon: Type, description: 'Campo de texto simples' },
      { type: 'email', label: 'E-mail', icon: Mail, description: 'Campo de e-mail com validação' },
      { type: 'number', label: 'Número', icon: Hash, description: 'Campo numérico' },
      { type: 'textarea', label: 'Texto Longo', icon: FileText, description: 'Área de texto multilinha' },
      { type: 'url', label: 'URL', icon: Link, description: 'Link com validação automática' },
    ]
  },
  {
    id: 'datetime',
    label: 'Data e Hora',
    fields: [
      { type: 'date', label: 'Data', icon: Calendar, description: 'Seletor de data' },
      { type: 'time', label: 'Horário', icon: Clock, description: 'Seletor de horário' },
      { type: 'datetime', label: 'Data', icon: CalendarClock, description: 'Seletor de data (sem hora)' },
    ]
  },
  {
    id: 'selection',
    label: 'Seleção',
    fields: [
      { type: 'select', label: 'Dropdown', icon: List, description: 'Lista de opções' },
      { type: 'checkbox', label: 'Checkbox', icon: CheckSquare, description: 'Múltiplas opções' },
      { type: 'radio', label: 'Rádio', icon: Circle, description: 'Opção única' },
      { type: 'rating', label: 'Avaliação', icon: Star, description: 'Avaliação com estrelas (1-5)' },
    ]
  },
  {
    id: 'brazilian',
    label: 'Campos Brasileiros',
    fields: [
      { type: 'cpf', label: 'CPF', icon: CreditCard, description: 'CPF com validação' },
      { type: 'cnpj', label: 'CNPJ', icon: Building2, description: 'CNPJ com validação' },
      { type: 'phone', label: 'Telefone', icon: Phone, description: 'Telefone com máscara' },
      { type: 'cep', label: 'CEP', icon: MapPin, description: 'CEP com busca automática' },
    ]
  },
  {
    id: 'advanced',
    label: 'Avançado',
    fields: [
      { type: 'file', label: 'Arquivo', icon: Upload, description: 'Upload de arquivo' },
      { type: 'signature', label: 'Assinatura', icon: PenTool, description: 'Assinatura digital' },
      { type: 'table', label: 'Tabela', icon: Table, description: 'Tabela editável' },
      { type: 'geolocation', label: 'Localização', icon: Navigation, description: 'Captura GPS' },
      { type: 'address', label: 'Endereço', icon: Home, description: 'Endereço completo' },
      { type: 'repeater', label: 'Repetidor', icon: Repeat, description: 'Linhas dinâmicas com subcampos' },
    ]
  }
];

// Flat list of all fields for search
const allFields = fieldCategories.flatMap(cat => cat.fields);

export const FieldPalette: React.FC<FieldPaletteProps> = ({ onAddField }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());

  const toggleCategory = (categoryId: string) => {
    setCollapsedCategories(prev => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const filteredFields = useMemo(() => {
    if (!searchQuery.trim()) return null;
    
    const query = searchQuery.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return allFields.filter(field => {
      const label = field.label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const desc = field.description.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const type = field.type.toLowerCase();
      return label.includes(query) || desc.includes(query) || type.includes(query);
    });
  }, [searchQuery]);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-white">
      <div className="p-4 pb-3 flex-shrink-0 border-b border-zinc-200">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-japhub-gray-medium pointer-events-none" strokeWidth={2} aria-hidden />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar campo..."
            className="block w-full h-10 pl-10 pr-9 rounded-lg border border-zinc-200 bg-zinc-50 text-sm text-japhub-text placeholder:text-japhub-gray-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-japhub-gray-medium hover:text-japhub-text hover:bg-zinc-100"
              type="button"
              aria-label="Limpar busca"
            >
              <span className="text-sm leading-none">×</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto main-scroll-clean px-3 py-4 space-y-4">
        {filteredFields !== null ? (
          <div>
            <p className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wider mb-3 px-1">
              {filteredFields.length} resultado{filteredFields.length !== 1 ? 's' : ''}
            </p>
            {filteredFields.length > 0 ? (
              <div className="space-y-2">
                {filteredFields.map((fieldType) => (
                  <DraggableField key={fieldType.type} fieldType={fieldType} onAddField={onAddField} />
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center mx-auto mb-3">
                  <Search className="h-6 w-6 text-japhub-gray-medium" strokeWidth={2} />
                </div>
                <p className="text-sm font-medium text-japhub-text">Nenhum campo encontrado</p>
                <p className="text-sm text-japhub-gray-medium mt-1">Tente outro termo na busca</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {fieldCategories.map((category) => {
              const isCollapsed = collapsedCategories.has(category.id);
              return (
                <div key={category.id}>
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="flex items-center justify-between w-full px-2 py-2 rounded-lg text-japhub-gray-medium hover:bg-zinc-100 hover:text-japhub-text transition-colors"
                  >
                    <span className="text-sm font-bold text-japhub-text uppercase tracking-widest">
                      {category.label}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-japhub-gray-medium transition-transform duration-200 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`}
                      strokeWidth={2}
                    />
                  </button>
                  {!isCollapsed && (
                    <div className="space-y-2">
                      {category.fields.map((fieldType) => (
                        <DraggableField key={fieldType.type} fieldType={fieldType} onAddField={onAddField} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
