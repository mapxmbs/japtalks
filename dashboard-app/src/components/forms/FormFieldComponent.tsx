import React, { useEffect, useState } from 'react';
import { FormField, FormHeaderStyle } from '../../types/form';
import { isAllowedInstructionImageUrl } from '../../utils/safeImageUrl';
import { filesApi } from '../../services/filesApi';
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
  Repeat,
  Plus,
  X,
  LayoutList,
  Image,
} from 'lucide-react';

function getHeaderStyle(field: FormField): FormHeaderStyle {
  return field.properties?.headerStyle ?? 'accent';
}

interface FormFieldComponentProps {
  field: FormField;
  isSelected?: boolean;
  isPreview?: boolean;
  /** Primeiro campo do formulário — cabeçalho não recebe faixa grossa no topo */
  isFirstFieldInCanvas?: boolean;
  isEditingLabel?: boolean;
  editedLabel?: string;
  onLabelChange?: (label: string) => void;
  onLabelSave?: () => void;
  onLabelCancel?: () => void;
  onKeyPress?: (e: React.KeyboardEvent) => void;
  onStartEditing?: () => void;
  onChange?: (value: any) => void;
}

const fieldIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  text: Type,
  email: Mail,
  number: Hash,
  date: Calendar,
  time: Clock,
  datetime: CalendarClock,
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
  geolocation: Navigation,
  address: Home,
  repeater: Repeat,
  header: LayoutList,
  display_image: Image,
};

/** Prévia no builder: arquivo via URL assinada; URL manual direto */
const DashboardDisplayImageBody: React.FC<{ field: FormField }> = ({ field }) => {
  const fileId = field.properties?.imageFileId;
  const manualRaw = (field.properties?.imageUrl || '').trim();
  const [signedSrc, setSignedSrc] = useState<string | null>(null);
  const [signedErr, setSignedErr] = useState(false);

  useEffect(() => {
    if (!fileId) {
      setSignedSrc(null);
      setSignedErr(false);
      return;
    }
    let cancelled = false;
    setSignedSrc(null);
    setSignedErr(false);
    filesApi
      .getFileSignedUrl(fileId)
      .then((url) => {
        if (!cancelled) setSignedSrc(url);
      })
      .catch(() => {
        if (!cancelled) setSignedErr(true);
      });
    return () => {
      cancelled = true;
    };
  }, [fileId]);

  const manualOk = Boolean(manualRaw && isAllowedInstructionImageUrl(manualRaw));
  const alt =
    field.properties?.imageAlt?.trim() || field.label?.trim() || 'Imagem de orientação';

  if (fileId) {
    if (signedErr) {
      return (
        <div className="rounded-xl border-2 border-dashed border-amber-200 bg-amber-50/80 px-4 py-6 text-center text-sm text-amber-900">
          Não foi possível carregar a prévia. Verifique o login ou tente a aba Visualizar.
        </div>
      );
    }
    if (!signedSrc) {
      return (
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-8 text-center text-sm text-japhub-gray-medium">
          Carregando prévia da imagem…
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
        <img
          src={signedSrc}
          alt={alt}
          className="w-full h-auto max-h-[min(70vh,560px)] object-contain mx-auto block"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  if (manualOk) {
    return (
      <div className="rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
        <img
          src={manualRaw}
          alt={alt}
          className="w-full h-auto max-h-[min(70vh,560px)] object-contain mx-auto block"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/80 px-4 py-8 text-center text-sm text-japhub-gray-medium">
      Envie uma imagem nas propriedades do campo ou informe uma URL válida.
    </div>
  );
};

export const FormFieldComponent: React.FC<FormFieldComponentProps> = ({
  field,
  isSelected = false,
  isPreview = true,
  isFirstFieldInCanvas,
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

  const inputClasses = `w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-japhub-gray-light focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1 focus-visible:border-zinc-400 focus:bg-white transition-all placeholder:text-gray-400 ${
    !isPreview ? 'cursor-default' : ''
  }`;

  const renderField = () => {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'url':
      case 'phone':
      case 'cep':
      case 'cpf':
      case 'cnpj':
        return (
          <input
            type={field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text'}
            placeholder={field.placeholder}
            className={inputClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'number':
        return (
          <div className="flex items-center gap-2">
            {field.properties?.prefix && (
              <span className="text-sm text-japhub-gray-medium font-medium flex-shrink-0">{field.properties.prefix}</span>
            )}
            <input
              type="number"
              placeholder={field.placeholder}
              className={inputClasses}
              disabled={!isPreview}
              onChange={(e) => onChange?.(e.target.value)}
            />
            {field.properties?.suffix && (
              <span className="text-sm text-japhub-gray-medium font-medium flex-shrink-0">{field.properties.suffix}</span>
            )}
          </div>
        );

      case 'date':
        return (
          <input type="date" className={inputClasses} disabled={!isPreview} onChange={(e) => onChange?.(e.target.value)} />
        );

      case 'time':
        return (
          <input type="time" className={inputClasses} disabled={!isPreview} onChange={(e) => onChange?.(e.target.value)} />
        );

      case 'datetime':
        return (
          <input type="date" className={inputClasses} disabled={!isPreview} onChange={(e) => onChange?.(e.target.value)} />
        );

      case 'textarea':
      case 'address':
        return (
          <textarea
            placeholder={field.placeholder || (field.type === 'address' ? 'Endereço completo' : '')}
            rows={field.properties?.rows || (field.type === 'address' ? 3 : 3)}
            className={`${inputClasses} resize-none`}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );

      case 'select':
        return (
          <select className={inputClasses} disabled={!isPreview} onChange={(e) => onChange?.(e.target.value)}>
            <option value="">Selecione uma opção</option>
            {field.options?.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="checkbox"
                  value={option}
                  className="h-4 w-4 text-japhub-text rounded border-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  disabled={!isPreview}
                  onChange={(e) => onChange?.(e.target.checked)}
                />
                <span className="text-sm text-japhub-text group-hover:text-japhub-text">{option}</span>
              </label>
            ))}
            {(!field.options || field.options.length === 0) && (
              <p className="text-sm text-gray-400 italic">Nenhuma opção definida</p>
            )}
          </div>
        );

      case 'radio':
        return (
          <div className="space-y-2">
            {field.options?.map((option, index) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer group">
                <input
                  type="radio"
                  name={field.id}
                  value={option}
                  className="h-4 w-4 text-japhub-text border-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1"
                  disabled={!isPreview}
                  onChange={(e) => onChange?.(e.target.value)}
                />
                <span className="text-sm text-japhub-text group-hover:text-japhub-text">{option}</span>
              </label>
            ))}
            {(!field.options || field.options.length === 0) && (
              <p className="text-sm text-gray-400 italic">Nenhuma opção definida</p>
            )}
          </div>
        );

      case 'file':
        return (
          <div className="border border-dashed border-gray-200 rounded-lg p-4 text-center bg-japhub-gray-light/50 hover:bg-japhub-gray-light transition-colors">
            <Upload className="h-6 w-6 text-gray-400 mx-auto mb-1.5" />
            <p className="text-sm text-japhub-gray-medium font-medium">
              {isPreview ? 'Clique para selecionar' : `Upload de arquivo${field.properties?.multiple !== false ? 's' : ''}`}
            </p>
            <p className="text-sm text-gray-400 mt-0.5">
              Qualquer tipo de arquivo · Máx. {field.properties?.maxSize ?? 10}MB
            </p>
          </div>
        );

      case 'signature':
        return (
          <div className="border-2 border-dashed border-gray-200 rounded-lg p-5 bg-japhub-gray-light/30">
            <div className="flex items-center gap-2 mb-3">
              <PenTool className="h-4 w-4 text-gray-400" />
              <p className="text-xs text-japhub-gray-medium font-medium uppercase tracking-wide">Assinatura Digital</p>
            </div>
            <div className="bg-white rounded-md border border-gray-200 h-20 relative">
              <div className="absolute bottom-3 left-4 right-4 border-b border-dashed border-gray-300" />
              <div className="absolute bottom-4 left-6 text-gray-300 text-xs italic select-none">Assine aqui</div>
            </div>
          </div>
        );

      case 'table':
        return (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="min-w-full">
              <thead>
                <tr className="bg-japhub-gray-light">
                  {Array.from({ length: field.properties?.columns || 2 }).map((_, i) => (
                    <th key={i} className="px-3 py-2 text-left text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide border-b border-gray-200">
                      Coluna {i + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: field.properties?.rows || 2 }).map((_, ri) => (
                  <tr key={ri} className="border-b border-gray-100 last:border-0">
                    {Array.from({ length: field.properties?.columns || 2 }).map((_, ci) => (
                      <td key={ci} className="px-3 py-2">
                        <input
                          type="text"
                          className="w-full border-none outline-none text-sm bg-transparent placeholder:text-gray-300"
                          placeholder={`${ri + 1},${ci + 1}`}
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
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className="text-xl text-gray-300 hover:text-amber-400 focus:text-amber-400 focus:outline-none transition-colors"
                disabled={!isPreview}
                onClick={() => onChange?.(star)}
              >
                ★
              </button>
            ))}
          </div>
        );

      case 'geolocation':
        return (
          <div className="border border-dashed border-gray-200 rounded-lg p-4 text-center bg-blue-50/30">
            <Navigation className="h-6 w-6 text-blue-400 mx-auto mb-1.5" />
            <p className="text-sm text-japhub-text font-medium">Captura de Localização GPS</p>
          </div>
        );

      case 'header':
      case 'display_image':
        return null;

      case 'repeater': {
        const subFields = field.properties?.subFields || [];
        return (
          <div className="space-y-2">
            {subFields.length > 0 ? (
              <>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="grid gap-0" style={{ gridTemplateColumns: `repeat(${subFields.length}, 1fr) 32px` }}>
                    {subFields.map((sf) => (
                      <div key={sf.id} className="px-3 py-2 bg-japhub-gray-light border-b border-r border-gray-200 last:border-r-0">
                        <span className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">
                          {sf.label}{sf.required ? '*' : ''}
                        </span>
                      </div>
                    ))}
                    <div className="px-1 py-2 bg-japhub-gray-light border-b border-gray-200" />
                    {subFields.map((sf) => (
                      <div key={`${sf.id}-input`} className="px-2 py-2 border-r border-gray-100 last:border-r-0">
                        <input
                          type="text"
                          className="w-full border-none outline-none text-sm bg-transparent placeholder:text-gray-300"
                          placeholder={sf.placeholder || sf.label}
                          disabled
                        />
                      </div>
                    ))}
                    <div className="flex items-center justify-center">
                      <X className="h-3.5 w-3.5 text-gray-300" />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-green-500 rounded-lg opacity-80"
                >
                  <Plus className="h-3 w-3" />
                  Adicionar item
                </button>
              </>
            ) : (
              <div className="border border-dashed border-gray-200 rounded-lg p-4 text-center bg-gray-50">
                <Repeat className="h-6 w-6 text-gray-400 mx-auto mb-1.5" />
                <p className="text-sm text-japhub-gray-medium font-medium">Configure os subcampos nas propriedades</p>
              </div>
            )}
          </div>
        );
      }

      default:
        return (
          <input
            type="text"
            placeholder={field.placeholder}
            className={inputClasses}
            disabled={!isPreview}
            onChange={(e) => onChange?.(e.target.value)}
          />
        );
    }
  };

  if (field.type === 'display_image') {
    return (
      <div className="space-y-2">
        {field.label?.trim() ? (
          <p className="text-sm font-semibold text-japhub-text">{field.label}</p>
        ) : null}
        <DashboardDisplayImageBody field={field} />
        {field.properties?.helpText?.trim() ? (
          <p className="text-xs text-gray-600 leading-relaxed">{field.properties.helpText}</p>
        ) : null}
      </div>
    );
  }

  if (field.type === 'header') {
    const headerStyle = getHeaderStyle(field);
    const helpText = field.properties?.helpText;
    const showSectionTopRule = isFirstFieldInCanvas === false;
    const sectionShellClass = showSectionTopRule
      ? 'border-t-[3px] border-japhub-gray-dark pt-5'
      : isFirstFieldInCanvas === true
        ? 'pt-0.5 pb-1'
        : '';

    const titleInput = (
      <input
        type="text"
        value={editedLabel}
        onChange={(e) => onLabelChange?.(e.target.value)}
        onKeyDown={onKeyPress}
        onBlur={onLabelSave}
        className="w-full px-1 py-1 text-japhub-text bg-transparent border-0 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/50 font-semibold tracking-tight text-lg"
        autoFocus
        placeholder="Título da seção"
      />
    );

    const titleDisplay = (
      <h3
        className={`${
          headerStyle === 'minimal'
            ? 'text-lg font-semibold text-japhub-text tracking-tight'
            : headerStyle === 'card'
              ? 'text-base font-bold text-japhub-text'
              : 'text-lg font-semibold text-japhub-text tracking-tight'
        } ${!isPreview ? 'cursor-pointer select-none' : ''}`}
        onClick={(e) => {
          if (!isPreview) {
            e.stopPropagation();
            onStartEditing?.();
          }
        }}
      >
        <span>{field.label}</span>
      </h3>
    );

    const helpBlock =
      helpText != null && String(helpText).trim() !== '' ? (
        <p
          className={`leading-relaxed ${
            headerStyle === 'card' ? 'text-sm text-gray-600 mt-2' : 'text-sm text-gray-600 mt-1.5'
          }`}
        >
          {helpText}
        </p>
      ) : null;

    const inner =
      headerStyle === 'minimal' ? (
        <div className="pb-1">
          {isEditingLabel ? titleInput : titleDisplay}
          {helpBlock}
        </div>
      ) : headerStyle === 'card' ? (
        <div className="rounded-lg border-x border-gray-200/90 border-b-0 border-t-0 bg-gradient-to-br from-gray-50 to-gray-100/70 px-4 py-3 shadow-none">
          {isEditingLabel ? titleInput : titleDisplay}
          {helpBlock}
        </div>
      ) : (
        <div className="border-l-[3px] border-japhub-gray-dark pl-3.5 py-0.5">
          {isEditingLabel ? <div className="pl-0">{titleInput}</div> : titleDisplay}
          {helpBlock}
        </div>
      );

    return <div className={sectionShellClass}>{inner}</div>;
  }

  return (
    <div className="space-y-1.5">
      {/* Label */}
      {isEditingLabel ? (
        <input
          type="text"
          value={editedLabel}
          onChange={(e) => onLabelChange?.(e.target.value)}
          onKeyDown={onKeyPress}
          onBlur={onLabelSave}
          className="w-full px-0 py-0.5 text-sm font-medium text-japhub-text bg-transparent border-b-2 border-blue-500 focus:outline-none"
          autoFocus
          placeholder="Nome do campo"
        />
      ) : (
        <label 
          className={`flex items-center gap-1.5 text-sm font-medium text-japhub-text ${
            !isPreview ? 'cursor-pointer hover:text-japhub-text transition-colors select-none' : ''
          }`}
          onClick={(e) => {
            if (!isPreview) {
              e.stopPropagation();
              onStartEditing?.();
            }
          }}
        >
          <Icon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
          <span>{field.label}</span>
          {field.required && <span className="text-red-400 text-sm">*</span>}
        </label>
      )}

      {/* Input */}
      {renderField()}

      {/* Help Text */}
      {field.properties?.helpText && (
        <p className="text-sm text-gray-400 leading-relaxed">{field.properties.helpText}</p>
      )}
    </div>
  );
};
