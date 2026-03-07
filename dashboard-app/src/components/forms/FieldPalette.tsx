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
  GripVertical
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
  color: string;
  bgColor: string;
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
      className={`group relative flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all duration-200 ${
        isDragging 
          ? 'opacity-30 scale-95 border-blue-400 bg-blue-50 shadow-xl z-50' 
          : 'border-gray-200/80 bg-white hover:border-gray-200 hover:shadow-md hover:-translate-y-0.5 active:scale-95'
      }`}
    >
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${fieldType.bgColor} transition-transform duration-200 group-hover:scale-110`}>
        <Icon className={`h-4.5 w-4.5 ${fieldType.color}`} />
      </div>
      <span className="text-[11px] font-medium text-japhub-gray-dark leading-tight text-center truncate w-full">
        {fieldType.label}
      </span>
      
      {/* Drag indicator on hover */}
      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-40 transition-opacity">
        <GripVertical className="h-3 w-3 text-gray-400" />
      </div>
    </button>
  );
};

const fieldCategories: FieldCategory[] = [
  {
    id: 'basic',
    label: 'Básico',
    fields: [
      { type: 'text', label: 'Texto', icon: Type, description: 'Campo de texto simples', color: 'text-japhub-gray-dark', bgColor: 'bg-blue-50' },
      { type: 'email', label: 'E-mail', icon: Mail, description: 'Campo de e-mail com validação', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
      { type: 'number', label: 'Número', icon: Hash, description: 'Campo numérico', color: 'text-violet-600', bgColor: 'bg-violet-50' },
      { type: 'textarea', label: 'Texto Longo', icon: FileText, description: 'Área de texto multilinha', color: 'text-indigo-600', bgColor: 'bg-indigo-50' },
      { type: 'url', label: 'URL', icon: Link, description: 'Link com validação automática', color: 'text-cyan-600', bgColor: 'bg-cyan-50' },
    ]
  },
  {
    id: 'datetime',
    label: 'Data e Hora',
    fields: [
      { type: 'date', label: 'Data', icon: Calendar, description: 'Seletor de data', color: 'text-orange-600', bgColor: 'bg-orange-50' },
      { type: 'time', label: 'Horário', icon: Clock, description: 'Seletor de horário', color: 'text-sky-600', bgColor: 'bg-sky-50' },
      { type: 'datetime', label: 'Data e Hora', icon: CalendarClock, description: 'Seletor de data e horário', color: 'text-purple-600', bgColor: 'bg-purple-50' },
    ]
  },
  {
    id: 'selection',
    label: 'Seleção',
    fields: [
      { type: 'select', label: 'Dropdown', icon: List, description: 'Lista de opções', color: 'text-pink-600', bgColor: 'bg-pink-50' },
      { type: 'checkbox', label: 'Checkbox', icon: CheckSquare, description: 'Múltiplas opções', color: 'text-teal-600', bgColor: 'bg-teal-50' },
      { type: 'radio', label: 'Rádio', icon: Circle, description: 'Opção única', color: 'text-cyan-600', bgColor: 'bg-cyan-50' },
      { type: 'rating', label: 'Avaliação', icon: Star, description: 'Avaliação com estrelas (1-5)', color: 'text-amber-600', bgColor: 'bg-amber-50' },
    ]
  },
  {
    id: 'brazilian',
    label: 'Campos Brasileiros',
    fields: [
      { type: 'cpf', label: 'CPF', icon: CreditCard, description: 'CPF com validação', color: 'text-red-600', bgColor: 'bg-red-50' },
      { type: 'cnpj', label: 'CNPJ', icon: Building2, description: 'CNPJ com validação', color: 'text-orange-600', bgColor: 'bg-orange-50' },
      { type: 'phone', label: 'Telefone', icon: Phone, description: 'Telefone com máscara', color: 'text-green-600', bgColor: 'bg-green-50' },
      { type: 'cep', label: 'CEP', icon: MapPin, description: 'CEP com busca automática', color: 'text-indigo-600', bgColor: 'bg-indigo-50' },
    ]
  },
  {
    id: 'advanced',
    label: 'Avançado',
    fields: [
      { type: 'file', label: 'Arquivo', icon: Upload, description: 'Upload de arquivo', color: 'text-amber-600', bgColor: 'bg-amber-50' },
      { type: 'signature', label: 'Assinatura', icon: PenTool, description: 'Assinatura digital', color: 'text-rose-600', bgColor: 'bg-rose-50' },
      { type: 'table', label: 'Tabela', icon: Table, description: 'Tabela editável', color: 'text-slate-600', bgColor: 'bg-slate-100' },
      { type: 'geolocation', label: 'Localização', icon: Navigation, description: 'Captura GPS', color: 'text-emerald-600', bgColor: 'bg-emerald-50' },
      { type: 'address', label: 'Endereço', icon: Home, description: 'Endereço completo', color: 'text-slate-600', bgColor: 'bg-slate-50' },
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
    <div className="h-full flex flex-col overflow-hidden">
      {/* Search */}
      <div className="p-3 flex-shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar campo..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-japhub-gray-light border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-blue-400 focus:bg-white transition-all placeholder:text-gray-400"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-gray-400 hover:text-japhub-gray-medium hover:bg-gray-200 transition-colors"
            >
              <span className="text-xs">✕</span>
            </button>
          )}
        </div>
      </div>
      
      {/* Fields */}
      <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll px-3 pb-4">
        {/* Search Results */}
        {filteredFields !== null ? (
          <div>
            <div className="text-xs font-medium text-japhub-gray-medium mb-2 px-1">
              {filteredFields.length} resultado{filteredFields.length !== 1 ? 's' : ''}
            </div>
            {filteredFields.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {filteredFields.map((fieldType) => (
                  <DraggableField
                    key={fieldType.type}
                    fieldType={fieldType}
                    onAddField={onAddField}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Nenhum campo encontrado</p>
              </div>
            )}
          </div>
        ) : (
          /* Categories View */
          <div className="space-y-4">
            {fieldCategories.map((category) => {
              const isCollapsed = collapsedCategories.has(category.id);
              
              return (
                <div key={category.id}>
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="flex items-center justify-between w-full px-1 py-1.5 group"
                  >
                    <span className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wider">
                      {category.label}
                    </span>
                    <ChevronDown 
                      className={`h-3.5 w-3.5 text-gray-400 transition-transform duration-200 ${
                        isCollapsed ? '-rotate-90' : 'rotate-0'
                      }`} 
                    />
                  </button>
                  
                  {!isCollapsed && (
                    <div className="grid grid-cols-3 gap-2 mt-1">
                      {category.fields.map((fieldType) => (
                        <DraggableField
                          key={fieldType.type}
                          fieldType={fieldType}
                          onAddField={onAddField}
                        />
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
