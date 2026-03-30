import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { projetosService, type CreateProjectPayload } from '@/services/projetos.service';
import { teamService, type TeamMember } from '@/services/team.service';
import { DesignTokens } from '@/constants/designTokens';

export const CreateProjectPage: React.FC = () => {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [descricaoCurta, setDescricaoCurta] = useState('');
  const [startDate, setStartDate] = useState('');
  const [plannedEndDate, setPlannedEndDate] = useState('');
  const [pmId, setPmId] = useState('');
  const [memberIds, setMemberIds] = useState<string[]>([]);
  const [objective, setObjective] = useState('');
  const [saving, setSaving] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  useEffect(() => {
    teamService
      .listDirectory()
      .then((res) => {
        const data = (res.data as { data?: TeamMember[] })?.data ?? [];
        setTeamMembers(data);
      })
      .catch(() => {
        toast.error('Erro ao carregar participantes do JapStation.');
      });
  }, []);

  const toggleMember = (id: string) => {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pmId) return;
    setSaving(true);
    try {
      const payload: CreateProjectPayload = {
        nome: name.trim(),
        descricaoCurta: descricaoCurta.trim() || null,
        dataInicio: startDate || null,
        dataTerminoPlanejada: plannedEndDate || null,
        pmId,
        membros: memberIds,
        objetivo: objective.trim() || null,
      };
      const res = await projetosService.criar(payload);
      const created = (res.data as { data?: { id: string } })?.data;
      toast.success('Projeto criado com sucesso!');
      navigate(created ? `/projetos/${created.id}` : '/projetos');
    } catch {
      toast.error('Erro ao criar projeto. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={DesignTokens.spacing.section}>
      <form onSubmit={handleSubmit} className={clsx(DesignTokens.card.base, DesignTokens.card.padding, DesignTokens.spacing.section)}>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Nome do projeto *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="Ex: Implementação GoToConnect"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Descrição curta</label>
          <input
            type="text"
            value={descricaoCurta}
            onChange={(e) => setDescricaoCurta(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="Resumo em uma linha (opcional)"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Data de início</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-japhub-text mb-1">Data de término planejada</label>
            <input
              type="date"
              value={plannedEndDate}
              onChange={(e) => setPlannedEndDate(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Gestor do projeto (PM) *</label>
          <select
            value={pmId}
            onChange={(e) => setPmId(e.target.value)}
            className="w-full max-w-md border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            required
          >
            <option value="">Selecione o PM</option>
            {teamMembers.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-2">Membros do projeto</label>
          <div className="flex flex-wrap gap-2">
            {teamMembers.map((u) => (
              <label
                key={u.id}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={memberIds.includes(u.id)}
                  onChange={() => toggleMember(u.id)}
                  className="rounded border-gray-300"
                />
                <span className="text-sm text-japhub-text">{u.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-japhub-text mb-1">Objetivo principal</label>
          <input
            type="text"
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            className="w-full border border-gray-200 rounded-xl px-4 py-2 text-japhub-text"
            placeholder="O que esse projeto entrega?"
          />
        </div>
        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving || !name.trim() || !pmId}
            className="px-6 py-2.5 rounded-xl bg-japhub-gray-dark text-white font-medium hover:bg-japhub-black disabled:opacity-50"
          >
            {saving ? 'Criando...' : 'Criar projeto'}
          </button>
          <Link
            to="/projetos"
            className="px-6 py-2.5 rounded-xl border border-gray-200 text-japhub-text font-medium hover:bg-gray-50"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
};
