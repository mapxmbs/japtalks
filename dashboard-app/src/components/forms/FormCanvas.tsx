import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { FormField } from '../../types/form';
import { FormFieldComponent } from './FormFieldComponent';
import { Plus, GripVertical, ArrowDown, FileText } from 'lucide-react';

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

  // Determina se deve mostrar o placeholder de drop
  // Mostra quando está sobre este campo (tanto para reordenar quanto para inserir novo)
  const showDropPlaceholder = isOver && !isDragging && !isSortableDragging;

  const handleFieldClick = (e: React.MouseEvent) => {
    // Previne seleção se clicou no drag handle
    if ((e.target as HTMLElement).closest('[data-drag-handle]')) {
      return;
    }
    onSelectField(field);
  };


  const handleLabelChange = (newLabel: string) => {
    setEditedLabel(newLabel);
    // Atualizar o label em tempo real enquanto digita
    if (newLabel.trim()) {
      onUpdateField(field.id, { label: newLabel });
    }
  };

  const handleSaveLabel = () => {
    // Apenas finaliza a edição, o label já foi atualizado em tempo real
    if (editedLabel.trim()) {
      onUpdateField(field.id, { label: editedLabel.trim() });
    } else {
      // Se ficou vazio, restaura o label anterior
      setEditedLabel(field.label);
    }
    setIsEditingLabel(false);
  };

  const handleCancelEdit = () => {
    // Restaura o label original
    onUpdateField(field.id, { label: field.label });
    setEditedLabel(field.label);
    setIsEditingLabel(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveLabel();
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };

  return (
    <>
      {/* Placeholder de drop com linha de inserção */}
      {showDropPlaceholder && (
        <div className="relative mb-4 -mt-2">
          {/* Linha de inserção superior */}
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-full shadow-lg shadow-blue-500/50 animate-pulse"></div>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-full shadow-lg text-sm font-semibold whitespace-nowrap animate-bounce">
              <ArrowDown className="h-4 w-4" />
              <span>Inserir aqui</span>
            </div>
            <div className="flex-1 h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent rounded-full shadow-lg shadow-blue-500/50 animate-pulse"></div>
          </div>
        </div>
      )}

      {/* ELEMENTO SORTABLE CORRIGIDO - Separando listeners de drag */}
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        className={`relative group transition-all duration-300 bg-white border-2 border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-lg ${
          isSelected
            ? 'ring-2 ring-blue-500 ring-offset-2 shadow-xl scale-[1.02] border-blue-300'
            : 'hover:ring-1 hover:ring-gray-300 hover:border-gray-300'
        } ${
          isDragging || isSortableDragging
            ? 'opacity-40 shadow-2xl scale-95 rotate-1 blur-[1px]' 
            : ''
        } ${
          isDropTarget
            ? 'ring-2 ring-blue-400 ring-offset-2 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-300 scale-[1.01]'
            : ''
        } ${
          isOver && !isDragging && !isSortableDragging
            ? 'ring-2 ring-blue-300 bg-blue-50/30'
            : ''
        }`}
        onClick={handleFieldClick}
      >
        {/* Drag Handle melhorado */}
        <div
          {...listeners}
          data-drag-handle
          className={`absolute -left-12 top-1/2 -translate-y-1/2 transition-all duration-300 ${
            isDragging || isSortableDragging
              ? 'opacity-100 scale-110 shadow-lg'
              : 'opacity-0 group-hover:opacity-100'
          } cursor-grab active:cursor-grabbing p-2 rounded-xl bg-white border border-gray-200 hover:bg-blue-50 hover:border-blue-300 hover:scale-105 select-none shadow-sm`}
          title="Arrastar para reordenar"
          style={{
            userSelect: 'none',
            WebkitUserSelect: 'none',
            MozUserSelect: 'none',
            msUserSelect: 'none'
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          <GripVertical 
            className={`h-5 w-5 transition-colors ${
              isDragging || isSortableDragging 
                ? 'text-blue-600' 
                : 'text-gray-500 group-hover:text-blue-600'
            }`} 
          />
        </div>

        {/* Field Index - CORRIGIDO: Removido transform problemático */}
        <div className={`absolute -left-10 top-1/2 -translate-y-1/2 text-xs font-mono transition-colors ${
          isSelected ? 'text-blue-600 font-bold' : 'text-gray-400'
        }`}>
          {index + 1}
        </div>

        {/* Campo principal */}
        <div className={`transition-all duration-200 ${
          isDragging || isSortableDragging ? 'opacity-50' : ''
        }`}>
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
            onChange={() => {
              // Em modo de construção, não precisamos lidar com mudanças de valor
            }}
          />
        </div>
        
        {/* Field Actions melhoradas */}
        {isSelected && (
          <div className={`absolute -top-3 -right-3 flex space-x-2 transition-all duration-300 ${
            isDragging || isSortableDragging ? 'opacity-0' : 'opacity-0 group-hover:opacity-100'
          }`}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteField(field.id);
              }}
              className="p-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 transition-all duration-200 hover:scale-110 shadow-lg hover:shadow-xl border border-red-400"
              title="Excluir campo"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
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
  formTitle = 'Formulário de Exemplo',
  formDescription = 'Arraste campos da paleta para cá ou clique nos campos existentes para editá-los',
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

  // Determina se está arrastando um campo da paleta
  const isDraggingFromPalette = activeId && !fields.some(f => f.id === activeId);
  
  // Determina se está arrastando um campo existente
  const isDraggingExistingField = activeId && fields.some(f => f.id === activeId);
  
  // Determina se está sobre a zona de drop (form-canvas OU sobre qualquer campo)
  // Isso garante que a zona fique azul mesmo quando passa sobre campos
  const isOverFormCanvas = isOver || (overId && (overId === 'form-canvas' || fields.some(f => f.id === overId)));

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto formbuilder-scroll form-canvas-scroll">
        <div className="p-6">
          <div className="max-w-4xl mx-auto flex flex-col w-full">
            {/* Form Header Editável - Versão Otimizada */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-8 flex-shrink-0 shadow-sm hover:shadow-lg hover:shadow-blue-100/50 hover:border-blue-100 transition-all duration-300">
              {/* Cabeçalho com ícone */}
              <div className="flex items-center space-x-2 mb-3">
                <FileText className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-semibold text-gray-700">Informações do Formulário</h3>
              </div>
              
              {/* Linha divisória */}
              <div className="h-px bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 mb-4"></div>
              
              {/* Título editável */}
              <input
                type="text"
                value={formTitle}
                onChange={(e) => onUpdateTitle?.(e.target.value)}
                placeholder="Título do formulário"
                className="w-full text-xl font-semibold text-gray-900 bg-white border border-gray-200 rounded-lg px-4 py-2.5 mb-4 placeholder-gray-400 hover:border-blue-200 hover:bg-blue-50/30 transition-all duration-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              />
              
              {/* Descrição editável */}
              <textarea
                value={formDescription}
                onChange={(e) => onUpdateDescription?.(e.target.value)}
                placeholder="Descrição do formulário"
                rows={2}
                className="w-full text-sm text-gray-700 bg-white border border-gray-200 rounded-lg px-4 py-2.5 mb-4 placeholder-gray-400 resize-none leading-relaxed hover:border-blue-200 hover:bg-blue-50/30 transition-all duration-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-50"
              />
              
              {/* Footer informativo */}
              <div className="flex items-center space-x-2 text-xs text-gray-500">
                <div className="flex items-center space-x-1.5">
                  <svg className="h-3.5 w-3.5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium text-blue-700">{fields.length} campo{fields.length !== 1 ? 's' : ''}</span>
                </div>
                <span className="text-gray-300">•</span>
                <span className="text-gray-500">Edite as informações acima</span>
              </div>
            </div>

            {/* Form Fields Drop Zone - TUDO DENTRO DA ZONA TRACEJADA */}
            <div 
              ref={setNodeRef}
              id="form-canvas"
              className={`relative flex-1 flex flex-col min-h-[600px] transition-all duration-300 rounded-xl border-2 border-dashed ${
                isOverFormCanvas && isDraggingFromPalette
                  ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-400 shadow-lg shadow-blue-200/50 scale-[1.01]' 
                  : isDraggingFromPalette
                  ? 'bg-white border-blue-300 shadow-md'
                  : 'bg-white border-gray-200'
              }`}
            >
              {/* Feedback visual quando está arrastando e sobre a zona (só na área vazia) */}
              {isDraggingFromPalette && isOver && fields.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-blue-50/50 rounded-xl">
                  <div className="bg-white rounded-xl px-6 py-4 shadow-lg border-2 border-blue-400">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center animate-bounce">
                        <Plus className="h-5 w-5 text-white" />
                      </div>
                      <div className="text-blue-700 font-semibold">
                        Solte aqui para adicionar o campo
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Container principal com padding */}
              <div className="flex-1 flex flex-col p-6">
                {fields.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
                      <Plus className="h-8 w-8 text-gray-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      Nenhum campo adicionado
                    </h3>
                    <p className="text-gray-500 mb-6 max-w-md">
                      Arraste campos da paleta para cá ou clique para adicionar
                    </p>
                    <div className="inline-flex items-center space-x-2 px-4 py-2 rounded-full text-sm bg-gray-100 text-gray-500">
                      <span>💡</span>
                      <span>Dica: Arraste os campos da paleta para o formulário</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col">
                    {/* Lista de campos com área de drop expandida */}
                    <div className="space-y-4 pb-6 relative">
                      {fields.map((field, index) => {
                        const isFieldBeingDragged = activeId === field.id;
                        // Mostra hover se está sobre este campo (tanto de paleta quanto reordenação)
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
                      
                      {/* Indicador de drop no final da lista - só mostra se NÃO está sobre nenhum campo */}
                      {isDraggingFromPalette && isOver && overId === 'form-canvas' && !fields.some(f => f.id === overId) && (
                        <div className="mt-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent rounded-full shadow-lg shadow-green-500/50 animate-pulse"></div>
                            <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-full shadow-lg text-sm font-semibold whitespace-nowrap animate-bounce">
                              <Plus className="h-4 w-4" />
                              <span>Adicionar no final</span>
                            </div>
                            <div className="flex-1 h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent rounded-full shadow-lg shadow-green-500/50 animate-pulse"></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Form Footer */}
            {fields.length > 0 && (
              <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6 flex-shrink-0 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-500">
                    {fields.length} campo{fields.length !== 1 ? 's' : ''} adicionado{fields.length !== 1 ? 's' : ''}
                  </div>
                  <button className="btn btn-primary btn-md">
                    Enviar Formulário
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};