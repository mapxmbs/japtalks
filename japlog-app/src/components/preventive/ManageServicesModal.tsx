import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Trash2, X, Plus } from 'lucide-react';
import { vehicleApi } from '@/services/vehicleApi';
import type { PreventiveServiceCatalog } from '@/types/vehicle';
import toast from 'react-hot-toast';

interface ManageServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDeleted?: () => void;
  onAdded?: () => void;
}

export const ManageServicesModal: React.FC<ManageServicesModalProps> = ({
  isOpen,
  onClose,
  onDeleted,
  onAdded,
}) => {
  const [services, setServices] = useState<PreventiveServiceCatalog[]>([]);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [newServiceName, setNewServiceName] = useState('');
  const [adding, setAdding] = useState(false);

  const loadServices = () => {
    setLoading(true);
    vehicleApi
      .listPreventiveServices()
      .then(setServices)
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) {
      loadServices();
      setNewServiceName('');
    }
  }, [isOpen]);

  const handleAdd = async () => {
    const name = newServiceName.trim();
    if (!name) {
      toast.error('Informe o nome do serviço');
      return;
    }
    setAdding(true);
    try {
      const created = await vehicleApi.createPreventiveService(name);
      setServices((prev) => [...prev, created]);
      setNewServiceName('');
      toast.success('Serviço adicionado');
      onAdded?.();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao adicionar serviço');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Excluir o serviço "${name}"?`)) return;
    setDeletingId(id);
    try {
      await vehicleApi.deletePreventiveService(id);
      toast.success('Serviço excluído');
      setServices((prev) => prev.filter((s) => s.id !== id));
      onDeleted?.();
    } catch (e: any) {
      toast.error(e?.message || 'Erro ao excluir serviço');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gerenciar serviços" size="md">
      <p className="text-sm text-gray-500 mb-4">
        Serviços cadastrados aparecem ao criar planos e regras gerais. Adicione novos ou exclua os que não estiverem em uso.
      </p>

      {/* Adicionar novo serviço */}
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={newServiceName}
          onChange={(e) => setNewServiceName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          placeholder="Nome do serviço (ex: Troca de óleo)"
          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-dark/20 focus:border-japhub-gray-dark"
          disabled={adding}
        />
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={handleAdd}
          disabled={adding || !newServiceName.trim()}
        >
          Adicionar
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Carregando...</p>
      ) : services.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhum serviço cadastrado.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {services.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
            >
              <span className="text-sm font-medium text-gray-900">{s.name}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Trash2}
                onClick={() => handleDelete(s.id, s.name)}
                disabled={deletingId === s.id}
                className="text-red-600 hover:bg-red-50 border-red-200"
              >
                Excluir
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end pt-4 border-t border-gray-100 mt-4">
        <Button type="button" variant="outline" icon={X} onClick={onClose}>
          Fechar
        </Button>
      </div>
    </Modal>
  );
};
