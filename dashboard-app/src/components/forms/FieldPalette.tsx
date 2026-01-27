import React from 'react';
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
  Home
} from 'lucide-react';
import { FormFieldType } from '../../types/form';

interface FieldPaletteProps {
  onAddField: (fieldType: FormFieldType) => void;
}

interface DraggableFieldProps {
  fieldType: {
    type: FormFieldType;
    label: string;
    icon: any;
    description: string;
    color: string;
  };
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
      className={`w-full flex items-center p-3 text-left rounded-lg border-2 transition-all duration-200 group ${
        isDragging 
          ? 'opacity-30 shadow-2xl border-blue-400 bg-blue-50' 
          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 hover:shadow-md hover:scale-[1.01]'
      }`}
    >
      {/* Ícone - CORRIGIDO: Removido transform problemático */}
      <div className={`p-2 rounded-lg ${fieldType.color} mr-3 transition-all duration-200 ${
        isDragging ? 'opacity-80' : ''
      }`}>
        <Icon className="h-4 w-4 text-white" />
      </div>
      
      {/* Conteúdo do campo */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-semibold transition-colors duration-200 ${
          isDragging ? 'text-blue-700' : 'text-gray-900 group-hover:text-gray-700'
        }`}>
          {fieldType.label}
        </p>
        <p className={`text-xs transition-colors duration-200 ${
          isDragging ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-600'
        }`}>
          {fieldType.description}
        </p>
      </div>

      {/* Indicador de arrasto */}
      <div className={`opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${
        isDragging ? 'opacity-100' : ''
      }`}>
        <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      </div>
    </button>
  );
};

const fieldTypes = [
  {
    type: 'text' as FormFieldType,
    label: 'Texto',
    icon: Type,
    description: 'Campo de texto simples',
    color: 'bg-blue-500'
  },
  {
    type: 'email' as FormFieldType,
    label: 'E-mail',
    icon: Mail,
    description: 'Campo de e-mail com validação',
    color: 'bg-green-500'
  },
  {
    type: 'number' as FormFieldType,
    label: 'Número',
    icon: Hash,
    description: 'Campo numérico',
    color: 'bg-purple-500'
  },
  {
    type: 'date' as FormFieldType,
    label: 'Data',
    icon: Calendar,
    description: 'Seletor de data',
    color: 'bg-orange-500'
  },
  {
    type: 'textarea' as FormFieldType,
    label: 'Texto Longo',
    icon: FileText,
    description: 'Área de texto multilinha',
    color: 'bg-indigo-500'
  },
  {
    type: 'select' as FormFieldType,
    label: 'Seleção',
    icon: List,
    description: 'Lista de opções',
    color: 'bg-pink-500'
  },
  {
    type: 'checkbox' as FormFieldType,
    label: 'Caixa de Seleção',
    icon: CheckSquare,
    description: 'Múltiplas opções',
    color: 'bg-teal-500'
  },
  {
    type: 'radio' as FormFieldType,
    label: 'Botão de Rádio',
    icon: Circle,
    description: 'Opção única',
    color: 'bg-cyan-500'
  },
  {
    type: 'file' as FormFieldType,
    label: 'Arquivo',
    icon: Upload,
    description: 'Upload de arquivo',
    color: 'bg-amber-500'
  },
  {
    type: 'signature' as FormFieldType,
    label: 'Assinatura',
    icon: PenTool,
    description: 'Campo de assinatura digital',
    color: 'bg-red-500'
  },
  {
    type: 'table' as FormFieldType,
    label: 'Tabela',
    icon: Table,
    description: 'Tabela editável',
    color: 'bg-gray-500'
  },
  {
    type: 'rating' as FormFieldType,
    label: 'Avaliação',
    icon: Star,
    description: 'Campo de avaliação com estrelas (1-5)',
    color: 'bg-yellow-500'
  },
  {
    type: 'url' as FormFieldType,
    label: 'URL',
    icon: Link,
    description: 'Campo para links com validação automática',
    color: 'bg-cyan-500'
  },
  {
    type: 'phone' as FormFieldType,
    label: 'Telefone',
    icon: Phone,
    description: 'Campo de telefone com máscara brasileira',
    color: 'bg-green-500'
  },
  {
    type: 'cep' as FormFieldType,
    label: 'CEP',
    icon: MapPin,
    description: 'CEP com busca automática de endereço',
    color: 'bg-indigo-500'
  },
  {
    type: 'cpf' as FormFieldType,
    label: 'CPF',
    icon: CreditCard,
    description: 'CPF com validação brasileira',
    color: 'bg-red-500'
  },
  {
    type: 'cnpj' as FormFieldType,
    label: 'CNPJ',
    icon: Building2,
    description: 'CNPJ com validação brasileira',
    color: 'bg-orange-500'
  },
  {
    type: 'time' as FormFieldType,
    label: 'Horário',
    icon: Clock,
    description: 'Seletor de horário',
    color: 'bg-blue-500'
  },
  {
    type: 'datetime' as FormFieldType,
    label: 'Data e Hora',
    icon: CalendarClock,
    description: 'Seletor de data e horário',
    color: 'bg-violet-500'
  },
  {
    type: 'geolocation' as FormFieldType,
    label: 'Geolocalização',
    icon: Navigation,
    description: 'Captura de localização GPS',
    color: 'bg-emerald-500'
  },
  {
    type: 'address' as FormFieldType,
    label: 'Endereço',
    icon: Home,
    description: 'Campo de endereço completo',
    color: 'bg-slate-500'
  }
];

export const FieldPalette: React.FC<FieldPaletteProps> = ({ onAddField }) => {
  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto formbuilder-scroll panel-scroll p-6">
      {/* Header melhorado */}
      <div className="mb-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg p-4 text-white shadow-lg">
          <h3 className="text-lg font-bold mb-1">
            🧩 Campos Disponíveis
          </h3>
          <p className="text-blue-100 text-xs">
            Arraste ou clique para adicionar
          </p>
        </div>
      </div>
      
      {/* Lista de campos com scroll suave */}
      <div className="space-y-4">
        {fieldTypes.map((fieldType) => (
          <DraggableField
            key={fieldType.type}
            fieldType={fieldType}
            onAddField={onAddField}
          />
        ))}
      </div>
      
      {/* Dica melhorada */}
      <div className="mt-8 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
        <div className="flex items-start space-x-3">
          <div className="text-2xl">💡</div>
          <div>
            <p className="text-sm font-semibold text-blue-900 mb-1">
              Como usar:
            </p>
            <ul className="text-xs text-blue-700 space-y-1">
              <li>• Arraste para o formulário</li>
              <li>• Ou clique para adicionar</li>
              <li>• Reordene arrastando campos</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="mt-6 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600 text-center">
          {fieldTypes.length} tipos de campo disponíveis
        </p>
      </div>
      </div>
    </div>
  );
};