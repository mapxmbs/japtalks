import React, { useEffect, useState } from 'react';
import { Plus, FileText, Pencil, Power, PowerOff } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import toast from 'react-hot-toast';
import type { ChecklistTemplate } from '../../types/vehicle';
import { vehicleApi } from '../../services/vehicleApi';
import { ChecklistTemplateModal } from './ChecklistTemplateModal';
import { ChecklistTemplateDrawer } from './ChecklistTemplateDrawer';

export function ChecklistTemplateEditor() {
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerTemplate, setDrawerTemplate] = useState<ChecklistTemplate | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const t = await vehicleApi.listChecklistTemplates(true);
      setTemplates(t);
    } catch (e) {
      toast.error((e instanceof Error ? e.message : null) || 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreated = (template: ChecklistTemplate) => {
    setTemplates((prev) => [template, ...prev]);
  };

  const handleDrawerUpdated = (updated: ChecklistTemplate) => {
    setTemplates((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    setDrawerTemplate((current) => (current?.id === updated.id ? updated : current));
  };

  const handleToggleActive = async (t: ChecklistTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    setTogglingId(t.id);
    try {
      const updated = await vehicleApi.updateChecklistTemplate(t.id, { isActive: !t.isActive });
      setTemplates((prev) => prev.map((x) => (x.id === t.id ? updated : x)));
      if (drawerTemplate?.id === t.id) setDrawerTemplate(updated);
      toast.success(updated.isActive ? 'Template ativado' : 'Template desativado');
    } catch (err) {
      toast.error((err instanceof Error ? err.message : null) || 'Erro ao atualizar');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-neutral-500">Carregando templates...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card
        title="Templates de checklist"
        icon={FileText}
        headerAction={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4 mr-1 inline" /> Novo template
          </Button>
        }
      >
        <div className="p-4">
          {templates.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-neutral-200 rounded-xl">
              <FileText className="h-12 w-12 text-neutral-300 mx-auto mb-3" />
              <p className="text-sm text-neutral-600 font-medium">Nenhum template ainda</p>
              <p className="text-sm text-neutral-500 mt-1">Crie um template para definir seções e itens do checklist.</p>
              <Button className="mt-4" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4 mr-1 inline" /> Criar primeiro template
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-col rounded-xl border border-neutral-200 bg-white p-4 shadow-sm hover:border-neutral-300 hover:shadow transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-neutral-900 truncate flex-1">{t.name}</h3>
                    <span
                      className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
                        t.isActive ? 'bg-green-100 text-green-800' : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {t.isActive ? 'Ativo' : 'Inativo'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setDrawerTemplate(t)}
                    >
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Editar
                    </Button>
                    <button
                      type="button"
                      onClick={(e) => handleToggleActive(t, e)}
                      disabled={togglingId === t.id}
                      className="p-2 rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-50 hover:text-neutral-700 disabled:opacity-50"
                      title={t.isActive ? 'Desativar' : 'Ativar'}
                    >
                      {t.isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <ChecklistTemplateModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handleCreated}
      />

      {drawerTemplate && (
        <ChecklistTemplateDrawer
          template={drawerTemplate}
          onClose={() => setDrawerTemplate(null)}
          onUpdated={handleDrawerUpdated}
        />
      )}
    </div>
  );
}
