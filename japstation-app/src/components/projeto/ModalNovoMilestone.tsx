import React, { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/Modal';
import { milestonesService } from '@/services/milestones.service';

interface ModalNovoMilestoneProps {
  projectId: string;
  nextOrder: number;
  onClose: () => void;
  onCreated: () => void;
}

export function ModalNovoMilestone({ projectId, nextOrder, onClose, onCreated }: ModalNovoMilestoneProps) {
  const [nome, setNome] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = nome.trim();
    if (!n) {
      toast.error('Nome é obrigatório.');
      return;
    }
    setLoading(true);
    milestonesService.criar(projectId, { nome: n, ordem: nextOrder }).then(() => {
      toast.success('Marco criado.');
      onCreated();
    }).catch(() => {
      toast.error('Erro ao criar marco.');
      setLoading(false);
    });
  };

  return (
    <Modal open onClose={onClose}>
      <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-4">
        <h2 className="text-lg font-semibold text-zinc-900">Novo marco</h2>
        <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-100 text-zinc-500">
          <X className="w-5 h-5" />
        </button>
      </div>
      <form onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-zinc-700 mb-1">Nome *</label>
        <input
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900 mb-4"
          placeholder="Ex.: Fase de descoberta"
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-zinc-300 text-zinc-700 text-sm font-medium hover:bg-zinc-50">
            Cancelar
          </button>
          <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50">
            {loading ? 'Criando...' : 'Criar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
