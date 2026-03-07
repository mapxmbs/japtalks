import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FormField } from '../../types/form';
import { FormFieldComponent } from './FormFieldComponent';
import { GripVertical, Trash2, Plus, FileText } from 'lucide-react';

interface FormCanvasProps {
  fields: FormField[];
  selectedField: FormField | null;
  onSelectField: (field: FormField | null) => void;
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
  onDeleteField: (fieldId: string) => void;
  onMoveField: (dragIndex: number, hoverIndex: number) => void;
  activeId?: string | null;
  overId?: string | null;
  formTitle?: string;
  formDescription?: string;
  onUpdateTitle?: (title: string) => void;
  onUpdateDescription?: (description: string) => void;
}

interface SortableFieldProps {
  field: FormField;
  index: number;
  isSelected: boolean;
  onSelectField: (field: FormField | null) => void;
  onUpdateField: (fieldId: string, updates: Partial<FormField>) => void;
  onDeleteField: (fieldId: string) => void;
  isDragging?: boolean;
  isOver?: boolean;
  isDropTarget?: boolean;
}

const SortableField: React.FC<SortableFieldProps> = ({
  field,
  index,
  isSelected,
  onSelectField,
  onUpdateField,
  onDeleteField,
  isDragging = false,
  isOver = false,
  isDropTarget = false,
}) => {
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [editedLabel, setEditedLabel] = useState(field.label);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const showDropIndicator = isOver && !isDragging && !isSortableDragging;

  const handleFieldClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) return;
    onSelectField(field);
  };

  const handleLabelChange = (newLabel: string) => {
    setEditedLabel(newLabel);
    if (newLabel.trim()) {
      onUpdateField(field.id, { label: newLabel });
    }
  };

  const handleSaveLabel = () => {
    if (editedLabel.trim()) {
      onUpdateField(field.id, { label: editedLabel.trim() });
    } else {
      setEditedLabel(field.label);
    }
    setIsEditingLabel(false);
  };

  const handleCancelEdit = () => {
    onUpdateField(field.id, { label: field.label });
    setEditedLabel(field.label);
    setIsEditingLabel(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSaveLabel();
    else if (e.key === 'Escape') handleCancelEdit();
  };

  return (
    <>
      {/* Drop indicator line */}
      {showDropIndicator && (
        <div className="relative h-1 -my-0.5 z-10">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-japhub-gray-dark rounded-full" />
          <div className="absolute left-1/2 -translate-x-1/2 -top-2.5 px-2 py-0.5 bg-japhub-gray-dark text-white text-[10px] font-medium rounded-full whitespace-nowrap">
            Inserir aqui
          </div>
        </div>
      )}

      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        className={`group relative transition-all duration-200 rounded-lg border bg-white ${
          isSelected
            ? 'border-blue-500 shadow-[0_0_0_1px_rgb(59,130,246)] bg-blue-50/30'
            : 'border-gray-200 hover:border-gray-200'
        } ${
          isDragging || isSortableDragging
            ? 'opacity-30 scale-[0.98]' 
            : ''
        } ${
          isDropTarget && !isDragging && !isSortableDragging
            ? 'border-blue-300 bg-blue-50/20'
            : ''
        }`}
        onClick={handleFieldClick}
      >
        <div className="flex items-start gap-0">
          {/* Drag Handle + Index */}
          <div
            {...listeners}
            data-drag-handle
            className={`flex-shrink-0 flex flex-col items-center py-4 px-2 border-r transition-colors cursor-grab active:cursor-grabbing select-none ${
              isSelected ? 'border-gray-200 bg-blue-50/50' : 'border-gray-100 bg-japhub-gray-light/50 group-hover:bg-japhub-gray-light'
            }`}
            title="Arrastar para reordenar"
            style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' }}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          >
            <GripVertical className={`h-4 w-4 transition-colors ${
              isSelected ? 'text-blue-400' : 'text-gray-300 group-hover:text-gray-400'
            }`} />
            <span className={`text-[10px] font-mono mt-1 ${
              isSelected ? 'text-blue-500' : 'text-gray-300'
            }`}>
              {index + 1}
            </span>
          </div>

          {/* Field Content */}
          <div className="flex-1 min-w-0 p-4">
            <FormFieldComponent
              field={field}
              isSelected={isSelected}
              isPreview={false}
              isEditingLabel={isEditingLabel}
              editedLabel={editedLabel}
              onLabelChange={handleLabelChange}
              onLabelSave={handleSaveLabel}
              onLabelCancel={handleCancelEdit}
              onKeyPress={handleKeyPress}
              onStartEditing={() => {
                setIsEditingLabel(true);
                setEditedLabel(field.label);
              }}
              onChange={() => {}}
            />
          </div>

          {/* Actions */}
          <div className={`flex-shrink-0 flex flex-col gap-1 p-2 transition-opacity duration-150 ${
            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteField(field.id);
              }}
              className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Excluir campo"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Required indicator */}
        {field.required && (
          <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-400 rounded-full" title="Campo obrigatório" />
        )}
      </div>
    </>
  );
};

export const FormCanvas: React.FC<FormCanvasProps> = ({
  fields,
  selectedField,
  onSelectField,
  onUpdateField,
  onDeleteField,
  onMoveField,
  activeId = null,
  overId = null,
  formTitle = '',
  formDescription = '',
  onUpdateTitle,
  onUpdateDescription,
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: 'form-canvas',
    data: {
      isDropZone: true,
      type: 'form-canvas'
    }
  });

  const isDraggingFromPalette = activeId && !fields.some(f => f.id === activeId);
  const isDraggingExistingField = activeId && fields.some(f => f.id === activeId);
  const isOverFormCanvas = isOver || (overId && (overId === 'form-canvas' || fields.some(f => f.id === overId)));

  return (
    <div className="h-full">
      <div className="max-w-2xl mx-auto flex flex-col w-full">
        {/* Form Header */}
        <div className="bg-white rounded-xl border border-gray-200 mb-6 overflow-hidden">
          <div className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="h-4 w-4 text-gray-400" />
              <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Informações do Formulário
              </span>
            </div>
            
            <input
              type="text"
              value={formTitle}
              onChange={(e) => onUpdateTitle?.(e.target.value)}
              placeholder="Título do formulário"
              className="w-full text-lg font-semibold text-japhub-black bg-transparent border-0 border-b border-transparent hover:border-gray-200 focus:border-blue-500 px-0 py-1.5 focus:outline-none focus:ring-0 transition-colors placeholder:text-gray-300"
            />
            
            <textarea
              value={formDescription}
              onChange={(e) => onUpdateDescription?.(e.target.value)}
              placeholder="Adicione uma descrição..."
              rows={1}
              className="w-full text-sm text-japhub-gray-medium bg-transparent border-0 border-b border-transparent hover:border-gray-200 focus:border-blue-500 px-0 py-1.5 mt-2 focus:outline-none focus:ring-0 transition-colors resize-none placeholder:text-gray-300"
            />
          </div>
          
          <div className="px-5 py-2 bg-japhub-gray-light border-t border-gray-100">
            <span className="text-[11px] text-gray-400">
              {fields.length} campo{fields.length !== 1 ? 's' : ''} adicionado{fields.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Fields Drop Zone */}
        <div 
          ref={setNodeRef}
          id="form-canvas"
          className={`relative flex-1 flex flex-col min-h-[400px] transition-all duration-200 rounded-xl ${
            isDraggingFromPalette
              ? isOverFormCanvas
                ? 'bg-blue-50/50 ring-2 ring-blue-400 ring-offset-2'
                : 'bg-blue-50/20 ring-2 ring-blue-200 ring-offset-2'
              : ''
          }`}
        >
          {fields.length === 0 ? (
            <div className={`flex-1 flex flex-col items-center justify-center text-center border-2 border-dashed rounded-xl p-10 transition-all duration-200 ${
              isDraggingFromPalette 
                ? isOver
                  ? 'border-blue-400 bg-blue-50/50' 
                  : 'border-blue-300 bg-blue-50/20'
                : 'border-gray-200 bg-white'
            }`}>
              {isDraggingFromPalette ? (
                <>
                  <div className="w-14 h-14 rounded-xl bg-blue-100 flex items-center justify-center mb-4 animate-bounce">
                    <Plus className="h-7 w-7 text-blue-500" />
                  </div>
                  <h3 className="text-base font-semibold text-japhub-gray-dark mb-1">
                    Solte aqui para adicionar
                  </h3>
                  <p className="text-sm text-blue-500">
                    O campo será adicionado ao formulário
                  </p>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-xl bg-japhub-gray-light flex items-center justify-center mb-4">
                    <Plus className="h-7 w-7 text-gray-400" />
                  </div>
                  <h3 className="text-base font-semibold text-japhub-gray-dark mb-1">
                    Nenhum campo adicionado
                  </h3>
                  <p className="text-sm text-gray-400 max-w-xs">
                    Arraste campos da paleta lateral ou clique neles para adicionar ao formulário
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {fields.map((field, index) => {
                const isFieldBeingDragged = activeId === field.id;
                const isFieldBeingHovered = Boolean(overId === field.id && (isDraggingFromPalette || isDraggingExistingField));
                
                return (
                  <SortableField
                    key={field.id}
                    field={field}
                    index={index}
                    isSelected={selectedField?.id === field.id}
                    onSelectField={onSelectField}
                    onUpdateField={onUpdateField}
                    onDeleteField={onDeleteField}
                    isDragging={isFieldBeingDragged}
                    isOver={isFieldBeingHovered}
                    isDropTarget={isFieldBeingHovered}
                  />
                );
              })}
              
              {/* End of list drop indicator */}
              {isDraggingFromPalette && isOver && overId === 'form-canvas' && !fields.some(f => f.id === overId) && (
                <div className="relative h-1 z-10">
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-emerald-500 rounded-full" />
                  <div className="absolute left-1/2 -translate-x-1/2 -top-2.5 px-2 py-0.5 bg-emerald-500 text-white text-[10px] font-medium rounded-full whitespace-nowrap">
                    Adicionar no final
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Form Footer preview */}
        {fields.length > 0 && (
          <div className="mt-6 bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-400">
                {fields.filter(f => f.required).length} obrigatório{fields.filter(f => f.required).length !== 1 ? 's' : ''} de {fields.length}
              </span>
              <div className="px-4 py-2 bg-japhub-gray-dark text-white text-sm font-medium rounded-lg opacity-60 cursor-default">
                Enviar Formulário
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
