import React, { useState, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { fetchTeamForProjectForm, type TeamMember } from '@/services/team.service';
import { projetosService } from '@/services/projetos.service';
import type { JapProject, JapProjectStatus, JapProjectSaude } from '@/types/japstation';
import {
  SETORES,
  CATEGORIAS,
  COMPLEXIDADE_OPCOES,
  CARD_COLORS,
  CARD_COLOR_BUTTON_CLASS,
  RISCOS_NIVEL,
  MAX_DESCRICAO,
} from '@/constants/projetoForm';
import { DesignTokens } from '@/constants/designTokens';


const STATUS_OPTIONS: JapProjectStatus[] = [
  'BACKLOG_IDEIAS', 'ANALISE_MAPEAMENTO_DOR', 'ARQUITETURA_SOLUCAO', 'DESIGN_UX_PROTOTIPACAO',
  'PLANEJAMENTO_TECNICO', 'DESENVOLVIMENTO', 'AUTOMACOES_INTEGRACOES', 'CODE_REVIEW', 'TESTES',
  'DEPLOY', 'MONITORAMENTO_MELHORIAS', 'CONCLUIDO', 'PAUSADO', 'CANCELADO',
];

const STATUS_LABELS: Record<JapProjectStatus, string> = {
  BACKLOG_IDEIAS: 'Backlog de Ideias',
  ANALISE_MAPEAMENTO_DOR: 'Análise/Mapeamento da Dor',
  ARQUITETURA_SOLUCAO: 'Arquitetura da Solução',
  DESIGN_UX_PROTOTIPACAO: 'Design/UX/Prototipação',
  PLANEJAMENTO_TECNICO: 'Planejamento Técnico',
  DESENVOLVIMENTO: 'Desenvolvimento',
  AUTOMACOES_INTEGRACOES: 'Automações/Integrações',
  CODE_REVIEW: 'Code Review',
  TESTES: 'Testes',
  DEPLOY: 'Deploy',
  MONITORAMENTO_MELHORIAS: 'Monitoramento/Melhorias',
  CONCLUIDO: 'Concluído',
  PAUSADO: 'Pausado',
  CANCELADO: 'Cancelado',
};

const SAUDE_OPTIONS: { value: JapProjectSaude; label: string }[] = [
  { value: 'NO_TRILHO', label: 'No trilho' },
  { value: 'ATENCAO', label: 'Atenção' },
  { value: 'EM_RISCO', label: 'Em risco' },
];

const ATRIBUICAO_OPCOES = [
  'Estratégia e Descoberta',
  'Produto',
  'UX e Design',
  'Arquitetura e Planejamento Técnico',
  'Desenvolvimento - Backend',
  'Desenvolvimento - Frontend',
  'Automações e Integrações',
  'Qualidade e Testes',
  'Implantação',
  'Operação e Evolução',
  'Executive Sponsor',
  'Product Owner',
  'Project Lead',
];

interface ProjectMemberEditable {
  userId: string;
  name: string;
  email: string;
  picture?: string | null;
  role: string;
  atribuicoes: string[];
  dirty: boolean;
}

function parseRiscos(riscos: Record<string, unknown> | unknown[] | null): { descricao: string; nivel: string }[] {
  if (!riscos) return [];
  if (Array.isArray(riscos)) {
    return riscos.map((r) => {
      if (typeof r === 'object' && r !== null) {
        const obj = r as { descricao?: unknown; nivel?: unknown };
        return {
          descricao: typeof obj.descricao === 'string' ? obj.descricao : '',
          nivel: typeof obj.nivel === 'string' ? obj.nivel : 'médio',
        };
      }
      return { descricao: '', nivel: 'médio' };
    }).filter((r) => r.descricao);
  }
  // Se for um objeto único, converter para array
  if (typeof riscos === 'object' && riscos !== null) {
    const obj = riscos as { descricao?: unknown; nivel?: unknown };
    const descricao = typeof obj.descricao === 'string' ? obj.descricao : '';
    if (descricao) {
      return [{
        descricao,
        nivel: typeof obj.nivel === 'string' ? obj.nivel : 'médio',
      }];
    }
  }
  return [];
}

interface ModalEditarProjetoProps {
  project: JapProject;
  onClose: () => void;
  onSave: (data: Partial<JapProject> & Record<string, unknown>) => void;
  /** Macros disponíveis para vincular (projetos de linha opcionais). */
  opcoesMacro?: { id: string; nome: string; codigoInterno?: string }[];
}

export function ModalEditarProjeto({ project, onClose, onSave, opcoesMacro = [] }: ModalEditarProjetoProps) {
  const [team, setTeam] = useState<TeamMember[]>([]);

  const [nome, setNome] = useState(project.nome);
  const [descricaoCurta, setDescricaoCurta] = useState(project.descricaoCurta ?? '');
  const [setores, setSetores] = useState<Set<string>>(new Set(project.setores ?? []));
  const [categoria, setCategoria] = useState(project.categoria ?? '');
  const [complexidade, setComplexidade] = useState(project.complexidade ?? 'medio');
  const [corCard, setCorCard] = useState(project.corCard ?? '');
  const [tags, setTags] = useState<string[]>(Array.isArray(project.tags) ? project.tags : []);
  const [tagInput, setTagInput] = useState('');

  const [dataInicio, setDataInicio] = useState(project.dataInicio?.slice(0, 10) ?? '');
  const [dataTerminoPlanejada, setDataTerminoPlanejada] = useState(project.dataTerminoPlanejada?.slice(0, 10) ?? '');
  const [prazoHard, setPrazoHard] = useState(project.prazoHard?.slice(0, 10) ?? '');
  const [pmId, setPmId] = useState(project.pmId ?? '');
  const [status, setStatus] = useState<JapProjectStatus>(project.status);
  const [saude, setSaude] = useState<JapProjectSaude>(project.saude);

  const [ferramentas, setFerramentas] = useState<string[]>(Array.isArray(project.ferramentas) ? project.ferramentas : []);
  const [ferramentaInput, setFerramentaInput] = useState('');
  const [stakeholders, setStakeholders] = useState<string[]>(Array.isArray(project.stakeholders) ? project.stakeholders : []);
  const [stakeholderInput, setStakeholderInput] = useState('');
  const [orcamentoLancamento, setOrcamentoLancamento] = useState(project.orcamentoLancamento != null ? String(project.orcamentoLancamento) : '');
  const [custoManutencao, setCustoManutencao] = useState(project.custoManutencao != null ? String(project.custoManutencao) : '');

  const [repositoriosGithub, setRepositoriosGithub] = useState<{ url: string; descricao?: string }[]>(
    Array.isArray(project.repositoriosGithub) ? project.repositoriosGithub as { url: string; descricao?: string }[] : []
  );
  const [repoUrl, setRepoUrl] = useState('');
  const [repoDescricao, setRepoDescricao] = useState('');

  const [objetivo, setObjetivo] = useState(project.objetivo ?? '');
  const [criteriosSucesso, setCriteriosSucesso] = useState<string[]>(Array.isArray(project.criteriosSucesso) ? project.criteriosSucesso : []);
  const [criterioInput, setCriterioInput] = useState('');
  const [riscos, setRiscos] = useState<{ descricao: string; nivel: string }[]>(() => parseRiscos(project.riscos));
  const [riscoDesc, setRiscoDesc] = useState('');
  const [riscoNivel, setRiscoNivel] = useState<string>('médio');
  const [projetoMacroIdEdit, setProjetoMacroIdEdit] = useState(project.projetoMacroId ?? '');

  const [editableMembers, setEditableMembers] = useState<ProjectMemberEditable[]>([]);
  const [membersExpanded, setMembersExpanded] = useState(false);
  const [savingMembers, setSavingMembers] = useState(false);

  useEffect(() => {
    setProjetoMacroIdEdit(project.projetoMacroId ?? '');
  }, [project.id, project.projetoMacroId]);

  useEffect(() => {
    fetchTeamForProjectForm()
      .then((data) => setTeam(data))
      .catch(() => setTeam([]));
  }, []);

  useEffect(() => {
    projetosService.getMembers(project.id).then((res) => {
      const raw = res.data?.data;
      if (Array.isArray(raw)) {
        setEditableMembers(raw.map((m) => ({
          userId: m.userId,
          name: m.user?.name ?? 'Membro',
          email: m.user?.email ?? '',
          picture: (m.user as { picture?: string | null } | undefined)?.picture,
          role: m.role,
          atribuicoes: m.atribuicao ? m.atribuicao.split(', ').filter(Boolean) : [],
          dirty: false,
        })));
      }
    }).catch(() => {});
  }, [project.id]);

  const toggleSetor = useCallback((s: string) => {
    setSetores((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s); else next.add(s);
      return next;
    });
  }, []);

  const addTag = useCallback(() => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t]);
    setTagInput('');
  }, [tagInput, tags]);

  const removeTag = useCallback((t: string) => setTags((prev) => prev.filter((x) => x !== t)), []);

  const addFerramenta = useCallback(() => {
    const f = ferramentaInput.trim();
    if (f && !ferramentas.includes(f)) setFerramentas((prev) => [...prev, f]);
    setFerramentaInput('');
  }, [ferramentaInput, ferramentas]);

  const removeFerramenta = useCallback((f: string) => setFerramentas((prev) => prev.filter((x) => x !== f)), []);

  const addStakeholder = useCallback(() => {
    const s = stakeholderInput.trim();
    if (s && !stakeholders.includes(s)) setStakeholders((prev) => [...prev, s]);
    setStakeholderInput('');
  }, [stakeholderInput, stakeholders]);

  const removeStakeholder = useCallback((s: string) => setStakeholders((prev) => prev.filter((x) => x !== s)), []);

  const addCriterio = useCallback(() => {
    const c = criterioInput.trim();
    if (c && !criteriosSucesso.includes(c)) setCriteriosSucesso((prev) => [...prev, c]);
    setCriterioInput('');
  }, [criterioInput, criteriosSucesso]);

  const removeCriterio = useCallback((c: string) => setCriteriosSucesso((prev) => prev.filter((x) => x !== c)), []);

  const addRisco = useCallback(() => {
    if (riscoDesc.trim()) {
      setRiscos((prev) => [...prev, { descricao: riscoDesc.trim(), nivel: riscoNivel }]);
      setRiscoDesc('');
    }
  }, [riscoDesc, riscoNivel]);

  const removeRisco = useCallback((i: number) => setRiscos((prev) => prev.filter((_, j) => j !== i)), []);

  const toggleMemberAtribuicao = useCallback((userId: string, opt: string) => {
    setEditableMembers((prev) => prev.map((m) => {
      if (m.userId !== userId) return m;
      const has = m.atribuicoes.includes(opt);
      return {
        ...m,
        atribuicoes: has ? m.atribuicoes.filter((a) => a !== opt) : [...m.atribuicoes, opt],
        dirty: true,
      };
    }));
  }, []);

  const showMacroSelector = !project.projetoPaiId && !project.ehProjetoMacro;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const dirtyMembers = editableMembers.filter((m) => m.dirty);
    if (dirtyMembers.length > 0) {
      setSavingMembers(true);
      try {
        await Promise.all(
          dirtyMembers.map((m) =>
            projetosService.updateMember(project.id, m.userId, {
              atribuicao: m.atribuicoes.length > 0 ? m.atribuicoes.join(', ') : '',
            })
          )
        );
      } catch {
        toast.error('Erro ao salvar responsabilidades de membros.');
      } finally {
        setSavingMembers(false);
      }
    }

    onSave({
      nome: nome.trim(),
      descricaoCurta: descricaoCurta.trim() || null,
      setores: [...setores],
      categoria: categoria || null,
      complexidade: complexidade || null,
      corCard: corCard || null,
      tags,
      dataInicio: dataInicio || null,
      dataTerminoPlanejada: dataTerminoPlanejada || null,
      prazoHard: prazoHard || null,
      pmId: pmId || project.pmId,
      status,
      saude,
      ferramentas,
      stakeholders,
      orcamentoLancamento: orcamentoLancamento.trim() ? (parseFloat(orcamentoLancamento.replace(',', '.')) || null) : null,
      custoManutencao: custoManutencao.trim() ? (parseFloat(custoManutencao.replace(',', '.')) || null) : null,
      objetivo: objetivo.trim() || null,
      criteriosSucesso,
      riscos: riscos.length > 0 ? (riscos.reduce((acc, r, idx) => ({ ...acc, [idx]: r }), {} as Record<string, unknown>)) : null,
      repositoriosGithub: repositoriosGithub.length > 0 ? repositoriosGithub : undefined,
      ...(showMacroSelector
        ? { projetoMacroId: projetoMacroIdEdit || null }
        : {}),
    });
  };

  const teamList = team;

  return (
    <Modal open={true} onClose={onClose} title="Editar projeto">
      <form onSubmit={handleSubmit} className={clsx(DesignTokens.spacing.section)}>
        {/* Identidade */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Identidade</h3>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Nome *</label>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} required />
          </div>
          {showMacroSelector && (
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>
                Projeto macro <span className={clsx(DesignTokens.text.tertiary, 'font-normal')}>(opcional)</span>
              </label>
              <select
                value={projetoMacroIdEdit}
                onChange={(e) => setProjetoMacroIdEdit(e.target.value)}
                className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}
              >
                <option value="">Nenhum — projeto simples</option>
                {opcoesMacro.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                    {m.codigoInterno ? ` (${m.codigoInterno})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Descrição curta (máx. {MAX_DESCRICAO})</label>
            <textarea value={descricaoCurta} onChange={(e) => setDescricaoCurta(e.target.value.slice(0, MAX_DESCRICAO))} rows={2} maxLength={MAX_DESCRICAO} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1')}>{descricaoCurta.length}/{MAX_DESCRICAO}</p>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Setor(es)</label>
            <div className={clsx('flex flex-col', DesignTokens.spacing.gapSmall)}>
              {SETORES.map((s) => (
                <label key={s} className={clsx('flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer', DesignTokens.animation.transition, 'hover:bg-zinc-50', DesignTokens.typography.body)}>
                  <input 
                    type="checkbox" 
                    checked={setores.has(s)} 
                    onChange={() => toggleSetor(s)} 
                    className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0"
                  />
                  <span className={DesignTokens.text.primary}>{s}</span>
                </label>
              ))}
            </div>
          </div>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Categoria</label>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}>
                <option value="">Selecione</option>
                {CATEGORIAS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Complexidade</label>
              <select value={complexidade} onChange={(e) => setComplexidade(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}>
                {COMPLEXIDADE_OPCOES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Cor do card</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
              {CARD_COLORS.map((c) => (
                <button key={c.value || 'none'} type="button" onClick={() => setCorCard(c.value)} className={clsx('w-8 h-8', DesignTokens.border.radiusSmall, 'border-0', DesignTokens.animation.transition, !c.value ? clsx(DesignTokens.bg.tertiary, 'ring-1 ring-zinc-300/40') : CARD_COLOR_BUTTON_CLASS[c.value], corCard === c.value && 'ring-2 ring-offset-2 ring-zinc-600')} title={c.label} aria-label={c.label} />
              ))}
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Tags</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {tags.map((t) => (
                <span key={t} className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}>
                  {t} <button type="button" onClick={() => removeTag(t)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Nova tag + Enter" className={clsx(DesignTokens.form.controlInline, DesignTokens.typography.body)} />
              <button type="button" onClick={addTag} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Repositórios GitHub</label>
            <div className={clsx(DesignTokens.spacing.section, 'mb-2')}>
              {repositoriosGithub.map((r, i) => (
                <div key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'flex-wrap', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100', 'p-2', DesignTokens.typography.bodySmall)}>
                  <span className={clsx(DesignTokens.text.primary, 'truncate flex-1 min-w-0')}>{r.url}</span>
                  {r.descricao && <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>— {r.descricao}</span>}
                  <button type="button" onClick={() => setRepositoriosGithub((prev) => prev.filter((_, j) => j !== i))} className={clsx(DesignTokens.text.tertiary, DesignTokens.animation.transition, 'hover:text-red-600')}>Remover</button>
                </div>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall, 'flex-wrap')}>
              <input type="url" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="URL" className={clsx(DesignTokens.form.controlInline, 'min-w-[160px] py-1.5 px-2', DesignTokens.typography.bodySmall)} />
              <input type="text" value={repoDescricao} onChange={(e) => setRepoDescricao(e.target.value)} placeholder="Descrição" className={clsx(DesignTokens.form.controlInline, 'min-w-[100px] py-1.5 px-2', DesignTokens.typography.bodySmall)} />
              <button type="button" onClick={() => { if (repoUrl.trim()) { setRepositoriosGithub((prev) => [...prev, { url: repoUrl.trim(), descricao: repoDescricao.trim() || undefined }]); setRepoUrl(''); setRepoDescricao(''); } }} className={clsx('px-3 py-1.5', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.bodySmall, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
        </section>

        {/* Cronograma e status */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Cronograma e status</h3>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-3', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Início</label>
              <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Término planejado</label>
              <input type="date" value={dataTerminoPlanejada} onChange={(e) => setDataTerminoPlanejada(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Prazo hard</label>
              <input type="date" value={prazoHard} onChange={(e) => setPrazoHard(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Gestor do projeto</label>
            <select value={pmId} onChange={(e) => setPmId(e.target.value)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}>
              {teamList.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Status (fase)</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as JapProjectStatus)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Saúde</label>
              <select value={saude} onChange={(e) => setSaude(e.target.value as JapProjectSaude)} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)}>
                {SAUDE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </section>

        {/* Time e responsabilidades */}
        {editableMembers.length > 0 && (
          <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
            <button
              type="button"
              onClick={() => setMembersExpanded((v) => !v)}
              className={clsx('flex items-center justify-between w-full', DesignTokens.typography.sectionTitle, 'mb-0')}
            >
              <span>Time e responsabilidades ({editableMembers.length})</span>
              {membersExpanded
                ? <ChevronUp className="h-4 w-4 text-zinc-500" />
                : <ChevronDown className="h-4 w-4 text-zinc-500" />}
            </button>
            {membersExpanded && (
              <div className="space-y-3">
                {editableMembers.map((m) => (
                  <div key={m.userId} className={clsx('rounded-xl border border-zinc-200 bg-zinc-50/80 p-3')}>
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar
                        size="sm"
                        className={clsx('!w-7 !h-7 text-xs font-semibold', DesignTokens.bg.dark, DesignTokens.text.white)}
                        src={m.picture}
                        initials={m.name.slice(0, 2).toUpperCase()}
                        alt={m.name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, 'font-medium truncate')}>{m.name}</p>
                        <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>
                          {m.role === 'GERENTE' ? 'Gerente' : m.role === 'ADMIN' ? 'Admin' : 'Membro'}
                        </p>
                      </div>
                      {m.dirty && (
                        <span className="text-xs text-amber-600 font-medium px-2 py-0.5 bg-amber-50 rounded-full">editado</span>
                      )}
                    </div>
                    <div className={clsx('flex flex-col gap-1.5 ml-9')}>
                      {ATRIBUICAO_OPCOES.map((opt) => {
                        const checked = m.atribuicoes.includes(opt);
                        return (
                          <label key={opt} className={clsx('flex items-center gap-2 cursor-pointer', DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleMemberAtribuicao(m.userId, opt)}
                              className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500"
                            />
                            {opt}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Ferramentas e orçamento */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Ferramentas e orçamento</h3>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Ferramentas</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {ferramentas.map((f) => (
                <span key={f} className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}>
                  {f} <button type="button" onClick={() => removeFerramenta(f)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input type="text" value={ferramentaInput} onChange={(e) => setFerramentaInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFerramenta())} placeholder="Ex.: Jira, Figma" className={clsx(DesignTokens.form.controlInline, DesignTokens.typography.body)} />
              <button type="button" onClick={addFerramenta} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Stakeholders</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {stakeholders.map((s) => (
                <span key={s} className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-100 text-violet-800', DesignTokens.typography.body)}>
                  {s} <button type="button" onClick={() => removeStakeholder(s)} className={clsx('text-violet-500', DesignTokens.animation.transition, 'hover:text-violet-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input type="text" value={stakeholderInput} onChange={(e) => setStakeholderInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStakeholder())} placeholder="Ex.: Gerente Logística" className={clsx(DesignTokens.form.controlInline, DesignTokens.typography.body)} />
              <button type="button" onClick={addStakeholder} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Orçamento até lançamento</label>
              <input type="text" inputMode="decimal" value={orcamentoLancamento} onChange={(e) => setOrcamentoLancamento(e.target.value)} placeholder="Ex.: 50000" className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Custo para manter</label>
              <input type="text" inputMode="decimal" value={custoManutencao} onChange={(e) => setCustoManutencao(e.target.value)} placeholder="Ex.: mensal" className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
            </div>
          </div>
        </section>

        {/* Escopo */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Escopo</h3>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Objetivo principal</label>
            <textarea value={objetivo} onChange={(e) => setObjetivo(e.target.value)} rows={3} className={clsx(DesignTokens.form.controlSm, DesignTokens.typography.body)} />
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Critérios de sucesso</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {criteriosSucesso.map((c) => (
                <span key={c} className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}>
                  {c} <button type="button" onClick={() => removeCriterio(c)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input type="text" value={criterioInput} onChange={(e) => setCriterioInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCriterio())} placeholder="Novo critério" className={clsx(DesignTokens.form.controlInline, DesignTokens.typography.body)} />
              <button type="button" onClick={addCriterio} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Riscos</label>
            <ul className={clsx(DesignTokens.spacing.section, 'mb-2')}>
              {riscos.map((r, i) => (
                <li key={i} className={clsx('flex items-center justify-between', DesignTokens.spacing.gapSmall, 'py-1.5 px-2', DesignTokens.border.radiusSmall, DesignTokens.bg.secondary, DesignTokens.typography.body)}>
                  <span className={DesignTokens.text.primary}>{r.descricao} — {r.nivel}</span>
                  <button type="button" onClick={() => removeRisco(i)} className={clsx(DesignTokens.text.tertiary, 'hover:text-red-600')}>Remover</button>
                </li>
              ))}
            </ul>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall, 'flex-wrap')}>
              <input type="text" value={riscoDesc} onChange={(e) => setRiscoDesc(e.target.value)} placeholder="Descrição do risco" className={clsx(DesignTokens.form.controlInline, 'min-w-[120px]', DesignTokens.typography.body)} />
              <select value={riscoNivel} onChange={(e) => setRiscoNivel(e.target.value)} className={clsx(DesignTokens.form.controlSm, 'w-auto min-w-[100px]', DesignTokens.typography.body)}>
                {RISCOS_NIVEL.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
              <button type="button" onClick={addRisco} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
        </section>

        <div className={clsx('flex justify-end', DesignTokens.spacing.gapSmall, 'pt-4 mt-6 border-t border-zinc-100')}>
          <button type="button" onClick={onClose} className={clsx(DesignTokens.button.secondary, 'outline-none focus:outline-none focus-visible:outline-none')}>
            Cancelar
          </button>
          <button type="submit" disabled={savingMembers} className={clsx(DesignTokens.button.primary, 'outline-none focus:outline-none focus-visible:outline-none disabled:opacity-50')}>
            {savingMembers ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
