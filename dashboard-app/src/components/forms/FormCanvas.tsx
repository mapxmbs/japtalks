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
      {/* Drop indicator - design system japhub-gray-dark */}
      {showDropIndicator && (
        <div className="relative h-1 -my-0.5 z-10">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-japhub-gray-dark rounded-full" />
          <span className="absolute left-1/2 -translate-x-1/2 -top-2.5 px-2 py-0.5 bg-japhub-gray-dark text-white text-[10px] font-semibold rounded-full whitespace-nowrap">
            Inserir aqui
          </span>
        </div>
      )}

      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        className={`group relative transition-all duration-200 ${
          field.type === 'header' || field.type === 'display_image'
            ? `rounded-lg border-0 shadow-none bg-transparent ${
                isSelected
                  ? 'ring-2 ring-inset ring-japhub-gray-dark/30 bg-japhub-gray-light/25'
                  : ''
              } ${
                isDragging || isSortableDragging ? 'opacity-30 scale-[0.98]' : ''
              } ${
                isDropTarget && !isDragging && !isSortableDragging
                  ? 'ring-2 ring-inset ring-japhub-gray-dark bg-japhub-gray-light/40'
                  : ''
              }`
            : `rounded-xl border-2 bg-white ${
                isSelected
                  ? 'border-japhub-gray-dark shadow-card bg-japhub-gray-light/30'
                  : 'border-gray-300 hover:border-japhub-gray-dark'
              } ${
                isDragging || isSortableDragging ? 'opacity-30 scale-[0.98]' : ''
              } ${
                isDropTarget && !isDragging && !isSortableDragging
                  ? 'border-japhub-gray-dark bg-japhub-gray-light/50'
                  : ''
              }`
        }`}
        onClick={handleFieldClick}
      >
        <div className="flex items-start gap-0">
          {/* Drag Handle + Index - design system */}
          <div
            {...listeners}
            data-drag-handle
            className={`flex-shrink-0 flex flex-col items-center py-4 px-2 border-r border-gray-300 transition-colors cursor-grab active:cursor-grabbing select-none ${
              isSelected ? 'bg-japhub-gray-light' : 'bg-japhub-gray-light/50 group-hover:bg-japhub-gray-light'
            }`}
            title="Arrastar para reordenar"
            style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' }}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
          >
            <GripVertical className={`h-4 w-4 transition-colors ${
              isSelected ? 'text-japhub-gray-dark' : 'text-japhub-gray-medium group-hover:text-japhub-gray-dark'
            }`} strokeWidth={2} />
            <span className={`text-[10px] font-mono mt-1 ${
              isSelected ? 'text-japhub-gray-dark' : 'text-japhub-gray-medium'
            }`}>
              {index + 1}
            </span>
          </div>

          {/* Field Content */}
          <div className={`flex-1 min-w-0 ${field.type === 'header' || field.type === 'display_image' ? 'px-4 py-3' : 'p-4'}`}>
            <FormFieldComponent
              field={field}
              isSelected={isSelected}
              isPreview={false}
              isFirstFieldInCanvas={index === 0}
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

          {/* Actions - design system accent-error para destrutivo */}
          <div className={`flex-shrink-0 flex flex-col gap-1 p-2 transition-opacity duration-150 ${
            isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteField(field.id);
              }}
              className="btn btn-ghost p-1.5 rounded-lg text-japhub-gray-medium hover:text-accent-error hover:bg-red-50"
              title="Excluir campo"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Required indicator - accent contextual */}
        {field.required && (
          <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-accent-error rounded-full" title="Campo obrigatório" />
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
        {/* Card Informações do Formulário (estilo Inbox: fundo claro, sombra) */}
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden mb-8 shadow-md">
          <div className="p-5 relative z-10">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center">
                <FileText className="h-4 w-4 text-japhub-gray-dark" strokeWidth={2} />
              </div>
              <span className="text-xs font-bold text-japhub-gray-dark uppercase tracking-widest">
                Informações do Formulário
              </span>
            </div>
            <input
              type="text"
              value={formTitle}
              onChange={(e) => onUpdateTitle?.(e.target.value)}
              placeholder="Título do formulário"
              className="w-full text-lg font-bold text-japhub-text bg-transparent border-0 border-b border-gray-200 pb-2 focus:border-japhub-gray-dark focus:outline-none focus:ring-0 placeholder:text-japhub-gray-medium transition-colors"
            />
            <textarea
              value={formDescription}
              onChange={(e) => onUpdateDescription?.(e.target.value)}
              placeholder="Adicione uma descrição (opcional)"
              rows={2}
              className="w-full text-sm text-japhub-text bg-transparent border-0 border-b border-gray-200 py-2.5 mt-3 focus:border-japhub-gray-dark focus:outline-none focus:ring-0 resize-none placeholder:text-japhub-gray-medium transition-colors"
            />
          </div>
          <div className="px-5 py-2.5 border-t border-gray-100 bg-gray-50/80">
            <span className="text-xs font-semibold text-japhub-gray-medium">
              {fields.length} campo{fields.length !== 1 ? 's' : ''} adicionado{fields.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Área de drop (estilo Inbox: fundo claro, borda tracejada, sombra) */}
        <div
          ref={setNodeRef}
          id="form-canvas"
          className={`relative flex-1 flex flex-col min-h-[380px] transition-all duration-200 rounded-xl ${
            isDraggingFromPalette
              ? isOverFormCanvas
                ? 'ring-2 ring-japhub-gray-dark/40 ring-offset-2 ring-offset-white'
                : 'ring-2 ring-gray-300 ring-offset-2 ring-offset-white'
              : ''
          }`}
        >
          {fields.length === 0 ? (
            <div className={`flex-1 flex flex-col items-center justify-center text-center min-h-[320px] border-2 border-dashed rounded-xl p-10 transition-all duration-200 bg-gray-50/80 border-gray-200 shadow-inner ${
              isDraggingFromPalette && isOver
                ? 'border-japhub-gray-dark bg-gray-100'
                : ''
            }`}>
              {isDraggingFromPalette ? (
                <>
                  <div className="w-16 h-16 rounded-xl bg-white border border-gray-200 flex items-center justify-center mb-4 animate-bounce shadow-md">
                    <Plus className="h-8 w-8 text-japhub-gray-dark" strokeWidth={2.5} />
                  </div>
                  <h3 className="text-lg font-bold text-japhub-text mb-1.5">Solte aqui para adicionar</h3>
                  <p className="text-sm text-japhub-gray-medium max-w-sm">O campo será adicionado ao formulário</p>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-xl bg-white border border-gray-200 flex items-center justify-center mb-4 shadow-sm">
                    <Plus className="h-8 w-8 text-japhub-gray-medium" strokeWidth={2} />
                  </div>
                  <h3 className="text-lg font-bold text-japhub-text mb-1.5">Nenhum campo adicionado</h3>
                  <p className="text-sm text-japhub-gray-medium max-w-sm leading-relaxed">
                    Arraste campos da paleta à esquerda ou clique neles para adicionar ao formulário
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
              
              {/* End of list drop indicator - design system */}
              {isDraggingFromPalette && isOver && overId === 'form-canvas' && !fields.some(f => f.id === overId) && (
                <div className="relative h-1 z-10">
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-japhub-gray-dark rounded-full" />
                  <span className="absolute left-1/2 -translate-x-1/2 -top-2.5 px-2 py-0.5 bg-japhub-gray-dark text-white text-[10px] font-semibold rounded-full whitespace-nowrap">
                    Adicionar no final
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {fields.length > 0 && (
          <div className="rounded-xl border border-gray-200 bg-white mt-6 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-japhub-gray-medium">
                {fields.filter(f => f.required).length} obrigatório{fields.filter(f => f.required).length !== 1 ? 's' : ''} de {fields.length}
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-gray-100 border border-gray-200 text-japhub-text text-sm font-semibold cursor-default pointer-events-none">
                Enviar Formulário
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
