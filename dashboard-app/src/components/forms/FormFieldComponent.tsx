import React from 'react';
import { FormField } from '../../types/form';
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
  Check,
  X,
  Edit3
} from 'lucide-react';

interface FormFieldComponentProps {
  field: FormField;
  isSelected?: boolean;
  isPreview?: boolean;
  isEditingLabel?: boolean;
  editedLabel?: string;
  onLabelChange?: (label: string) => void;
  onLabelSave?: () => void;
  onLabelCancel?: () => void;
  onKeyPress?: (e: React.KeyboardEvent) => void;
  onStartEditing?: () => void;
  onChange?: (value: any) => void;
}

const fieldIcons = {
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
  table: Table,
  rating: Star,
  url: Link,
  phone: Phone,
  cep: MapPin,
  cpf: CreditCard,
  cnpj: Building2,
};

export const FormFieldComponent: React.FC<FormFieldComponentProps> = ({
  field,
  isSelected = false,
  isPreview = true,
  isEditingLabel = false,
  editedLabel = '',
  onLabelChange,
  onLabelSave,
  onLabelCancel,
  onKeyPress,
  onStartEditing,
  onChange,
}) => {
  const Icon = fieldIcons[field.type] || Type;

  const renderField = () => {
    const baseClasses = `w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
      isSelected ? 'border-blue-500' : 'border-gray-300'
    }`;

    switch (field.type) {
      case 'text':
        return (
          <input
            type="text"
            placeholder={field.placeholder}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'email':
        return (
          <input
            type="email"
            placeholder={field.placeholder}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            placeholder={field.placeholder}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'date':
        return (
          <input
            type="date"
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'textarea':
        return (
          <textarea
            placeholder={field.placeholder}
            rows={field.properties?.rows || 3}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'select':
        return (
          <select
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          >
            <option value="">Selecione uma opção</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center">
                <input
                  type="checkbox"
                  value={option}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  disabled={!isPreview}
                  onChange={(e) => onChange?.(e.target.checked)}
                />
                <span className="ml-2 text-sm text-gray-700">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center">
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  disabled={!isPreview}
                  onChange={(e) => onChange?.(e.target.value)}
                />
                <span className="ml-2 text-sm text-gray-700">{option}</span>
              </label>
            ))}
          </div>
        );

      case 'file':
        return (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              {isPreview ? 'Clique para selecionar arquivo' : 'Upload de arquivo'}
            </p>
            {isPreview && (
              <input
                type="file"
                className="hidden"
                accept={field.properties?.accept}
                onChange={(e) => onChange?.(e.target.files)}
              />
            )}
          </div>
        );

      case 'signature':
        return (
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <PenTool className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">
              {isPreview ? 'Clique para assinar' : 'Campo de assinatura'}
            </p>
          </div>
        );

      case 'table':
        return (
          <div className="border border-gray-300 rounded-lg overflow-hidden">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  {Array.from({ length: field.properties?.columns || 2 }).map((_, index) => (
                    <th key={index} className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Coluna {index + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: field.properties?.rows || 2 }).map((_, rowIndex) => (
                  <tr key={rowIndex} className="border-t border-gray-200">
                    {Array.from({ length: field.properties?.columns || 2 }).map((_, colIndex) => (
                      <td key={colIndex} className="px-3 py-2">
                        <input
                          type="text"
                          className="w-full border-none outline-none text-sm"
                          placeholder={`Linha ${rowIndex + 1}, Coluna ${colIndex + 1}`}
                          disabled={!isPreview}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'rating':
        return (
          <div className="flex space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className="text-2xl text-gray-300 hover:text-yellow-400 focus:text-yellow-400 focus:outline-none"
                disabled={!isPreview}
                onClick={() => onChange?.(star)}
              >
                ★
              </button>
            ))}
          </div>
        );

      case 'url':
        return (
          <input
            type="url"
            placeholder={field.placeholder || "https://exemplo.com"}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'phone':
        return (
          <input
            type="tel"
            placeholder={field.placeholder || "(11) 99999-9999"}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'cep':
        return (
          <input
            type="text"
            placeholder={field.placeholder || "00000-000"}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'cpf':
        return (
          <input
            type="text"
            placeholder={field.placeholder || "000.000.000-00"}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'cnpj':
        return (
          <input
            type="text"
            placeholder={field.placeholder || "00.000.000/0000-00"}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'time':
        return (
          <input
            type="time"
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'datetime':
        return (
          <input
            type="datetime-local"
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'geolocation':
        return (
          <div className="bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-4 text-center">
            <div className="text-blue-600 font-medium mb-1">📍 Campo de Geolocalização</div>
            <div className="text-sm text-blue-500">Captura automática de coordenadas GPS</div>
          </div>
        );

      case 'address':
        return (
          <textarea
            placeholder={field.placeholder || "Digite o endereço completo"}
            className={baseClasses + " resize-none"}
            rows={3}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      default:
        return (
          <input
            type="text"
            placeholder={field.placeholder}
            className={baseClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );
    }
  };

  return (
    <div className="space-y-2">
      {/* Field Label - Estilo JotForm (Clique único para editar) */}
      {isEditingLabel ? (
        <div className="relative mb-1">
          <input
            type="text"
            value={editedLabel}
            onChange={(e) => onLabelChange?.(e.target.value)}
            onKeyDown={onKeyPress}
            onBlur={onLabelSave}
            className="w-full px-0 py-1 text-sm font-medium text-gray-900 bg-transparent border-b-2 border-blue-500 focus:outline-none transition-all duration-150"
            autoFocus
            placeholder="Nome do campo"
          />
        </div>
      ) : (
        <label 
          className={`block text-sm font-medium text-gray-700 cursor-pointer hover:text-blue-600 transition-colors duration-150 ${
            !isPreview ? 'select-none' : ''
          }`}
          onClick={(e) => {
            if (!isPreview) {
              e.stopPropagation();
              onStartEditing?.();
            }
          }}
        >
          {field.label}
          {field.required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}


      {/* Field Input */}
      {renderField()}

      {/* Field Help Text */}
      {field.properties?.helpText && (
        <p className="text-xs text-gray-500">{field.properties.helpText}</p>
      )}
    </div>
  );
};
