import React, { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/Modal';
import { projetosService, type CreateProjectPayload } from '@/services/projetos.service';
import { fetchTeamForProjectForm, type TeamMember } from '@/services/team.service';
import { japApi } from '@/services/api';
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

/** Opções de responsabilidade no projeto (quem faz o quê). Valores reais para o banco — ver JAPSTATION_BACKEND_MANUAL.md. */
export const RESPONSABILIDADE_OPCOES = [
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
] as const;

export type ResponsabilidadeTipo = (typeof RESPONSABILIDADE_OPCOES)[number];


interface ModalNovoProjetoProps {
  onClose: () => void;
  onCreated: (projectId: string) => void;
  /** Quando preenchido, o modal cria um módulo (subprojeto) deste projeto. */
  projetoPaiId?: string;
  projetoNomePai?: string;
  /** Cria um projeto macro (agrupador). Só deve ser usado com permissão admin/head. */
  criarComoProjetoMacro?: boolean;
  /** Ao criar projeto dentro de um macro, o select fica fixo neste ID. */
  projetoMacroIdInicial?: string;
  /** Lista de macros para o select opcional (aba Todos / novo projeto). */
  listaMacrosDisponiveis?: { id: string; nome: string; codigoInterno?: string }[];
}

export function ModalNovoProjeto({
  onClose,
  onCreated,
  projetoPaiId,
  projetoNomePai,
  criarComoProjetoMacro = false,
  projetoMacroIdInicial,
  listaMacrosDisponiveis = [],
}: ModalNovoProjetoProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [team, setTeam] = useState<TeamMember[]>([]);

  const [nome, setNome] = useState('');
  const [descricaoCurta, setDescricaoCurta] = useState('');
  const [setores, setSetores] = useState<Set<string>>(new Set());
  const [categoria, setCategoria] = useState<string>('');
  const [complexidade, setComplexidade] = useState<string>('medio');
  const [corCard, setCorCard] = useState<string>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');

  const [dataInicio, setDataInicio] = useState('');
  const [dataTerminoPlanejada, setDataTerminoPlanejada] = useState('');
  const [prazoHard, setPrazoHard] = useState('');
  const [pmId, setPmId] = useState('');
  const [membrosIds, setMembrosIds] = useState<Set<string>>(new Set());
  const [membrosAtribuicoes, setMembrosAtribuicoes] = useState<Record<string, string[]>>({});
  const [pmAtribuicoes, setPmAtribuicoes] = useState<string[]>([]);
  const [ferramentas, setFerramentas] = useState<string[]>([]);
  const [ferramentaInput, setFerramentaInput] = useState('');
  const [repositoriosGithub, setRepositoriosGithub] = useState<{ url: string; descricao?: string }[]>([]);
  const [repoUrl, setRepoUrl] = useState('');
  const [repoDescricao, setRepoDescricao] = useState('');
  const [stakeholders, setStakeholders] = useState<string[]>([]);
  const [stakeholderInput, setStakeholderInput] = useState('');
  const [orcamentoLancamento, setOrcamentoLancamento] = useState('');
  const [custoManutencao, setCustoManutencao] = useState('');

  const [objetivo, setObjetivo] = useState('');
  const [criteriosSucesso, setCriteriosSucesso] = useState<string[]>([]);
  const [criterioInput, setCriterioInput] = useState('');
  const [riscos, setRiscos] = useState<{ descricao: string; nivel: string }[]>([]);
  const [riscoDesc, setRiscoDesc] = useState('');
  const [riscoNivel, setRiscoNivel] = useState<string>('médio');
  const [projetoMacroIdOpcional, setProjetoMacroIdOpcional] = useState('');

  useEffect(() => {
    setProjetoMacroIdOpcional(projetoMacroIdInicial ?? '');
  }, [projetoMacroIdInicial, criarComoProjetoMacro]);

  useEffect(() => {
    fetchTeamForProjectForm()
      .then((data) => {
        setTeam(data);
        if (!pmId && data.length > 0) setPmId(data[0].id);
      })
      .catch(() => {
        setTeam([]);
        toast.error('Não foi possível carregar participantes do JapStation.');
      });
  }, []);

  const addTag = useCallback(() => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      setTags((prev) => [...prev, t]);
      setTagInput('');
    }
  }, [tagInput, tags]);

  const removeTag = useCallback((tag: string) => {
    setTags((prev) => prev.filter((x) => x !== tag));
  }, []);

  const addCriterio = useCallback(() => {
    const c = criterioInput.trim();
    if (c) {
      setCriteriosSucesso((prev) => [...prev, c]);
      setCriterioInput('');
    }
  }, [criterioInput]);

  const removeCriterio = useCallback((item: string) => {
    setCriteriosSucesso((prev) => prev.filter((x) => x !== item));
  }, []);

  const addRisco = useCallback(() => {
    const d = riscoDesc.trim();
    if (d) {
      setRiscos((prev) => [...prev, { descricao: d, nivel: riscoNivel }]);
      setRiscoDesc('');
    }
  }, [riscoDesc, riscoNivel]);

  const removeRisco = useCallback((idx: number) => {
    setRiscos((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const toggleMembro = useCallback((id: string) => {
    setMembrosIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleSetor = useCallback((s: string) => {
    setSetores((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  }, []);

  const addFerramenta = useCallback(() => {
    const t = ferramentaInput.trim();
    if (t && !ferramentas.includes(t)) {
      setFerramentas((prev) => [...prev, t]);
      setFerramentaInput('');
    }
  }, [ferramentaInput, ferramentas]);

  const removeFerramenta = useCallback((t: string) => {
    setFerramentas((prev) => prev.filter((x) => x !== t));
  }, []);

  const addStakeholder = useCallback(() => {
    const t = stakeholderInput.trim();
    if (t && !stakeholders.includes(t)) {
      setStakeholders((prev) => [...prev, t]);
      setStakeholderInput('');
    }
  }, [stakeholderInput, stakeholders]);

  const removeStakeholder = useCallback((t: string) => {
    setStakeholders((prev) => prev.filter((x) => x !== t));
  }, []);

  const validateStep1 = (): boolean => {
    if (nome.trim().length < 3) {
      toast.error('Nome deve ter no mínimo 3 caracteres.');
      return false;
    }
    if (descricaoCurta.length > MAX_DESCRICAO) {
      toast.error(`Descrição curta no máximo ${MAX_DESCRICAO} caracteres.`);
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (dataInicio && dataTerminoPlanejada && dataTerminoPlanejada < dataInicio) {
      toast.error('Data de término deve ser igual ou posterior à data de início.');
      return false;
    }
    if (!pmId) {
      toast.error('Selecione o gestor do projeto.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step < 3) setStep((s) => s + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep((s) => s - 1);
  };

  const handleSubmit = async () => {
    if (step !== 3) return;
    if (!validateStep1() || !validateStep2()) return;

    setLoading(true);
    try {
      const payload: CreateProjectPayload = {
        nome: nome.trim(),
        descricaoCurta: descricaoCurta.trim() || null,
        categoria: categoria || null,
        setores: [...setores],
        complexidade: complexidade || null,
        corCard: corCard || null,
        tags,
        dataInicio: dataInicio || null,
        dataTerminoPlanejada: dataTerminoPlanejada || null,
        prazoHard: prazoHard || null,
        pmId,
        ferramentas,
        stakeholders,
        orcamentoLancamento: orcamentoLancamento.trim() ? (parseFloat(orcamentoLancamento.replace(',', '.')) || null) : null,
        custoManutencao: custoManutencao.trim() ? (parseFloat(custoManutencao.replace(',', '.')) || null) : null,
        objetivo: objetivo.trim() || null,
        criteriosSucesso,
        riscos: riscos.length > 0 ? riscos : undefined,
        ...(repositoriosGithub.length > 0 ? { repositoriosGithub } : {}),
        ...(projetoPaiId ? { projetoPaiId } : {}),
        ...(criarComoProjetoMacro
          ? { ehProjetoMacro: true, projetoMacroId: null }
          : {
              projetoMacroId:
                projetoMacroIdInicial || projetoMacroIdOpcional
                  ? (projetoMacroIdInicial || projetoMacroIdOpcional)
                  : null,
            }),
      };
      const res = await projetosService.criar(payload);
      const projectId = (res.data as { data?: { id: string } })?.data?.id ?? '';
      if (!projectId) throw new Error('Projeto criado sem ID');
      if (pmAtribuicoes.length > 0) {
        await japApi.patch(`/projects/${projectId}/members/${pmId}`, {
          atribuicao: pmAtribuicoes.join(', '),
        });
      }
      const toAdd = [...membrosIds].filter((id) => id !== pmId);
      for (const userId of toAdd) {
        await japApi.post(`/projects/${projectId}/members`, {
          userId,
          role: 'MEMBRO',
          atribuicao: (membrosAtribuicoes[userId] ?? []).length > 0
            ? (membrosAtribuicoes[userId] ?? []).join(', ')
            : undefined,
        });
      }
      toast.success('Projeto criado com sucesso.');
      onCreated(projectId);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Erro ao criar projeto.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose}>
      <div className={clsx('flex items-center justify-between pb-4 mb-4')}>
        <div>
          <h2 className={DesignTokens.typography.modalTitle}>
            {projetoPaiId
              ? 'Novo módulo'
              : criarComoProjetoMacro
                ? 'Novo projeto macro'
                : 'Novo projeto'}
          </h2>
          {projetoPaiId && projetoNomePai ? (
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mt-1 max-w-xl')}>
              Vinculado ao projeto <span className="font-semibold text-zinc-900">{projetoNomePai}</span>. O que você está
              criando agora é o <span className="font-medium text-zinc-800">módulo</span> (subprojeto), não substitui o
              projeto acima.
            </p>
          ) : null}
        </div>
        <button type="button" onClick={onClose} className={clsx(DesignTokens.button.icon, 'p-2')} aria-label="Fechar">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Step indicator */}
      <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'mb-6')}>
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <div
              className={clsx(
                'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium',
                step >= s 
                  ? clsx(DesignTokens.bg.dark, DesignTokens.text.white) 
                  : clsx(DesignTokens.bg.tertiary, DesignTokens.text.tertiary)
              )}
            >
              {s}
            </div>
            {s !== 3 ? <div className={clsx('flex-1 h-0.5', DesignTokens.bg.tertiary)} /> : null}
          </React.Fragment>
        ))}
      </div>

      {/* Step 1 — Identidade */}
      {step === 1 && (
        <div className={DesignTokens.spacing.section}>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Nome *</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Modernização PABX"
              className={clsx(DesignTokens.form.controlSm)}
              minLength={3}
            />
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Descrição curta (máx. 120 caracteres)</label>
            <textarea
              value={descricaoCurta}
              onChange={(e) => setDescricaoCurta(e.target.value.slice(0, MAX_DESCRICAO))}
              rows={3}
              maxLength={MAX_DESCRICAO}
              className={clsx(DesignTokens.form.controlSm)}
            />
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>{descricaoCurta.length}/{MAX_DESCRICAO}</p>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Setor(es)</label>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>Marque um ou mais setores (tags)</p>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
              {SETORES.map((s) => (
                <label key={s} className={clsx('inline-flex items-center gap-1.5 px-3 py-1.5', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100 cursor-pointer', DesignTokens.animation.transition, 'hover:bg-zinc-200/80')}>
                  <input type="checkbox" checked={setores.has(s)} onChange={() => toggleSetor(s)} className="h-4 w-4 rounded border-0 text-zinc-900 focus:ring-zinc-400" />
                  <span className={clsx(DesignTokens.typography.body, DesignTokens.text.primary)}>{s}</span>
                </label>
              ))}
            </div>
          </div>
          {!projetoPaiId && !criarComoProjetoMacro && (
            <div>
              <label className={clsx('block mb-1', DesignTokens.typography.label)}>
                Projeto macro <span className={clsx(DesignTokens.text.tertiary, 'font-normal')}>(opcional)</span>
              </label>
              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>
                Projetos simples ficam sem macro. Linhas como JapHub agrupam JapLog, etc.
              </p>
              {projetoMacroIdInicial ? (
                <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary)}>
                  Vinculado a:{' '}
                  <strong>
                    {listaMacrosDisponiveis.find((m) => m.id === projetoMacroIdInicial)?.nome ?? 'Macro selecionado'}
                  </strong>
                </p>
              ) : (
                <select
                  value={projetoMacroIdOpcional}
                  onChange={(e) => setProjetoMacroIdOpcional(e.target.value)}
                  className={clsx(DesignTokens.form.controlSm)}
                >
                  <option value="">Nenhum — projeto simples</option>
                  {listaMacrosDisponiveis.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}
                      {m.codigoInterno ? ` (${m.codigoInterno})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
          {criarComoProjetoMacro && !projetoPaiId && (
            <div
              className={clsx(
                DesignTokens.border.radius,
                'border border-violet-200 bg-violet-50/80',
                DesignTokens.card.paddingSmall
              )}
            >
              <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>
                Este registro será um <strong>projeto macro</strong> (agrupador). Os projetos de linha (ex.: JapLog) são
                criados depois e vinculados a ele.
              </p>
            </div>
          )}
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Categoria</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className={clsx(DesignTokens.form.controlSm)}
            >
              <option value="">Selecione</option>
              {CATEGORIAS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Nível de complexidade</label>
            <select
              value={complexidade}
              onChange={(e) => setComplexidade(e.target.value)}
              className={clsx(DesignTokens.form.controlSm)}
            >
              {COMPLEXIDADE_OPCOES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Cor do card</label>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>Use como tag visual (setor, prioridade, etc.)</p>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
              {CARD_COLORS.map((c) => (
                <button
                  key={c.value || 'none'}
                  type="button"
                  onClick={() => setCorCard(c.value)}
                  className={clsx(
                    'w-9 h-9',
                    DesignTokens.border.radiusSmall,
                    'border-0',
                    DesignTokens.animation.transition,
                    !c.value ? clsx(DesignTokens.bg.tertiary, 'ring-1 ring-zinc-300/40 hover:ring-zinc-400/60') : CARD_COLOR_BUTTON_CLASS[c.value],
                    corCard === c.value && 'ring-2 ring-offset-2 ring-zinc-600'
                  )}
                  title={c.label}
                  aria-label={c.label}
                />
              ))}
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Tags</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {tags.map((t) => (
                <span
                  key={t}
                  className={clsx('inline-flex items-center gap-1 px-2.5 py-1 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}
                >
                  {t}
                  <button type="button" onClick={() => removeTag(t)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                placeholder="Digite e pressione Enter"
                className={clsx(DesignTokens.form.controlInline)}
              />
              <button type="button" onClick={addTag} className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}>
                Adicionar
              </button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Repositórios GitHub (opcional)</label>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>Ex.: https://github.com/empresa/repo — Descrição do repositório</p>
            <div className={clsx(DesignTokens.spacing.section, 'mb-2')}>
              {repositoriosGithub.map((r, i) => (
                <div key={i} className={clsx('flex items-center', DesignTokens.spacing.gapSmall, 'flex-wrap', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-100', 'p-2')}>
                  <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'truncate flex-1 min-w-0')}>{r.url}</span>
                  {r.descricao && <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>— {r.descricao}</span>}
                  <button type="button" onClick={() => setRepositoriosGithub((prev) => prev.filter((_, j) => j !== i))} className={clsx(DesignTokens.text.tertiary, DesignTokens.animation.transition, 'hover:', DesignTokens.text.error, DesignTokens.typography.bodySmall)}>Remover</button>
                </div>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall, 'flex-wrap')}>
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="URL do repositório"
                className={clsx(DesignTokens.form.controlInline, 'min-w-[200px]', DesignTokens.typography.bodySmall)}
              />
              <input
                type="text"
                value={repoDescricao}
                onChange={(e) => setRepoDescricao(e.target.value)}
                placeholder="Descrição (opcional)"
                className={clsx(DesignTokens.form.controlInline, 'min-w-[140px]', DesignTokens.typography.bodySmall)}
              />
              <button
                type="button"
                onClick={() => {
                  if (repoUrl.trim()) {
                    setRepositoriosGithub((prev) => [...prev, { url: repoUrl.trim(), descricao: repoDescricao.trim() || undefined }]);
                    setRepoUrl('');
                    setRepoDescricao('');
                  }
                }}
                className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}
              >
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 — Cronograma, time, ferramentas, orçamentos */}
      {step === 2 && (
        <div className={DesignTokens.spacing.section}>
          <div className={clsx('grid grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1', DesignTokens.typography.label)}>Data de início (opcional)</label>
              <input
                type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className={clsx(DesignTokens.form.controlSm)}
            />
            </div>
            <div>
              <label className={clsx('block mb-1', DesignTokens.typography.label)}>Data de término (opcional)</label>
              <input
                type="date"
              value={dataTerminoPlanejada}
              onChange={(e) => setDataTerminoPlanejada(e.target.value)}
              min={dataInicio || undefined}
              className={clsx(DesignTokens.form.controlSm)}
            />
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label, DesignTokens.text.error)}>
              Deadline real (opcional) — não pode ser alterado sem justificativa
            </label>
            <input
              type="date"
              value={prazoHard}
              onChange={(e) => setPrazoHard(e.target.value)}
              className={clsx('w-full border-0 rounded-lg px-3 py-2', DesignTokens.text.primary, 'bg-red-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-200/80')}
            />
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Gestor do projeto *</label>
            <select
              value={pmId}
              onChange={(e) => { setPmId(e.target.value); setPmAtribuicoes([]); }}
              className={clsx(DesignTokens.form.controlSm)}
            >
              <option value="">Selecione</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            {pmId && (
              <div className="mt-3 ml-1">
                <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'block mb-1.5 font-medium')}>Responsabilidades do gestor (opcional)</span>
                <div className={clsx('flex flex-col', DesignTokens.spacing.gapSmall)}>
                  {RESPONSABILIDADE_OPCOES.map((op) => {
                    const selected = pmAtribuicoes.includes(op);
                    return (
                      <label key={op} className={clsx('flex items-center gap-1.5 cursor-pointer', DesignTokens.typography.body, DesignTokens.text.primary)}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => {
                            setPmAtribuicoes((prev) =>
                              selected ? prev.filter((x) => x !== op) : [...prev, op]
                            );
                          }}
                          className="h-4 w-4 rounded border-0 text-zinc-900 focus:ring-zinc-400"
                        />
                        {op}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div>
            <label className={clsx('block mb-2', DesignTokens.typography.label)}>Quem vai participar</label>
            <div className={clsx('rounded-xl max-h-64 overflow-y-auto border-0', DesignTokens.bg.secondary, 'divide-y divide-zinc-200/80 shadow-inner shadow-zinc-950/5')}>
              {team.filter((u) => u.id !== pmId).map((u) => (
                <div key={u.id} className={clsx('px-3 py-2', DesignTokens.animation.transition, 'hover:bg-zinc-100')}>
                  <label className={clsx('flex items-center', DesignTokens.spacing.gap, 'cursor-pointer')}>
                    <input
                      type="checkbox"
                      checked={membrosIds.has(u.id)}
                      onChange={() => toggleMembro(u.id)}
                      className="h-4 w-4 rounded border-0 text-zinc-900 focus:ring-zinc-400"
                    />
                    <span className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, 'font-medium')}>{u.name}</span>
                    <span className={clsx(DesignTokens.typography.bodySmall, 'px-2 py-0.5 rounded', u.role === 'GERENTE' ? clsx(DesignTokens.bg.secondary, DesignTokens.text.warning) : clsx(DesignTokens.bg.tertiary, DesignTokens.text.secondary))}>
                      {u.role === 'GERENTE' ? 'Gerente' : 'Membro'}
                    </span>
                  </label>
                  {membrosIds.has(u.id) && (
                    <div className="mt-2 ml-6">
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'block mb-1.5 font-medium')}>Responsabilidades (pode escolher mais de uma)</span>
                      <div className={clsx('flex flex-col', DesignTokens.spacing.gapSmall)}>
                        {RESPONSABILIDADE_OPCOES.map((op) => {
                          const selected = (membrosAtribuicoes[u.id] ?? []).includes(op);
                          return (
                            <label key={op} className={clsx('flex items-center gap-1.5 cursor-pointer', DesignTokens.typography.body, DesignTokens.text.primary)}>
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={() => {
                                  setMembrosAtribuicoes((prev) => {
                                    const list = prev[u.id] ?? [];
                                    const next = selected ? list.filter((x) => x !== op) : [...list, op];
                                    return { ...prev, [u.id]: next };
                                  });
                                }}
                                className="h-4 w-4 rounded border-0 text-zinc-900 focus:ring-zinc-400"
                              />
                              {op}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {team.length === 0 && (
                <p className={clsx('px-3 py-4', DesignTokens.typography.body, DesignTokens.text.tertiary)}>Nenhum usuário disponível. O time é preenchido ao participar de projetos.</p>
              )}
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Ferramentas (opcional)</label>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>Ex.: Jira, Figma, GitHub</p>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {ferramentas.map((f) => (
                <span key={f} className={clsx('inline-flex items-center gap-1 px-2.5 py-1 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}>
                  {f}
                  <button type="button" onClick={() => removeFerramenta(f)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input
                type="text"
                value={ferramentaInput}
                onChange={(e) => setFerramentaInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFerramenta())}
                placeholder="Digite e pressione Enter"
                className={clsx(DesignTokens.form.controlInline)}
              />
              <button type="button" onClick={addFerramenta} className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}>Adicionar</button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Stakeholders / peças chave (opcional)</label>
            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mb-2')}>Ex.: Gerente da Logística, TI Infra</p>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {stakeholders.map((s) => (
                <span key={s} className={clsx('inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-100 text-violet-800', DesignTokens.typography.body)}>
                  {s}
                  <button type="button" onClick={() => removeStakeholder(s)} className={clsx('text-violet-500', DesignTokens.animation.transition, 'hover:text-violet-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input
                type="text"
                value={stakeholderInput}
                onChange={(e) => setStakeholderInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStakeholder())}
                placeholder="Digite e pressione Enter"
                className={clsx(DesignTokens.form.controlInline)}
              />
              <button type="button" onClick={addStakeholder} className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}>Adicionar</button>
            </div>
          </div>
          <div className={clsx('grid grid-cols-2', DesignTokens.spacing.gap)}>
            <div>
              <label className={clsx('block mb-1', DesignTokens.typography.label)}>Orçamento até lançamento (opcional)</label>
              <input
                type="text"
                inputMode="decimal"
                value={orcamentoLancamento}
                onChange={(e) => setOrcamentoLancamento(e.target.value)}
                placeholder="Ex.: 50000"
                className={clsx(DesignTokens.form.controlSm)}
              />
            </div>
            <div>
              <label className={clsx('block mb-1', DesignTokens.typography.label)}>Custo para manter (opcional)</label>
              <input
                type="text"
                inputMode="decimal"
                value={custoManutencao}
                onChange={(e) => setCustoManutencao(e.target.value)}
                placeholder="Ex.: mensal"
                className={clsx(DesignTokens.form.controlSm)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 3 — Escopo */}
      {step === 3 && (
        <div className={DesignTokens.spacing.section}>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Objetivo principal</label>
            <textarea
              value={objetivo}
              onChange={(e) => setObjetivo(e.target.value)}
              rows={3}
              className={clsx(DesignTokens.form.controlSm)}
            />
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Critérios de sucesso</label>
            <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall, 'mb-2')}>
              {criteriosSucesso.map((c) => (
                <span
                  key={c}
                  className={clsx('inline-flex items-center gap-1 px-2.5 py-1 rounded-full', DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body)}
                >
                  {c}
                  <button type="button" onClick={() => removeCriterio(c)} className={clsx(DesignTokens.text.tertiary, 'hover:text-zinc-700')}>×</button>
                </span>
              ))}
            </div>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
              <input
                type="text"
                value={criterioInput}
                onChange={(e) => setCriterioInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCriterio())}
                placeholder="Novo critério"
                className={clsx(DesignTokens.form.controlInline)}
              />
              <button type="button" onClick={addCriterio} className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}>
                Adicionar
              </button>
            </div>
          </div>
          <div>
            <label className={clsx('block mb-1', DesignTokens.typography.label)}>Riscos</label>
            <ul className={clsx(DesignTokens.spacing.section, 'mb-2')}>
              {riscos.map((r, i) => (
                <li key={i} className={clsx('flex items-center justify-between', DesignTokens.spacing.gapSmall, 'py-1.5 px-2', DesignTokens.border.radiusSmall, DesignTokens.bg.secondary)}>
                  <span className={clsx(DesignTokens.typography.body, DesignTokens.text.primary)}>{r.descricao} — {r.nivel}</span>
                  <button type="button" onClick={() => removeRisco(i)} className={clsx(DesignTokens.text.tertiary, 'hover:text-red-600', DesignTokens.typography.body)}>Remover</button>
                </li>
              ))}
            </ul>
            <div className={clsx('flex', DesignTokens.spacing.gapSmall, 'flex-wrap')}>
              <input
                type="text"
                value={riscoDesc}
                onChange={(e) => setRiscoDesc(e.target.value)}
                placeholder="Descrição do risco"
                className={clsx(DesignTokens.form.controlInline, 'min-w-[140px]')}
              />
              <select
                value={riscoNivel}
                onChange={(e) => setRiscoNivel(e.target.value)}
                className={clsx(DesignTokens.form.controlSm, 'w-auto min-w-[120px]')}
              >
                {RISCOS_NIVEL.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <button type="button" onClick={addRisco} className={clsx('px-4 py-2', DesignTokens.border.radiusSmall, DesignTokens.bg.tertiary, DesignTokens.text.primary, DesignTokens.typography.body, 'font-medium', DesignTokens.animation.transition, 'hover:bg-zinc-300')}>
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={clsx('flex justify-between items-center -mx-6 -mb-6 px-6 pb-6 mt-8 pt-4 bg-zinc-50/70')}>
        <button type="button" onClick={onClose} className={clsx(DesignTokens.button.secondary, 'outline-none focus:outline-none focus-visible:outline-none')}>
          Cancelar
        </button>
        <div className={clsx('flex', DesignTokens.spacing.gapSmall)}>
          {step > 1 && (
            <button type="button" onClick={handleBack} className={DesignTokens.button.secondary}>
              Voltar
            </button>
          )}
          {step < 3 ? (
            <button type="button" onClick={handleNext} className={DesignTokens.button.primary}>
              Próximo
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}
            >
              {loading ? 'Criando...' : 'Criar Projeto'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
