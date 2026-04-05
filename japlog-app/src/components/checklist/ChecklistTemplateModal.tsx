import React, { useState } from 'react';
import { X, Plus, Trash2, GripVertical, Camera, Asterisk } from 'lucide-react';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import { vehicleApi } from '../../services/vehicleApi';
import type { ChecklistTemplate } from '../../types/vehicle';

export interface DraftSection {
  id: string;
  name: string;
  items: DraftItem[];
}

export interface DraftItem {
  id: string;
  name: string;
  isRequired: boolean;
  requiresPhoto: boolean;
}

interface ChecklistTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (template: ChecklistTemplate) => void;
}

function TogglePill({
  active,
  onToggle,
  label,
  icon: Icon,
  activeColor,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  icon: React.ElementType;
  activeColor: 'blue' | 'amber';
}) {
  const bg = active
    ? activeColor === 'blue'
      ? 'bg-blue-100 text-blue-800'
      : 'bg-amber-100 text-amber-800'
    : 'bg-neutral-100 text-neutral-500';
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors hover:opacity-90 ${bg}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

function generateDraftId(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const emptySection = (): DraftSection => ({
  id: generateDraftId(),
  name: '',
  items: [],
});

const emptyItem = (): DraftItem => ({
  id: generateDraftId(),
  name: '',
  isRequired: false,
  requiresPhoto: false,
});

export function ChecklistTemplateModal({ isOpen, onClose, onCreated }: ChecklistTemplateModalProps) {
  const [name, setName] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setIsActive(true);
    setSections([]);
    setExpandedSectionId(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const addSection = () => {
    const section = emptySection();
    setSections((prev) => [...prev, section]);
    setExpandedSectionId(section.id);
  };

  const updateSectionName = (sectionId: string, value: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, name: value } : s))
    );
  };

  const removeSection = (sectionId: string) => {
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
    if (expandedSectionId === sectionId) setExpandedSectionId(null);
  };

  const addItem = (sectionId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, items: [...s.items, emptyItem()] } : s
      )
    );
  };

  const updateItem = (
    sectionId: string,
    itemId: string,
    patch: Partial<DraftItem>
  ) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? {
              ...s,
              items: s.items.map((i) =>
                i.id === itemId ? { ...i, ...patch } : i
              ),
            }
          : s
      )
    );
  };

  const removeItem = (sectionId: string, itemId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? { ...s, items: s.items.filter((i) => i.id !== itemId) }
          : s
      )
    );
  };

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Informe o nome do template');
      return;
    }
    setSubmitting(true);
    try {
      const template = await vehicleApi.createChecklistTemplate({
        name: trimmedName,
        isActive,
      });
      for (const section of sections) {
        const sectionName = section.name.trim() || 'Seção';
        const createdSection = await vehicleApi.createChecklistTemplateSection(
          template.id,
          { name: sectionName }
        );
        for (const item of section.items) {
          const itemName = item.name.trim() || 'Item';
          await vehicleApi.createChecklistTemplateItem(createdSection.id, {
            name: itemName,
            isRequired: item.isRequired,
            requiresPhoto: item.requiresPhoto,
          });
        }
      }
      toast.success('Template criado');
      reset();
      onClose();
      onCreated(template);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao criar template');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        onClick={handleClose}
        aria-hidden
      />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-lg bg-white shadow-xl flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900">Criar template</h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100 transition-colors"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              Nome do template
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Definir nome para o template"
              className="w-full rounded-lg border border-neutral-200 px-3 py-2.5 text-sm focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-neutral-700">Ativo</span>
            <button
              type="button"
              role="switch"
              aria-checked={isActive}
              onClick={() => setIsActive((v) => !v)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors ${
                isActive ? 'bg-blue-600' : 'bg-neutral-200'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  isActive ? 'translate-x-5' : 'translate-x-0.5'
                }`}
                style={{ marginTop: 2 }}
              />
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-neutral-700">Seções e itens</span>
              <Button variant="outline" size="sm" onClick={addSection}>
                <Plus className="h-4 w-4 mr-1" /> Nova seção
              </Button>
            </div>

            {sections.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4 text-center border border-dashed border-neutral-200 rounded-lg">
                Nenhuma seção. Adicione uma seção e depois os itens (perguntas).
              </p>
            ) : (
              <div className="space-y-2">
                {sections.map((section) => (
                  <div
                    key={section.id}
                    className="border border-neutral-200 rounded-lg overflow-hidden"
                  >
                    <div
                      className="flex items-center gap-2 px-3 py-2.5 bg-neutral-50 cursor-pointer"
                      onClick={() =>
                        setExpandedSectionId((id) =>
                          id === section.id ? null : section.id
                        )
                      }
                    >
                      <input
                        type="text"
                        value={section.name}
                        onChange={(e) => {
                          e.stopPropagation();
                          updateSectionName(section.id, e.target.value);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        placeholder="Nome da seção"
                        className="flex-1 min-w-0 bg-transparent border-0 px-0 py-0 text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:ring-0"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSection(section.id);
                        }}
                        className="p-1 text-neutral-400 hover:text-red-500 rounded"
                        aria-label="Excluir seção"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {expandedSectionId === section.id && (
                      <div className="p-3 border-t border-neutral-100 space-y-2">
                        {section.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 p-2 rounded-lg bg-white border border-neutral-100"
                          >
                            <GripVertical className="h-4 w-4 text-neutral-300 shrink-0" />
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) =>
                                updateItem(section.id, item.id, {
                                  name: e.target.value,
                                })
                              }
                              placeholder="Digite sua pergunta"
                              className="flex-1 min-w-0 rounded border border-neutral-200 px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-japhub-gray-dark/30 focus:border-japhub-gray-dark"
                            />
                            <div className="flex items-center gap-1.5 shrink-0">
                              <TogglePill
                                active={item.requiresPhoto}
                                onToggle={() =>
                                  updateItem(section.id, item.id, {
                                    requiresPhoto: !item.requiresPhoto,
                                  })
                                }
                                label="Foto"
                                icon={Camera}
                                activeColor="blue"
                              />
                              <TogglePill
                                active={item.isRequired}
                                onToggle={() =>
                                  updateItem(section.id, item.id, {
                                    isRequired: !item.isRequired,
                                  })
                                }
                                label="Obrigatório"
                                icon={Asterisk}
                                activeColor="amber"
                              />
                              <button
                                type="button"
                                onClick={() => removeItem(section.id, item.id)}
                                className="p-1.5 text-neutral-400 hover:text-red-500 rounded"
                                aria-label="Excluir item"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-neutral-500"
                          onClick={() => addItem(section.id)}
                        >
                          <Plus className="h-4 w-4 mr-1" /> Adicionar item
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-2 justify-end px-6 py-4 border-t border-neutral-200 bg-neutral-50">
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !name.trim()}
            isLoading={submitting}
          >
            Criar template
          </Button>
        </div>
      </div>
    </div>
  );
}
