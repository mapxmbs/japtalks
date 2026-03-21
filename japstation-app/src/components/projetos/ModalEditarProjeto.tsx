import React, { useState, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import { Modal } from '@/components/ui/Modal';
import { teamService, type TeamMember } from '@/services/team.service';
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

const MOCK_TEAM: TeamMember[] = [
  { id: 'mock-admin', name: 'Você (Admin/Gerente)', email: 'admin@japura.com.br', activeTasks: 0, projectCount: 0, role: 'GERENTE', especialidadePrincipal: 'PM', especialidadesSecundarias: [] },
  { id: 'mock-mai', name: 'Mai', email: 'mai@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'UX', especialidadesSecundarias: [] },
  { id: 'mock-marcos', name: 'Marcos', email: 'marcos@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Backend', especialidadesSecundarias: [] },
  { id: 'mock-paulo', name: 'Paulo', email: 'paulo@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Fullstack', especialidadesSecundarias: [] },
  { id: 'mock-silvio', name: 'Silvio', email: 'silvio@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Automação', especialidadesSecundarias: [] },
  { id: 'mock-daniel', name: 'Daniel', email: 'daniel@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Dev', especialidadesSecundarias: [] },
  { id: 'mock-vinicius', name: 'Vinicius', email: 'vinicius@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Dev', especialidadesSecundarias: [] },
];

const STATUS_OPTIONS: JapProjectStatus[] = [
  'BACKLOG_IDEIAS', 'ANALISE_MAPEAMENTO_DOR', 'ARQUITETURA_SOLUCAO', 'DESIGN_UX_PROTOTIPACAO',
  'PLANEJAMENTO_TECNICO', 'DESENVOLVIMENTO', 'AUTOMACOES_INTEGRACOES', 'CODE_REVIEW', 'TESTES',
  'DEPLOY', 'MONITORAMENTO_MELHORIAS', 'PAUSADO', 'CANCELADO',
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
  PAUSADO: 'Pausado',
  CANCELADO: 'Cancelado',
};

const SAUDE_OPTIONS: { value: JapProjectSaude; label: string }[] = [
  { value: 'NO_TRILHO', label: 'No trilho' },
  { value: 'ATENCAO', label: 'Atenção' },
  { value: 'EM_RISCO', label: 'Em risco' },
];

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
}

export function ModalEditarProjeto({ project, onClose, onSave }: ModalEditarProjetoProps) {
  const [team, setTeam] = useState<TeamMember[]>([]);

  const [nome, setNome] = useState(project.nome);
  const [codigoInterno, setCodigoInterno] = useState(project.codigoInterno ?? '');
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

  useEffect(() => {
    teamService.listar().then((res) => {
      const data = (res.data as { data?: TeamMember[] })?.data ?? [];
      setTeam(Array.isArray(data) && data.length > 0 ? data : MOCK_TEAM);
    }).catch(() => setTeam(MOCK_TEAM));
  }, []);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      nome: nome.trim(),
      codigoInterno: codigoInterno.trim() || undefined,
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
    });
  };

  const teamList = team.length > 0 ? team : MOCK_TEAM;

  return (
    <Modal open={true} onClose={onClose} title="Editar projeto">
      <form onSubmit={handleSubmit} className={clsx(DesignTokens.spacing.section)}>
        {/* Identidade */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Identidade</h3>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Nome *</label>
            <input type="text" value={nome} onChange={(e) => setNome(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} required />
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Código interno</label>
            <input type="text" value={codigoInterno} onChange={(e) => setCodigoInterno(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Descrição curta (máx. {MAX_DESCRICAO})</label>
            <textarea value={descricaoCurta} onChange={(e) => setDescricaoCurta(e.target.value.slice(0, MAX_DESCRICAO))} rows={2} maxLength={MAX_DESCRICAO} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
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
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
                <option value="">Selecione</option>
                {CATEGORIAS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Complexidade</label>
              <select value={complexidade} onChange={(e) => setComplexidade(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
                {COMPLEXIDADE_OPCOES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Cor do card</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
              {CARD_COLORS.map((c) => (
                <button key={c.value || 'none'} type="button" onClick={() => setCorCard(c.value)} className={clsx('w-8 h-8', DesignTokens.border.radiusSmall, 'border-2', DesignTokens.animation.transition, !c.value ? clsx(DesignTokens.bg.primary, DesignTokens.border.default) : CARD_COLOR_BUTTON_CLASS[c.value], corCard === c.value && 'ring-2 ring-offset-2 ring-zinc-600')} title={c.label} aria-label={c.label} />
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
              <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Nova tag + Enter" className={clsx('flex-1', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
              <button type="button" onClick={addTag} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Repositórios GitHub</label>
            <div className={clsx(DesignTokens.spacing.section, 'mb-2')}>
              {repositoriosGithub.map((r, i) => (
                <div key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'flex-wrap', DesignTokens.border.radiusSmall, DesignTokens.border.default, DesignTokens.bg.secondary, 'p-2', DesignTokens.typography.bodySmall)}>
                  <span className={clsx(DesignTokens.text.primary, 'truncate flex-1 min-w-0')}>{r.url}</span>
                  {r.descricao && <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>— {r.descricao}</span>}
                  <button type="button" onClick={() => setRepositoriosGithub((prev) => prev.filter((_, j) => j !== i))} className={clsx(DesignTokens.text.tertiary, DesignTokens.animation.transition, 'hover:text-red-600')}>Remover</button>
                </div>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall, 'flex-wrap')}>
              <input type="url" value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="URL" className={clsx('flex-1 min-w-[160px]', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-2 py-1.5', DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
              <input type="text" value={repoDescricao} onChange={(e) => setRepoDescricao(e.target.value)} placeholder="Descrição" className={clsx('flex-1 min-w-[100px]', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-2 py-1.5', DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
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
              <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Término planejado</label>
              <input type="date" value={dataTerminoPlanejada} onChange={(e) => setDataTerminoPlanejada(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Prazo hard</label>
              <input type="date" value={prazoHard} onChange={(e) => setPrazoHard(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Gestor do projeto</label>
            <select value={pmId} onChange={(e) => setPmId(e.target.value)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
              {teamList.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Status (fase)</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as JapProjectStatus)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, DesignTokens.bg.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Saúde</label>
              <select value={saude} onChange={(e) => setSaude(e.target.value as JapProjectSaude)} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, DesignTokens.bg.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
                {SAUDE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>
        </section>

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
              <input type="text" value={ferramentaInput} onChange={(e) => setFerramentaInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFerramenta())} placeholder="Ex.: Jira, Figma" className={clsx('flex-1', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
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
              <input type="text" value={stakeholderInput} onChange={(e) => setStakeholderInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStakeholder())} placeholder="Ex.: Gerente Logística" className={clsx('flex-1', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
              <button type="button" onClick={addStakeholder} className={clsx('px-3 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, DesignTokens.animation.transition, 'hover:bg-zinc-300', 'outline-none focus:outline-none focus-visible:outline-none')}>Adicionar</button>
            </div>
          </div>
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Orçamento até lançamento</label>
              <input type="text" inputMode="decimal" value={orcamentoLancamento} onChange={(e) => setOrcamentoLancamento(e.target.value)} placeholder="Ex.: 50000" className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
            </div>
            <div>
              <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Custo para manter</label>
              <input type="text" inputMode="decimal" value={custoManutencao} onChange={(e) => setCustoManutencao(e.target.value)} placeholder="Ex.: mensal" className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
            </div>
          </div>
        </section>

        {/* Escopo */}
        <section className={clsx(DesignTokens.spacing.section, 'space-y-4')}>
          <h3 className={clsx(DesignTokens.typography.sectionTitle, 'mb-4')}>Escopo</h3>
          <div>
            <label className={clsx('block mb-1.5', DesignTokens.typography.label)}>Objetivo principal</label>
            <textarea value={objetivo} onChange={(e) => setObjetivo(e.target.value)} rows={3} className={clsx('w-full', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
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
              <input type="text" value={criterioInput} onChange={(e) => setCriterioInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCriterio())} placeholder="Novo critério" className={clsx('flex-1', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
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
              <input type="text" value={riscoDesc} onChange={(e) => setRiscoDesc(e.target.value)} placeholder="Descrição do risco" className={clsx('flex-1 min-w-[120px]', DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')} />
              <select value={riscoNivel} onChange={(e) => setRiscoNivel(e.target.value)} className={clsx(DesignTokens.border.default, DesignTokens.border.radiusSmall, 'px-3 py-2', DesignTokens.typography.body, DesignTokens.text.primary, 'focus:outline-none focus:ring-2 focus:ring-zinc-500 focus:ring-offset-0')}>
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
          <button type="submit" className={clsx(DesignTokens.button.primary, 'outline-none focus:outline-none focus-visible:outline-none')}>
            Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
