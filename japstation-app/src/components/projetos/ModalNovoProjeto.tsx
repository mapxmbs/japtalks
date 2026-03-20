import React, { useState, useEffect, useCallback } from 'react';
import { X } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { Modal } from '@/components/ui/Modal';
import { projetosService, type CreateProjectPayload } from '@/services/projetos.service';
import { teamService, type TeamMember } from '@/services/team.service';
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

/** Integrantes do time para protótipo. */
const MOCK_TEAM: TeamMember[] = [
  { id: 'mock-admin', name: 'Você (Admin/Gerente)', email: 'admin@japura.com.br', activeTasks: 0, projectCount: 0, role: 'GERENTE', especialidadePrincipal: 'PM', especialidadesSecundarias: [] },
  { id: 'mock-mai', name: 'Mai', email: 'mai@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'UX', especialidadesSecundarias: [] },
  { id: 'mock-marcos', name: 'Marcos', email: 'marcos@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Backend', especialidadesSecundarias: [] },
  { id: 'mock-paulo', name: 'Paulo', email: 'paulo@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Fullstack', especialidadesSecundarias: [] },
  { id: 'mock-silvio', name: 'Silvio', email: 'silvio@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Automação', especialidadesSecundarias: [] },
  { id: 'mock-daniel', name: 'Daniel', email: 'daniel@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Dev', especialidadesSecundarias: [] },
  { id: 'mock-vinicius', name: 'Vinicius', email: 'vinicius@empresa.com', activeTasks: 0, projectCount: 0, role: 'MEMBRO', especialidadePrincipal: 'Dev', especialidadesSecundarias: [] },
];

/** Datas padrão fictícias para protótipo */
const MOCK_DATA_INICIO = '2026-01-03';
const MOCK_DATA_TERMINO = '2026-06-02';
const MOCK_PRAZO_HARD = '2026-06-10';

interface ModalNovoProjetoProps {
  onClose: () => void;
  onCreated: (projectId: string) => void;
  /** Quando preenchido, o modal cria um módulo (subprojeto) deste projeto. */
  projetoPaiId?: string;
  projetoNomePai?: string;
}

export function ModalNovoProjeto({ onClose, onCreated, projetoPaiId, projetoNomePai }: ModalNovoProjetoProps) {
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

  const [dataInicio, setDataInicio] = useState(MOCK_DATA_INICIO);
  const [dataTerminoPlanejada, setDataTerminoPlanejada] = useState(MOCK_DATA_TERMINO);
  const [prazoHard, setPrazoHard] = useState(MOCK_PRAZO_HARD);
  const [pmId, setPmId] = useState('');
  const [membrosIds, setMembrosIds] = useState<Set<string>>(new Set());
  const [membrosAtribuicoes, setMembrosAtribuicoes] = useState<Record<string, string[]>>({});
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

  useEffect(() => {
    teamService.listar().then((res) => {
      const data = (res.data as { data?: TeamMember[] })?.data ?? [];
      const list = Array.isArray(data) && data.length > 0 ? data : MOCK_TEAM;
      setTeam(list);
      if (!pmId) setPmId(list[0]?.id ?? MOCK_TEAM[0].id); // padrão: você (admin)
    }).catch(() => {
      setTeam(MOCK_TEAM);
      if (!pmId) setPmId(MOCK_TEAM[0].id); // você (Admin/Gerente) como padrão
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
      };
      let projectId: string;
      try {
        const res = await projetosService.criar(payload);
        projectId = (res.data as { data?: { id: string } })?.data?.id ?? '';
        if (!projectId) throw new Error('Projeto criado sem ID');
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
      } catch (apiErr: unknown) {
        const isDbError = String((apiErr as { response?: { data?: unknown } })?.response?.data ?? '').includes('does not exist') || (apiErr as { response?: { status: number } })?.response?.status === 500;
        if (isDbError) {
          projectId = `prototipo-${Date.now()}`;
          try {
            const stored = JSON.parse(localStorage.getItem('jap_projetos_prototipo') || '[]');
            stored.push({ id: projectId, ...payload, membrosAtribuicoes, criadoEm: new Date().toISOString() });
            localStorage.setItem('jap_projetos_prototipo', JSON.stringify(stored));
            toast.success('Projeto salvo localmente (modo protótipo). Banco de teste indisponível.');
          } catch {
            toast.error('Erro ao criar projeto. Tabela jap_projects pode não existir no banco.');
            setLoading(false);
            return;
          }
        } else {
          const msg = (apiErr as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Erro ao criar projeto.';
          toast.error(msg);
          setLoading(false);
          return;
        }
      }
      onCreated(projectId);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Erro ao criar projeto.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open onClose={onClose} className="max-w-2xl">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-4">
        <h2 className="text-lg font-semibold text-zinc-900">{projetoPaiId ? 'Novo Módulo' : 'Novo Projeto'}{projetoNomePai ? ` — ${projetoNomePai}` : ''}</h2>
        <button type="button" onClick={onClose} className="p-2 rounded-lg border border-zinc-300 bg-zinc-100 text-zinc-700 hover:bg-zinc-200" aria-label="Fechar">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-6">
        {[1, 2, 3].map((s) => (
          <React.Fragment key={s}>
            <div
              className={clsx(
                'flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium',
                step >= s ? 'bg-zinc-900 text-white' : 'bg-zinc-200 text-zinc-500'
              )}
            >
              {s}
            </div>
            {s !== 3 ? <div className="flex-1 h-0.5 bg-zinc-200" /> : null}
          </React.Fragment>
        ))}
      </div>

      {/* Step 1 — Identidade */}
      {step === 1 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nome *</label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Modernização PABX"
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              minLength={3}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Descrição curta (máx. 120 caracteres)</label>
            <textarea
              value={descricaoCurta}
              onChange={(e) => setDescricaoCurta(e.target.value.slice(0, MAX_DESCRICAO))}
              rows={3}
              maxLength={MAX_DESCRICAO}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
            />
            <p className="text-xs text-zinc-500 mt-0.5">{descricaoCurta.length}/{MAX_DESCRICAO}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Setor(es)</label>
            <p className="text-xs text-zinc-500 mb-2">Marque um ou mais setores (tags)</p>
            <div className="flex flex-wrap gap-2">
              {SETORES.map((s) => (
                <label key={s} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 bg-white cursor-pointer hover:bg-zinc-50">
                  <input type="checkbox" checked={setores.has(s)} onChange={() => toggleSetor(s)} className="rounded border-zinc-400" />
                  <span className="text-sm text-zinc-800">{s}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Categoria</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
            >
              <option value="">Selecione</option>
              {CATEGORIAS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Nível de complexidade</label>
            <select
              value={complexidade}
              onChange={(e) => setComplexidade(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
            >
              {COMPLEXIDADE_OPCOES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Cor do card</label>
            <p className="text-xs text-zinc-500 mb-2">Use como tag visual (setor, prioridade, etc.)</p>
            <div className="flex flex-wrap gap-2">
              {CARD_COLORS.map((c) => (
                <button
                  key={c.value || 'none'}
                  type="button"
                  onClick={() => setCorCard(c.value)}
                  className={clsx(
                    'w-9 h-9 rounded-lg border-2 transition-all',
                    !c.value ? 'bg-white border-zinc-300 hover:border-zinc-400' : CARD_COLOR_BUTTON_CLASS[c.value],
                    corCard === c.value && 'ring-2 ring-offset-2 ring-zinc-600'
                  )}
                  title={c.label}
                  aria-label={c.label}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Tags</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-800 text-sm"
                >
                  {t}
                  <button type="button" onClick={() => removeTag(t)} className="text-zinc-500 hover:text-zinc-700">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                placeholder="Digite e pressione Enter"
                className="flex-1 border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
              <button type="button" onClick={addTag} className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300">
                Adicionar
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Repositórios GitHub (opcional)</label>
            <p className="text-xs text-zinc-500 mb-2">Ex.: https://github.com/empresa/repo — Descrição do repositório</p>
            <div className="space-y-2 mb-2">
              {repositoriosGithub.map((r, i) => (
                <div key={i} className="flex items-center gap-2 flex-wrap rounded-lg border border-zinc-200 bg-zinc-50 p-2">
                  <span className="text-sm text-zinc-800 truncate flex-1 min-w-0">{r.url}</span>
                  {r.descricao && <span className="text-xs text-zinc-500">— {r.descricao}</span>}
                  <button type="button" onClick={() => setRepositoriosGithub((prev) => prev.filter((_, j) => j !== i))} className="text-zinc-500 hover:text-red-600 text-sm">Remover</button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 flex-wrap">
              <input
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="URL do repositório"
                className="flex-1 min-w-[200px] border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900 text-sm"
              />
              <input
                type="text"
                value={repoDescricao}
                onChange={(e) => setRepoDescricao(e.target.value)}
                placeholder="Descrição (opcional)"
                className="flex-1 min-w-[140px] border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900 text-sm"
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
                className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300"
              >
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2 — Cronograma, time, ferramentas, orçamentos */}
      {step === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Data de início (opcional)</label>
              <input
                type="date"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Data de término (opcional)</label>
              <input
                type="date"
                value={dataTerminoPlanejada}
                onChange={(e) => setDataTerminoPlanejada(e.target.value)}
                min={dataInicio || undefined}
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1 text-red-700">
              Deadline real (opcional) — não pode ser alterado sem justificativa
            </label>
            <input
              type="date"
              value={prazoHard}
              onChange={(e) => setPrazoHard(e.target.value)}
              className="w-full border border-red-200 rounded-lg px-3 py-2 text-zinc-900 bg-red-50/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Gestor do projeto *</label>
            <select
              value={pmId}
              onChange={(e) => setPmId(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
            >
              <option value="">Selecione</option>
              {team.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-2">Quem vai participar</label>
            <div className="border border-zinc-300 rounded-lg divide-y divide-zinc-200 max-h-64 overflow-y-auto bg-zinc-50/50">
              {team.filter((u) => u.id !== pmId).map((u) => (
                <div key={u.id} className="px-3 py-2 hover:bg-zinc-100">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={membrosIds.has(u.id)}
                      onChange={() => toggleMembro(u.id)}
                      className="rounded border-zinc-400"
                    />
                    <span className="text-sm font-medium text-zinc-800">{u.name}</span>
                    <span className={clsx('text-xs px-2 py-0.5 rounded', u.role === 'GERENTE' ? 'bg-amber-100 text-amber-800' : 'bg-zinc-200 text-zinc-700')}>
                      {u.role === 'GERENTE' ? 'Gerente' : 'Membro'}
                    </span>
                  </label>
                  {membrosIds.has(u.id) && (
                    <div className="mt-2 ml-6">
                      <span className="text-xs font-medium text-zinc-600 block mb-1.5">Responsabilidades (pode escolher mais de uma)</span>
                      <div className="flex flex-col gap-1.5">
                        {RESPONSABILIDADE_OPCOES.map((op) => {
                          const selected = (membrosAtribuicoes[u.id] ?? []).includes(op);
                          return (
                            <label key={op} className="flex items-center gap-1.5 cursor-pointer text-sm text-zinc-800">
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
                                className="rounded border-zinc-400"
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
                <p className="px-3 py-4 text-sm text-zinc-500">Nenhum usuário disponível. O time é preenchido ao participar de projetos.</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Ferramentas (opcional)</label>
            <p className="text-xs text-zinc-500 mb-2">Ex.: Jira, Figma, GitHub</p>
            <div className="flex flex-wrap gap-2 mb-2">
              {ferramentas.map((f) => (
                <span key={f} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-800 text-sm">
                  {f}
                  <button type="button" onClick={() => removeFerramenta(f)} className="text-zinc-500 hover:text-zinc-700">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={ferramentaInput}
                onChange={(e) => setFerramentaInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFerramenta())}
                placeholder="Digite e pressione Enter"
                className="flex-1 border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
              <button type="button" onClick={addFerramenta} className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300">Adicionar</button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Stakeholders / peças chave (opcional)</label>
            <p className="text-xs text-zinc-500 mb-2">Ex.: Gerente da Logística, TI Infra</p>
            <div className="flex flex-wrap gap-2 mb-2">
              {stakeholders.map((s) => (
                <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 text-sm">
                  {s}
                  <button type="button" onClick={() => removeStakeholder(s)} className="text-violet-500 hover:text-violet-700">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={stakeholderInput}
                onChange={(e) => setStakeholderInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addStakeholder())}
                placeholder="Digite e pressione Enter"
                className="flex-1 border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
              <button type="button" onClick={addStakeholder} className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300">Adicionar</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Orçamento até lançamento (opcional)</label>
              <input
                type="text"
                inputMode="decimal"
                value={orcamentoLancamento}
                onChange={(e) => setOrcamentoLancamento(e.target.value)}
                placeholder="Ex.: 50000"
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-1">Custo para manter (opcional)</label>
              <input
                type="text"
                inputMode="decimal"
                value={custoManutencao}
                onChange={(e) => setCustoManutencao(e.target.value)}
                placeholder="Ex.: mensal"
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
            </div>
          </div>
        </div>
      )}

      {/* Step 3 — Escopo */}
      {step === 3 && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Objetivo principal</label>
            <textarea
              value={objetivo}
              onChange={(e) => setObjetivo(e.target.value)}
              rows={3}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Critérios de sucesso</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {criteriosSucesso.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-200 text-zinc-800 text-sm"
                >
                  {c}
                  <button type="button" onClick={() => removeCriterio(c)} className="text-zinc-500 hover:text-zinc-700">×</button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={criterioInput}
                onChange={(e) => setCriterioInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCriterio())}
                placeholder="Novo critério"
                className="flex-1 border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
              <button type="button" onClick={addCriterio} className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300">
                Adicionar
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Riscos</label>
            <ul className="space-y-2 mb-2">
              {riscos.map((r, i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg bg-zinc-50">
                  <span className="text-sm text-zinc-800">{r.descricao} — {r.nivel}</span>
                  <button type="button" onClick={() => removeRisco(i)} className="text-zinc-500 hover:text-red-600 text-sm">Remover</button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2 flex-wrap">
              <input
                type="text"
                value={riscoDesc}
                onChange={(e) => setRiscoDesc(e.target.value)}
                placeholder="Descrição do risco"
                className="flex-1 min-w-[140px] border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              />
              <select
                value={riscoNivel}
                onChange={(e) => setRiscoNivel(e.target.value)}
                className="border border-zinc-300 rounded-lg px-3 py-2 text-zinc-900"
              >
                {RISCOS_NIVEL.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <button type="button" onClick={addRisco} className="px-4 py-2 rounded-lg bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300">
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between mt-8 pt-4 border-t border-zinc-200">
        <div>
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border-2 border-zinc-400 bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300 shadow-sm">
            Cancelar
          </button>
        </div>
        <div className="flex gap-2">
          {step > 1 && (
            <button type="button" onClick={handleBack} className="px-4 py-2 rounded-lg border-2 border-zinc-400 bg-zinc-200 text-zinc-800 text-sm font-medium hover:bg-zinc-300 shadow-sm">
              Voltar
            </button>
          )}
          {step < 3 ? (
            <button type="button" onClick={handleNext} className="px-4 py-2 rounded-lg bg-japhub-text text-white text-sm font-medium hover:opacity-90 border border-zinc-700 shadow-md">
              Próximo
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-japhub-text text-white text-sm font-medium hover:opacity-90 border border-zinc-700 shadow-md disabled:opacity-50"
            >
              {loading ? 'Criando...' : 'Criar Projeto'}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
