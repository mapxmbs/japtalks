import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Plus, Trash2, GripVertical, Camera, Asterisk } from 'lucide-react';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import { vehicleApi } from '../../services/vehicleApi';
import type {
  ChecklistTemplate,
  ChecklistSection,
  ChecklistTemplateItem,
} from '../../types/vehicle';

interface ChecklistTemplateDrawerProps {
  template: ChecklistTemplate;
  onClose: () => void;
  onUpdated?: (template: ChecklistTemplate) => void;
}

function TogglePill({
  active,
  onToggle,
  label,
  icon: Icon,
  activeColor,
  disabled,
}: {
  active: boolean;
  onToggle: () => void;
  label: string;
  icon: React.ElementType;
  activeColor: 'blue' | 'amber';
  disabled?: boolean;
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
      disabled={disabled}
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-colors hover:opacity-90 disabled:opacity-50 ${bg}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

export function ChecklistTemplateDrawer({
  template,
  onClose,
  onUpdated,
}: ChecklistTemplateDrawerProps) {
  const [sections, setSections] = useState<ChecklistSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [templateName, setTemplateName] = useState(template.name);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editingSectionName, setEditingSectionName] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemName, setEditingItemName] = useState('');
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const secs = await vehicleApi.listChecklistTemplateSections(template.id);
      setSections(secs);
      if (secs.length > 0 && !expandedSectionId)
        setExpandedSectionId(secs[0].id);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [template.id]);

  useEffect(() => {
    setTemplateName(template.name);
  }, [template.name]);

  const handleSaveTemplateName = async () => {
    const name = templateName.trim();
    if (!name || name === template.name) return;
    setUpdatingId(template.id);
    try {
      const updated = await vehicleApi.updateChecklistTemplate(template.id, { name });
      setTemplateName(updated.name);
      onUpdated?.(updated);
      toast.success('Nome atualizado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async () => {
    setUpdatingId(template.id);
    try {
      const updated = await vehicleApi.updateChecklistTemplate(template.id, {
        isActive: !template.isActive,
      });
      onUpdated?.(updated);
      toast.success(updated.isActive ? 'Template ativado' : 'Template desativado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddSection = async () => {
    const name = 'Nova seção';
    setUpdatingId('new-section');
    try {
      const section = await vehicleApi.createChecklistTemplateSection(template.id, { name });
      setSections((prev) => [...prev, section]);
      setExpandedSectionId(section.id);
      toast.success('Seção criada');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao criar seção');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveSectionName = async (sectionId: string) => {
    const name = (editingSectionId === sectionId ? editingSectionName : '').trim();
    if (!name) {
      setEditingSectionId(null);
      return;
    }
    setUpdatingId(sectionId);
    try {
      const updated = await vehicleApi.updateChecklistTemplateSection(sectionId, { name });
      setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, name: updated.name } : s)));
      setEditingSectionId(null);
      setEditingSectionName('');
      toast.success('Seção atualizada');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar seção');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!window.confirm('Excluir esta seção e todos os itens?')) return;
    setUpdatingId(sectionId);
    try {
      await vehicleApi.deleteChecklistTemplateSection(sectionId);
      setSections((prev) => prev.filter((s) => s.id !== sectionId));
      if (expandedSectionId === sectionId) setExpandedSectionId(null);
      toast.success('Seção excluída');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddItem = async (sectionId: string) => {
    setUpdatingId(sectionId);
    try {
      const item = await vehicleApi.createChecklistTemplateItem(sectionId, {
        name: 'Novo item',
        isRequired: false,
        requiresPhoto: false,
      });
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId ? { ...s, items: [...(s.items ?? []), item] } : s
        )
      );
      toast.success('Item adicionado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao adicionar item');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveItemName = async (itemId: string, sectionId: string) => {
    const name = (editingItemId === itemId ? editingItemName : '').trim();
    if (!name) {
      setEditingItemId(null);
      return;
    }
    setUpdatingId(itemId);
    try {
      const updated = await vehicleApi.updateChecklistTemplateItem(itemId, { name });
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, items: (s.items ?? []).map((i) => (i.id === itemId ? { ...i, name: updated.name } : i)) }
            : s
        )
      );
      setEditingItemId(null);
      setEditingItemName('');
      toast.success('Item atualizado');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar item');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleItemRequired = async (item: ChecklistTemplateItem, sectionId: string) => {
    setUpdatingId(item.id);
    try {
      const updated = await vehicleApi.updateChecklistTemplateItem(item.id, { isRequired: !item.isRequired });
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, items: (s.items ?? []).map((i) => (i.id === item.id ? { ...i, isRequired: updated.isRequired } : i)) }
            : s
        )
      );
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleItemPhoto = async (item: ChecklistTemplateItem, sectionId: string) => {
    setUpdatingId(item.id);
    try {
      const updated = await vehicleApi.updateChecklistTemplateItem(item.id, { requiresPhoto: !item.requiresPhoto });
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? { ...s, items: (s.items ?? []).map((i) => (i.id === item.id ? { ...i, requiresPhoto: updated.requiresPhoto } : i)) }
            : s
        )
      );
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao atualizar');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteItem = async (itemId: string, sectionId: string) => {
    if (!window.confirm('Excluir este item?')) return;
    setUpdatingId(itemId);
    try {
      await vehicleApi.deleteChecklistTemplateItem(itemId);
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId ? { ...s, items: (s.items ?? []).filter((i) => i.id !== itemId) } : s
        )
      );
      toast.success('Item excluído');
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao excluir');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!template) return null;

  const drawer = (
    <div className="fixed inset-0 z-50 overflow-hidden" style={{ top: 0, left: 0, right: 0, bottom: 0 }}>
      <div className="absolute inset-0 bg-black/50 transition-opacity" onClick={onClose} aria-hidden />
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-[520px] bg-white shadow-xl flex flex-col">
        <div
          className="flex items-center justify-between gap-2 px-6 py-4 border-b border-neutral-200 shrink-0"
          style={{ paddingTop: 'max(1rem, env(safe-area-inset-top, 0px))' }}
        >
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              onBlur={handleSaveTemplateName}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              disabled={updatingId === template.id}
              className="w-full text-lg font-semibold text-neutral-900 bg-transparent border-0 border-b border-transparent hover:border-neutral-200 focus:border-japhub-gray-dark focus:ring-0 px-0 py-0"
            />
            <div className="flex items-center gap-2 mt-1">
              <button
                type="button"
                onClick={handleToggleActive}
                disabled={updatingId === template.id}
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  template.isActive ? 'bg-green-100 text-green-800' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {template.isActive ? 'Ativo' : 'Inativo'}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 rounded-lg hover:bg-neutral-100"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <p className="text-sm text-neutral-500">Carregando seções...</p>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={handleAddSection} disabled={updatingId === 'new-section'}>
                  <Plus className="h-4 w-4 mr-1" /> Nova seção
                </Button>
              </div>

              {sections.length === 0 ? (
                <p className="text-sm text-neutral-500 py-6 text-center border border-dashed border-neutral-200 rounded-lg">
                  Nenhuma seção. Adicione uma seção e depois os itens.
                </p>
              ) : (
                <div className="space-y-2">
                  {sections.map((section) => (
                    <div key={section.id} className="border border-neutral-200 rounded-lg overflow-hidden">
                      <div
                        className="flex items-center gap-2 px-3 py-2.5 bg-neutral-50 cursor-pointer"
                        onClick={() => setExpandedSectionId((id) => (id === section.id ? null : section.id))}
                      >
                        {editingSectionId === section.id ? (
                          <input
                            type="text"
                            value={editingSectionName}
                            onChange={(e) => setEditingSectionName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveSectionName(section.id);
                              if (e.key === 'Escape') {
                                setEditingSectionId(null);
                                setEditingSectionName('');
                              }
                            }}
                            onBlur={() => handleSaveSectionName(section.id)}
                            autoFocus
                            className="flex-1 min-w-0 rounded border border-neutral-200 px-2 py-1 text-sm font-medium focus:ring-2 focus:ring-japhub-gray-dark/30"
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span
                            className="flex-1 text-sm font-medium text-neutral-900"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingSectionId(section.id);
                              setEditingSectionName(section.name);
                            }}
                          >
                            {section.name}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSection(section.id);
                          }}
                          className="p-1 text-neutral-400 hover:text-red-500 rounded"
                          aria-label="Excluir seção"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {expandedSectionId === section.id && (
                        <div className="p-3 border-t border-neutral-100 space-y-2">
                          {(section.items ?? []).map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center gap-2 p-2 rounded-lg bg-white border border-neutral-100"
                            >
                              <GripVertical className="h-4 w-4 text-neutral-300 shrink-0" />
                              {editingItemId === item.id ? (
                                <input
                                  type="text"
                                  value={editingItemName}
                                  onChange={(e) => setEditingItemName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveItemName(item.id, section.id);
                                    if (e.key === 'Escape') {
                                      setEditingItemId(null);
                                      setEditingItemName('');
                                    }
                                  }}
                                  onBlur={() => handleSaveItemName(item.id, section.id)}
                                  autoFocus
                                  className="flex-1 min-w-0 rounded border border-neutral-200 px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-japhub-gray-dark/30"
                                />
                              ) : (
                                <span
                                  className="flex-1 text-sm text-neutral-800 truncate cursor-pointer py-1"
                                  onClick={() => {
                                    setEditingItemId(item.id);
                                    setEditingItemName(item.name);
                                  }}
                                >
                                  {item.name}
                                </span>
                              )}
                              <div className="flex items-center gap-1.5 shrink-0">
                                <TogglePill
                                  active={item.requiresPhoto}
                                  onToggle={() => handleToggleItemPhoto(item, section.id)}
                                  label="Foto"
                                  icon={Camera}
                                  activeColor="blue"
                                  disabled={updatingId === item.id}
                                />
                                <TogglePill
                                  active={!!item.isRequired}
                                  onToggle={() => handleToggleItemRequired(item, section.id)}
                                  label="Obrigatório"
                                  icon={Asterisk}
                                  activeColor="amber"
                                  disabled={updatingId === item.id}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id, section.id)}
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
                            onClick={() => handleAddItem(section.id)}
                            disabled={updatingId === section.id}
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
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' && document.body
    ? createPortal(drawer, document.body)
    : drawer;
}
