import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  Target,
  Palette,
  Code,
  Server,
  Monitor,
  Zap,
  TestTube,
  Rocket,
  Settings,
  Crown,
  Briefcase,
  Users,
  CheckCircle2,
  FileText,
  Sparkles,
  Edit,
  X,
  Save,
  Plus,
  Trash2,
  UserPlus,
  History,
  Layers
} from 'lucide-react';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';
import clsx from 'clsx';

interface PapelItem {
  id: number;
  titulo: string;
  objetivo: string;
  responsabilidades: string[];
  entregaveis: string[];
  papelNoProjeto?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  borderColor: string;
  category: 'estrategia' | 'design' | 'tecnico' | 'desenvolvimento' | 'operacao' | 'gestao';
}

const PAPEIS: PapelItem[] = [
  {
    id: 1,
    titulo: 'Estratégia e Descoberta',
    objetivo: 'Compreender o problema a ser resolvido e definir a direção estratégica do projeto.',
    responsabilidades: [
      'Identificar problemas, oportunidades ou necessidades de melhoria.',
      'Realizar levantamento de requisitos junto às áreas envolvidas.',
      'Conduzir entrevistas com usuários ou stakeholders.',
      'Analisar processos atuais e identificar gargalos.',
      'Avaliar viabilidade técnica e operacional da solução.',
      'Definir escopo inicial do projeto.',
      'Priorizar funcionalidades ou entregas.',
      'Definir objetivos e resultados esperados.',
    ],
    entregaveis: [
      'Definição clara do problema',
      'Escopo inicial do projeto',
      'Requisitos funcionais',
      'Objetivos e métricas de sucesso',
    ],
    icon: <Target className="w-5 h-5" />,
    color: 'text-violet-700',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    category: 'estrategia',
  },
  {
    id: 2,
    titulo: 'Produto, UX e Design',
    objetivo: 'Definir a experiência do usuário e estruturar a solução de forma funcional, intuitiva e eficiente.',
    responsabilidades: [
      'Estruturar a experiência do usuário (UX).',
      'Mapear a jornada do usuário.',
      'Definir arquitetura de informação da solução.',
      'Criar wireframes e protótipos.',
      'Desenvolver interfaces visuais (UI).',
      'Garantir consistência visual e usabilidade.',
      'Validar conceitos com usuários quando necessário.',
    ],
    entregaveis: [
      'Wireframes',
      'Protótipos',
      'Layouts de interface',
      'Estrutura de navegação do sistema',
    ],
    icon: <Palette className="w-5 h-5" />,
    color: 'text-pink-700',
    bgColor: 'bg-pink-50',
    borderColor: 'border-pink-200',
    category: 'design',
  },
  {
    id: 3,
    titulo: 'Arquitetura e Planejamento Técnico',
    objetivo: 'Definir a estrutura técnica da solução garantindo escalabilidade, segurança e integração com os sistemas existentes.',
    responsabilidades: [
      'Definir arquitetura do sistema.',
      'Escolher tecnologias e stack técnica.',
      'Planejar estrutura de banco de dados.',
      'Definir modelo de APIs e integrações.',
      'Planejar escalabilidade e performance.',
      'Garantir boas práticas de desenvolvimento.',
      'Avaliar impactos técnicos da solução.',
    ],
    entregaveis: [
      'Arquitetura técnica definida',
      'Estrutura de dados',
      'Plano de integrações',
      'Documentação técnica da solução',
    ],
    icon: <Code className="w-5 h-5" />,
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    category: 'tecnico',
  },
  {
    id: 4,
    titulo: 'Desenvolvimento – Backend',
    objetivo: 'Implementar a lógica de negócio e os serviços que suportam o funcionamento do sistema.',
    responsabilidades: [
      'Desenvolver lógica de negócio da aplicação.',
      'Criar e manter APIs.',
      'Implementar integrações com sistemas externos.',
      'Gerenciar banco de dados e persistência de dados.',
      'Garantir segurança e integridade das informações.',
      'Otimizar performance de processamento.',
    ],
    entregaveis: [
      'APIs e serviços backend',
      'Regras de negócio implementadas',
      'Integrações funcionais',
      'Estrutura de dados operacional',
    ],
    icon: <Server className="w-5 h-5" />,
    color: 'text-indigo-700',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-200',
    category: 'desenvolvimento',
  },
  {
    id: 5,
    titulo: 'Desenvolvimento – Frontend',
    objetivo: 'Construir a interface do sistema e garantir interação adequada entre usuário e aplicação.',
    responsabilidades: [
      'Implementar interfaces do sistema.',
      'Conectar frontend às APIs e serviços backend.',
      'Garantir responsividade e compatibilidade entre dispositivos.',
      'Implementar interações da interface.',
      'Garantir aderência ao design definido.',
    ],
    entregaveis: [
      'Interfaces funcionais',
      'Componentes visuais implementados',
      'Integração com backend',
    ],
    icon: <Monitor className="w-5 h-5" />,
    color: 'text-cyan-700',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
    category: 'desenvolvimento',
  },
  {
    id: 6,
    titulo: 'Automações e Integrações',
    objetivo: 'Automatizar processos e integrar sistemas para aumentar eficiência operacional.',
    responsabilidades: [
      'Criar automações de processos.',
      'Desenvolver integrações entre plataformas e sistemas.',
      'Implementar webhooks e rotinas automatizadas.',
      'Integrar ferramentas internas (Slack, Google Workspace, CRM, etc).',
      'Reduzir tarefas manuais através de automações.',
    ],
    entregaveis: [
      'Fluxos automatizados',
      'Integrações entre sistemas',
      'Bots ou rotinas automatizadas',
    ],
    icon: <Zap className="w-5 h-5" />,
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    category: 'operacao',
  },
  {
    id: 7,
    titulo: 'Qualidade e Testes (QA)',
    objetivo: 'Garantir que a solução funcione corretamente antes de ser disponibilizada para uso.',
    responsabilidades: [
      'Realizar testes funcionais.',
      'Identificar e registrar bugs.',
      'Validar integrações e fluxos do sistema.',
      'Testar cenários de uso.',
      'Garantir estabilidade antes da implantação.',
    ],
    entregaveis: [
      'Relatórios de testes',
      'Lista de bugs identificados',
      'Validação de funcionalidades',
    ],
    icon: <TestTube className="w-5 h-5" />,
    color: 'text-emerald-700',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    category: 'operacao',
  },
  {
    id: 8,
    titulo: 'Implantação',
    objetivo: 'Disponibilizar o sistema ou funcionalidade para uso em ambiente de produção.',
    responsabilidades: [
      'Realizar deploy do sistema.',
      'Configurar ambientes de produção.',
      'Garantir que integrações estejam operacionais.',
      'Monitorar funcionamento inicial após implantação.',
      'Corrigir eventuais problemas de lançamento.',
    ],
    entregaveis: [
      'Sistema publicado',
      'Ambiente configurado',
      'Primeira validação em produção',
    ],
    icon: <Rocket className="w-5 h-5" />,
    color: 'text-orange-700',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    category: 'operacao',
  },
  {
    id: 9,
    titulo: 'Operação e Evolução',
    objetivo: 'Garantir o funcionamento contínuo da solução e promover melhorias ao longo do tempo.',
    responsabilidades: [
      'Monitorar funcionamento do sistema.',
      'Atender demandas de suporte.',
      'Coletar feedbacks de usuários.',
      'Identificar oportunidades de melhoria.',
      'Planejar evoluções e novas funcionalidades.',
    ],
    entregaveis: [
      'Melhorias contínuas',
      'Correções de bugs',
      'Evoluções do sistema',
    ],
    icon: <Settings className="w-5 h-5" />,
    color: 'text-slate-700',
    bgColor: 'bg-slate-50',
    borderColor: 'border-slate-200',
    category: 'operacao',
  },
  {
    id: 10,
    titulo: 'Executive Sponsor',
    objetivo: 'Garantir suporte institucional ao projeto e viabilizar recursos necessários.',
    responsabilidades: [
      'Aprovar início do projeto.',
      'Garantir recursos e apoio institucional.',
      'Destravar decisões estratégicas.',
      'Apoiar o projeto em nível organizacional.',
    ],
    entregaveis: [],
    papelNoProjeto: 'O Executive Sponsor atua como patrocinador do projeto dentro da organização.',
    icon: <Crown className="w-5 h-5" />,
    color: 'text-yellow-700',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
    category: 'gestao',
  },
  {
    id: 11,
    titulo: 'Product Owner',
    objetivo: 'Garantir que o projeto entregue valor para o negócio e para os usuários.',
    responsabilidades: [
      'Definir prioridades do produto.',
      'Validar funcionalidades e entregas.',
      'Representar necessidades dos usuários.',
      'Aprovar mudanças de escopo.',
      'Acompanhar evolução do produto.',
    ],
    entregaveis: [],
    papelNoProjeto: 'O Product Owner é o responsável por direcionar o que deve ser construído.',
    icon: <Briefcase className="w-5 h-5" />,
    color: 'text-teal-700',
    bgColor: 'bg-teal-50',
    borderColor: 'border-teal-200',
    category: 'gestao',
  },
  {
    id: 12,
    titulo: 'Project Lead',
    objetivo: 'Coordenar a execução do projeto garantindo organização e cumprimento das etapas.',
    responsabilidades: [
      'Coordenar execução do projeto.',
      'Acompanhar progresso das atividades.',
      'Garantir comunicação entre envolvidos.',
      'Organizar backlog e tarefas.',
      'Garantir alinhamento entre estratégia e execução.',
    ],
    entregaveis: [],
    papelNoProjeto: 'O Project Lead é responsável por garantir que o projeto avance e seja entregue.',
    icon: <Users className="w-5 h-5" />,
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    category: 'gestao',
  },
];

type PapelCategory = PapelItem['category'];
const PAPEL_CATEGORY_ORDER: PapelCategory[] = [
  'estrategia',
  'design',
  'tecnico',
  'desenvolvimento',
  'operacao',
  'gestao',
];
const PAPEL_CATEGORY_LABELS: Record<PapelCategory, string> = {
  estrategia: 'Estratégia',
  design: 'UX & Design',
  tecnico: 'Arquitetura',
  desenvolvimento: 'Desenvolvimento',
  operacao: 'Operação',
  gestao: 'Gestão',
};

// Função para verificar se usuário é admin
function isUserAdmin(user: { name?: string | null; email?: string | null } | null): boolean {
  if (!user) return false;
  const name = (user.name ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  const ADMIN_USERS = ['helena', 'maira', 'admin', 'administrador'];
  return ADMIN_USERS.some((admin) => name.includes(admin) || email.includes(admin));
}

// Função para verificar se usuário é gerente (PM)
function isUserManager(user: { name?: string | null; email?: string | null } | null): boolean {
  if (!user) return false;
  const name = (user.name ?? '').toLowerCase();
  const email = (user.email ?? '').toLowerCase();
  const MANAGER_USERS = ['gerente', 'manager', 'pm', 'project manager'];
  return MANAGER_USERS.some((manager) => name.includes(manager) || email.includes(manager));
}

interface PapeisTabProps {
  onShowHistory?: () => void;
}

export function PapeisTab({ onShowHistory }: PapeisTabProps = {}) {
  const { user } = useAuthGuard();
  const isAdmin = isUserAdmin(user);
  const isManager = isUserManager(user);
  const canEdit = isAdmin || isManager;

  const [papéis, setPapéis] = useState<PapelItem[]>(PAPEIS);
  const [viewingPapel, setViewingPapel] = useState<PapelItem | null>(null);
  const [editingPapel, setEditingPapel] = useState<PapelItem | null>(null);
  const [editForm, setEditForm] = useState<Partial<PapelItem>>({});
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPapelForm, setNewPapelForm] = useState<Partial<PapelItem>>({
    titulo: '',
    objetivo: '',
    responsabilidades: [],
    entregaveis: [],
    papelNoProjeto: '',
    icon: <Target className="w-5 h-5" />,
    color: 'text-violet-700',
    bgColor: 'bg-violet-50',
    borderColor: 'border-violet-200',
    category: 'estrategia',
  });
  const [papelSearch, setPapelSearch] = useState('');
  const [papelCategoryFilter, setPapelCategoryFilter] = useState<'todos' | PapelCategory>('todos');

  const filteredPapeis = papéis.filter((p) => {
    const q = papelSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.titulo.toLowerCase().includes(q) ||
      p.objetivo.toLowerCase().includes(q) ||
      (p.papelNoProjeto?.toLowerCase().includes(q) ?? false) ||
      p.responsabilidades.some((r) => r.toLowerCase().includes(q)) ||
      p.entregaveis.some((e) => e.toLowerCase().includes(q));
    const matchCat = papelCategoryFilter === 'todos' || p.category === papelCategoryFilter;
    return matchSearch && matchCat;
  });

  const handleView = (papel: PapelItem) => {
    setViewingPapel(papel);
  };

  const handleEdit = (papel: PapelItem) => {
    if (!canEdit) return;
    setViewingPapel(null);
    setEditingPapel(papel);
    setEditForm({
      titulo: papel.titulo,
      objetivo: papel.objetivo,
      responsabilidades: [...papel.responsabilidades],
      entregaveis: [...papel.entregaveis],
      papelNoProjeto: papel.papelNoProjeto || '',
    });
  };

  const handleDelete = (papelId: number) => {
    if (!canEdit) return;
    if (confirm('Tem certeza que deseja excluir este papel?')) {
      setPapéis(papéis.filter((p) => p.id !== papelId));
      if (viewingPapel?.id === papelId) {
        setViewingPapel(null);
      }
      if (editingPapel?.id === papelId) {
        setEditingPapel(null);
        setEditForm({});
      }
    }
  };

  const handleCreate = () => {
    if (!canEdit) return;
    const newId = Math.max(...papéis.map((p) => p.id), 0) + 1;
    const newPapel: PapelItem = {
      id: newId,
      titulo: newPapelForm.titulo || 'Novo Papel',
      objetivo: newPapelForm.objetivo || '',
      responsabilidades: newPapelForm.responsabilidades || [],
      entregaveis: newPapelForm.entregaveis || [],
      papelNoProjeto: newPapelForm.papelNoProjeto,
      icon: newPapelForm.icon || <Target className="w-5 h-5" />,
      color: newPapelForm.color || 'text-violet-700',
      bgColor: newPapelForm.bgColor || 'bg-violet-50',
      borderColor: newPapelForm.borderColor || 'border-violet-200',
      category: newPapelForm.category || 'estrategia',
    };
    setPapéis([...papéis, newPapel]);
    setShowCreateModal(false);
    setNewPapelForm({
      titulo: '',
      objetivo: '',
      responsabilidades: [],
      entregaveis: [],
      papelNoProjeto: '',
      icon: <Target className="w-5 h-5" />,
      color: 'text-violet-700',
      bgColor: 'bg-violet-50',
      borderColor: 'border-violet-200',
      category: 'estrategia',
    });
  };

  const handleSave = () => {
    if (!editingPapel) return;

    const updatedPapéis = papéis.map((p) =>
      p.id === editingPapel.id
        ? {
            ...p,
            titulo: editForm.titulo || p.titulo,
            objetivo: editForm.objetivo || p.objetivo,
            responsabilidades: editForm.responsabilidades || p.responsabilidades,
            entregaveis: editForm.entregaveis || p.entregaveis,
            papelNoProjeto: editForm.papelNoProjeto || p.papelNoProjeto,
          }
        : p
    );

    setPapéis(updatedPapéis);
    setEditingPapel(null);
    setEditForm({});
    setViewingPapel(null);
  };

  const handleCancel = () => {
    setEditingPapel(null);
    setEditForm({});
  };

  const handleAddResponsabilidade = () => {
    setEditForm({
      ...editForm,
      responsabilidades: [...(editForm.responsabilidades || []), ''],
    });
  };

  const handleRemoveResponsabilidade = (index: number) => {
    const newResponsabilidades = [...(editForm.responsabilidades || [])];
    newResponsabilidades.splice(index, 1);
    setEditForm({ ...editForm, responsabilidades: newResponsabilidades });
  };

  const handleUpdateResponsabilidade = (index: number, value: string) => {
    const newResponsabilidades = [...(editForm.responsabilidades || [])];
    newResponsabilidades[index] = value;
    setEditForm({ ...editForm, responsabilidades: newResponsabilidades });
  };

  const handleAddEntregavel = () => {
    setEditForm({
      ...editForm,
      entregaveis: [...(editForm.entregaveis || []), ''],
    });
  };

  const handleRemoveEntregavel = (index: number) => {
    const newEntregaveis = [...(editForm.entregaveis || [])];
    newEntregaveis.splice(index, 1);
    setEditForm({ ...editForm, entregaveis: newEntregaveis });
  };

  const handleUpdateEntregavel = (index: number, value: string) => {
    const newEntregaveis = [...(editForm.entregaveis || [])];
    newEntregaveis[index] = value;
    setEditForm({ ...editForm, entregaveis: newEntregaveis });
  };

  const pt = DesignTokens.projectTab;

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className={clsx(
                    pt.pill,
                    DesignTokens.bg.dark,
                    DesignTokens.text.white,
                    'shadow-md hover:opacity-95'
                  )}
                >
                  <Plus className="h-4 w-4 flex-shrink-0" />
                  <span>Novo papel</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPapelCategoryFilter('todos')}
                className={projectTabPillClass(papelCategoryFilter === 'todos')}
              >
                <Layers
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    papelCategoryFilter === 'todos' ? 'text-white' : DesignTokens.text.secondary
                  )}
                />
                <span className="truncate">Todos</span>
              </button>
              {PAPEL_CATEGORY_ORDER.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPapelCategoryFilter(cat)}
                  className={projectTabPillClass(papelCategoryFilter === cat)}
                >
                  <span className="truncate">{PAPEL_CATEGORY_LABELS[cat]}</span>
                </button>
              ))}
            </>
          }
          searchPlaceholder="Buscar papel..."
          searchValue={papelSearch}
          onSearchChange={setPapelSearch}
          searchAriaLabel="Buscar papel"
          trailing={
            onShowHistory ? (
              <button
                type="button"
                onClick={onShowHistory}
                className={pt.iconBtn}
                title="Ver histórico de alterações"
                aria-label="Ver histórico de alterações"
              >
                <History className="h-4 w-4" />
              </button>
            ) : undefined
          }
        />

        {/* Cabeçalho com título e descrição */}
        <div className="mb-6">
          <h2 className={clsx(DesignTokens.typography.sectionTitle, 'mb-2')}>Papéis do Projeto</h2>
          <p className={clsx(DesignTokens.typography.bodySecondary, 'leading-relaxed')}>
            Definição clara dos papéis, responsabilidades e entregas esperadas de cada área envolvida no projeto.
          </p>
        </div>

        {/* Grid de Cards */}
        {filteredPapeis.length === 0 ? (
          <div className="py-12 text-center">
            <Briefcase className={clsx('mx-auto mb-3 h-12 w-12', DesignTokens.text.muted)} />
            <p className={DesignTokens.typography.bodySecondary}>Nenhum papel encontrado com os filtros atuais.</p>
          </div>
        ) : (
        <div className={clsx('grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
        {filteredPapeis.map((p) => (
          <div
            key={p.id}
            onClick={() => handleView(p)}
            className={clsx(
              'group relative rounded-2xl border-2', p.borderColor, DesignTokens.bg.primary,
              'shadow-card hover:shadow-card-hover', DesignTokens.animation.transitionSlow,
              'overflow-hidden flex flex-col cursor-pointer'
            )}
          >
            {/* Header do Card */}
            <div className={clsx(p.bgColor, 'px-5 py-4 border-b-2', p.borderColor)}>
              <div className={clsx('flex items-start justify-between', DesignTokens.spacing.gapSmall)}>
                <div className={clsx('flex items-center flex-1 min-w-0', DesignTokens.spacing.gapSmall)}>
                  {/* Ícone */}
                  <div className={clsx(
                    'flex-shrink-0 w-12 h-12 rounded-xl', p.color, p.bgColor,
                    'flex items-center justify-center border-2', p.borderColor,
                    DesignTokens.bg.primary
                  )}>
                    {p.icon}
                  </div>

                  {/* Título e número */}
                  <div className="flex-1 min-w-0">
                    <div className={clsx('flex items-center mb-1', DesignTokens.spacing.gapSmall)}>
                      <span className={clsx(
                        'inline-flex items-center justify-center w-6 h-6 rounded-md',
                        DesignTokens.typography.bodySmall, 'font-bold', p.color, p.bgColor
                      )}>
                        {p.id}
                      </span>
                      <h3 className={clsx(
                        DesignTokens.typography.body, 'font-bold leading-tight', p.color,
                        'line-clamp-2'
                      )}>
                        {p.titulo}
                      </h3>
                    </div>
                  </div>
                </div>

                {/* Botões de Ação */}
                {canEdit && (
                  <div className={clsx('flex items-center opacity-0 group-hover:opacity-100', DesignTokens.spacing.gapSmall, DesignTokens.animation.transition)}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(p);
                      }}
                      className={clsx(
                        'flex-shrink-0 p-2 rounded-lg', p.color, p.bgColor,
                        'hover:scale-110 active:scale-95', DesignTokens.animation.transition
                      )}
                      title="Editar papel"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(p.id);
                      }}
                      className={clsx(
                        'flex-shrink-0 p-2 rounded-lg', DesignTokens.text.error, 'bg-red-50 hover:bg-red-100',
                        'hover:scale-110 active:scale-95', DesignTokens.animation.transition
                      )}
                      title="Excluir papel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Conteúdo do Card */}
            <div className={clsx('flex-1 p-5', DesignTokens.spacing.section)}>
              {/* Objetivo */}
              <div>
                <div className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall)}>
                  <Target className={clsx('w-3.5 h-3.5', p.color)} />
                  <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                    Objetivo
                  </h4>
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'leading-relaxed line-clamp-3')}>
                  {p.objetivo}
                </p>
              </div>

              {/* Responsabilidades - Preview */}
              <div>
                <div className={clsx('flex items-center justify-between mb-2')}>
                  <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                    <CheckCircle2 className={clsx('w-3.5 h-3.5', p.color)} />
                    <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                      Responsabilidades
                    </h4>
                  </div>
                  <span className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.muted)}>
                    {p.responsabilidades.length}
                  </span>
                </div>
                <ul className={DesignTokens.spacing.section}>
                  {p.responsabilidades.slice(0, 3).map((r, i) => (
                    <li key={i} className={clsx('flex items-start', DesignTokens.spacing.gapSmall)}>
                      <div className={clsx(
                        'flex-shrink-0 w-1 h-1 rounded-full mt-2',
                        p.color.replace('text-', 'bg-')
                      )} />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'leading-relaxed line-clamp-2')}>
                        {r}
                      </span>
                    </li>
                  ))}
                  {p.responsabilidades.length > 3 && (
                    <li className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'font-medium pl-3')}>
                      +{p.responsabilidades.length - 3} mais
                    </li>
                  )}
                </ul>
              </div>

              {/* Entregáveis - Preview */}
              {p.entregaveis.length > 0 && (
                <div>
                  <div className={clsx('flex items-center justify-between mb-2')}>
                    <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                      <FileText className={clsx('w-3.5 h-3.5', p.color)} />
                      <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                        Entregáveis
                      </h4>
                    </div>
                    <span className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.muted)}>
                      {p.entregaveis.length}
                    </span>
                  </div>
                  <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
                    {p.entregaveis.slice(0, 3).map((e, i) => (
                      <span
                        key={i}
                        className={clsx(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-md',
                          DesignTokens.typography.bodySmall, 'font-medium', p.color, p.bgColor,
                          DesignTokens.border.default, p.borderColor
                        )}
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        {e}
                      </span>
                    ))}
                    {p.entregaveis.length > 3 && (
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'font-medium px-2')}>
                        +{p.entregaveis.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Papel no projeto (se houver) */}
              {p.papelNoProjeto && (
                <div className={clsx(
                  DesignTokens.border.radiusSmall, 'p-3', DesignTokens.border.default, p.borderColor,
                  p.bgColor
                )}>
                  <div className={clsx('flex items-center mb-1', DesignTokens.spacing.gapSmall)}>
                    <Users className={clsx('w-3.5 h-3.5', p.color)} />
                    <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider opacity-90')}>
                      Papel no Projeto
                    </h4>
                  </div>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium leading-relaxed opacity-90 line-clamp-2')}>
                    {p.papelNoProjeto}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}
        </div>
        )}

      </ProjectTabCard>

      {/* Modal de Visualização */}
      {viewingPapel && !editingPapel && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'shadow-2xl w-full max-w-4xl my-8 max-h-[90vh] flex flex-col overflow-y-auto overflow-x-hidden')}>
            {/* Header do Modal */}
            <div className={clsx(
              'flex items-center justify-between px-6 py-5 border-b-2', viewingPapel.borderColor,
              viewingPapel.bgColor
            )}>
              <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                <div className={clsx(
                  'w-12 h-12 rounded-xl', viewingPapel.color, viewingPapel.bgColor,
                  'flex items-center justify-center border-2', viewingPapel.borderColor,
                  DesignTokens.bg.primary
                )}>
                  {viewingPapel.icon}
                </div>
                <div>
                  <h2 className={clsx(DesignTokens.typography.modalTitle, viewingPapel.color)}>
                    {viewingPapel.titulo}
                  </h2>
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>
                    Papel #{viewingPapel.id}
                  </p>
                </div>
              </div>
              <div className={clsx('flex items-center', DesignTokens.spacing.gapSmall)}>
                {canEdit && (
                  <button
                    onClick={() => handleEdit(viewingPapel)}
                    className={clsx(
                      'flex items-center gap-2 px-4 py-2 rounded-lg', viewingPapel.color, viewingPapel.bgColor,
                      'hover:opacity-90', DesignTokens.animation.transition
                    )}
                  >
                    <Edit className="w-4 h-4" />
                    Editar
                  </button>
                )}
                <button
                  onClick={() => setViewingPapel(null)}
                  className={clsx('p-2 rounded-lg hover:bg-white/50', DesignTokens.animation.transition)}
                >
                  <X className={clsx('w-5 h-5', DesignTokens.text.primary)} />
                </button>
              </div>
            </div>

            {/* Conteúdo do Modal */}
            <div className={clsx('flex-1 overflow-y-auto p-6', DesignTokens.spacing.section)}>
              {/* Objetivo */}
              <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'p-5', DesignTokens.border.default, 'shadow-sm')}>
                <div className={clsx('flex items-center mb-3', DesignTokens.spacing.gapSmall)}>
                  <Target className={clsx('w-4 h-4', viewingPapel.color)} />
                  <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                    Objetivo
                  </h4>
                </div>
                <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'leading-relaxed font-medium')}>
                  {viewingPapel.objetivo}
                </p>
              </div>

              {/* Responsabilidades */}
              <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'p-5', DesignTokens.border.default, 'shadow-sm')}>
                <div className={clsx('flex items-center mb-4', DesignTokens.spacing.gapSmall)}>
                  <CheckCircle2 className={clsx('w-4 h-4', viewingPapel.color)} />
                  <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                    Responsabilidades
                  </h4>
                  <span className={clsx('ml-auto', DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.muted)}>
                    {viewingPapel.responsabilidades.length} itens
                  </span>
                </div>
                <ul className={DesignTokens.spacing.section}>
                  {viewingPapel.responsabilidades.map((r, i) => (
                    <li key={i} className={clsx('flex items-start', DesignTokens.spacing.gapSmall)}>
                      <div className={clsx(
                        'flex-shrink-0 w-1.5 h-1.5 rounded-full mt-2',
                        viewingPapel.color.replace('text-', 'bg-')
                      )} />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'leading-relaxed flex-1')}>
                        {r}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Entregáveis */}
              {viewingPapel.entregaveis.length > 0 && (
                <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'p-5', DesignTokens.border.default, 'shadow-sm')}>
                  <div className={clsx('flex items-center mb-4', DesignTokens.spacing.gapSmall)}>
                    <FileText className={clsx('w-4 h-4', viewingPapel.color)} />
                    <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider', DesignTokens.text.secondary)}>
                      Entregáveis
                    </h4>
                    <span className={clsx('ml-auto', DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.muted)}>
                      {viewingPapel.entregaveis.length} itens
                    </span>
                  </div>
                  <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
                    {viewingPapel.entregaveis.map((e, i) => (
                      <span
                        key={i}
                        className={clsx(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg',
                          DesignTokens.typography.bodySmall, 'font-medium', viewingPapel.color, viewingPapel.bgColor,
                          DesignTokens.border.default, viewingPapel.borderColor
                        )}
                      >
                        <Sparkles className="w-3 h-3" />
                        {e}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Papel no projeto (se houver) */}
              {viewingPapel.papelNoProjeto && (
                <div className={clsx(
                  DesignTokens.border.radiusLarge, 'p-5 border-2', viewingPapel.borderColor,
                  viewingPapel.bgColor, viewingPapel.color
                )}>
                  <div className={clsx('flex items-center mb-2', DesignTokens.spacing.gapSmall)}>
                    <Users className="w-4 h-4" />
                    <h4 className={clsx(DesignTokens.typography.bodySmall, 'font-bold uppercase tracking-wider opacity-90')}>
                      Papel no Projeto
                    </h4>
                  </div>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'font-medium leading-relaxed opacity-90')}>
                    {viewingPapel.papelNoProjeto}
                  </p>
                </div>
              )}
            </div>
          </div>
          </div>
        </div>
        , document.body
      )}

      {/* Modal de Edição */}
      {editingPapel && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl my-8 max-h-[90vh] flex flex-col overflow-y-auto overflow-x-hidden">
            {/* Header do Modal */}
            <div className={`
              flex items-center justify-between px-6 py-5 border-b-2 ${editingPapel.borderColor}
              ${editingPapel.bgColor}
            `}>
              <div className="flex items-center gap-3">
                <div className={`
                  w-10 h-10 rounded-xl ${editingPapel.color} ${editingPapel.bgColor}
                  flex items-center justify-center border-2 ${editingPapel.borderColor}
                  bg-white
                `}>
                  {editingPapel.icon}
                </div>
                <div>
                  <h2 className={`text-lg font-bold ${editingPapel.color}`}>
                    Editar: {editingPapel.titulo}
                  </h2>
                  <p className="text-xs text-japhub-section-label">
                    Papel #{editingPapel.id}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCancel}
                className="p-2 rounded-lg hover:bg-white/50 transition-colors"
              >
                <X className="w-5 h-5 text-japhub-text" />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Título */}
              <div>
                <label className={clsx('block mb-2', DesignTokens.typography.label, DesignTokens.text.primary)}>
                  Título
                </label>
                <input
                  type="text"
                  value={editForm.titulo || ''}
                  onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                  className={clsx('w-full px-4 py-2.5', DesignTokens.border.radius, DesignTokens.border.strong, 'border-zinc-200 focus:border-zinc-400 focus:outline-none', DesignTokens.typography.bodySmall)}
                />
              </div>

              {/* Objetivo */}
              <div>
                <label className={clsx('block mb-2', DesignTokens.typography.label, DesignTokens.text.primary)}>
                  Objetivo
                </label>
                <textarea
                  value={editForm.objetivo || ''}
                  onChange={(e) => setEditForm({ ...editForm, objetivo: e.target.value })}
                  rows={3}
                  className={clsx('w-full px-4 py-2.5', DesignTokens.border.radius, DesignTokens.border.strong, 'border-zinc-200 focus:border-zinc-400 focus:outline-none', DesignTokens.typography.bodySmall, 'resize-none')}
                />
              </div>

              {/* Responsabilidades */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-japhub-text">
                    Responsabilidades
                  </label>
                  <button
                    onClick={handleAddResponsabilidade}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-japhub-text transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
                <div className="space-y-2">
                  {(editForm.responsabilidades || []).map((resp, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={resp}
                        onChange={(e) => handleUpdateResponsabilidade(index, e.target.value)}
                        className="flex-1 px-4 py-2 rounded-lg border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm"
                        placeholder="Descreva a responsabilidade..."
                      />
                      <button
                        onClick={() => handleRemoveResponsabilidade(index)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Entregáveis */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-japhub-text">
                    Entregáveis
                  </label>
                  <button
                    onClick={handleAddEntregavel}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-japhub-text transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
                <div className="space-y-2">
                  {(editForm.entregaveis || []).map((ent, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ent}
                        onChange={(e) => handleUpdateEntregavel(index, e.target.value)}
                        className="flex-1 px-4 py-2 rounded-lg border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm"
                        placeholder="Descreva o entregável..."
                      />
                      <button
                        onClick={() => handleRemoveEntregavel(index)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Papel no Projeto */}
              {editingPapel.papelNoProjeto !== undefined && (
                <div>
                  <label className="block text-sm font-semibold text-japhub-text mb-2">
                    Papel no Projeto
                  </label>
                  <textarea
                    value={editForm.papelNoProjeto || ''}
                    onChange={(e) => setEditForm({ ...editForm, papelNoProjeto: e.target.value })}
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm resize-none"
                  />
                </div>
              )}
            </div>

            {/* Footer do Modal */}
            <div className={clsx('flex items-center justify-end px-6 py-5 border-t', DesignTokens.border.default, DesignTokens.spacing.gapSmall)}>
              <button
                onClick={handleCancel}
                className={clsx('px-4 py-2.5', DesignTokens.border.radius, DesignTokens.border.strong, 'border-zinc-300', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.primary, 'hover:bg-zinc-50', DesignTokens.animation.transition)}
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                className={clsx(
                  'px-4 py-2.5', DesignTokens.border.radius, editingPapel.color, editingPapel.bgColor,
                  DesignTokens.typography.bodySmall, 'font-medium hover:opacity-90', DesignTokens.animation.transition,
                  'flex items-center gap-2'
                )}
              >
                <Save className="w-4 h-4" />
                Salvar Alterações
              </button>
            </div>
          </div>
          </div>
        </div>
        , document.body
      )}

      {/* Modal de Criar Novo Papel */}
      {showCreateModal && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl my-8 max-h-[90vh] flex flex-col overflow-y-auto overflow-x-hidden">
            {/* Header do Modal */}
            <div className="flex items-center justify-between px-6 py-5 border-b-2 border-zinc-200 bg-zinc-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center border-2 border-violet-200">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-japhub-text">
                    Criar Novo Papel
                  </h2>
                  <p className="text-xs text-japhub-section-label">
                    Adicione um novo papel ao projeto
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-lg hover:bg-white/50 transition-colors"
              >
                <X className="w-5 h-5 text-japhub-text" />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Título */}
              <div>
                <label className="block text-sm font-semibold text-japhub-text mb-2">
                  Título *
                </label>
                <input
                  type="text"
                  value={newPapelForm.titulo || ''}
                  onChange={(e) => setNewPapelForm({ ...newPapelForm, titulo: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm"
                  placeholder="Ex: Análise de Dados"
                />
              </div>

              {/* Objetivo */}
              <div>
                <label className="block text-sm font-semibold text-japhub-text mb-2">
                  Objetivo *
                </label>
                <textarea
                  value={newPapelForm.objetivo || ''}
                  onChange={(e) => setNewPapelForm({ ...newPapelForm, objetivo: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm resize-none"
                  placeholder="Descreva o objetivo deste papel..."
                />
              </div>

              {/* Responsabilidades */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-japhub-text">
                    Responsabilidades
                  </label>
                  <button
                    onClick={() => {
                      setNewPapelForm({
                        ...newPapelForm,
                        responsabilidades: [...(newPapelForm.responsabilidades || []), ''],
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-japhub-text transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
                <div className="space-y-2">
                  {(newPapelForm.responsabilidades || []).map((resp, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={resp}
                        onChange={(e) => {
                          const newResponsabilidades = [...(newPapelForm.responsabilidades || [])];
                          newResponsabilidades[index] = e.target.value;
                          setNewPapelForm({ ...newPapelForm, responsabilidades: newResponsabilidades });
                        }}
                        className="flex-1 px-4 py-2 rounded-lg border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm"
                        placeholder="Descreva a responsabilidade..."
                      />
                      <button
                        onClick={() => {
                          const newResponsabilidades = [...(newPapelForm.responsabilidades || [])];
                          newResponsabilidades.splice(index, 1);
                          setNewPapelForm({ ...newPapelForm, responsabilidades: newResponsabilidades });
                        }}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Entregáveis */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-semibold text-japhub-text">
                    Entregáveis
                  </label>
                  <button
                    onClick={() => {
                      setNewPapelForm({
                        ...newPapelForm,
                        entregaveis: [...(newPapelForm.entregaveis || []), ''],
                      });
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-sm font-medium text-japhub-text transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Adicionar
                  </button>
                </div>
                <div className="space-y-2">
                  {(newPapelForm.entregaveis || []).map((ent, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={ent}
                        onChange={(e) => {
                          const newEntregaveis = [...(newPapelForm.entregaveis || [])];
                          newEntregaveis[index] = e.target.value;
                          setNewPapelForm({ ...newPapelForm, entregaveis: newEntregaveis });
                        }}
                        className="flex-1 px-4 py-2 rounded-lg border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm"
                        placeholder="Descreva o entregável..."
                      />
                      <button
                        onClick={() => {
                          const newEntregaveis = [...(newPapelForm.entregaveis || [])];
                          newEntregaveis.splice(index, 1);
                          setNewPapelForm({ ...newPapelForm, entregaveis: newEntregaveis });
                        }}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Papel no Projeto */}
              <div>
                <label className="block text-sm font-semibold text-japhub-text mb-2">
                  Papel no Projeto
                </label>
                <textarea
                  value={newPapelForm.papelNoProjeto || ''}
                  onChange={(e) => setNewPapelForm({ ...newPapelForm, papelNoProjeto: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl border-2 border-zinc-200 focus:border-zinc-400 focus:outline-none text-sm resize-none"
                  placeholder="Descreva o papel no projeto..."
                />
              </div>
            </div>

            {/* Footer do Modal */}
            <div className={clsx('flex items-center justify-end px-6 py-5 border-t', DesignTokens.border.default, DesignTokens.spacing.gapSmall)}>
              <button
                onClick={() => setShowCreateModal(false)}
                className={clsx('px-4 py-2.5', DesignTokens.border.radius, DesignTokens.border.strong, 'border-zinc-300', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.primary, 'hover:bg-zinc-50', DesignTokens.animation.transition)}
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                disabled={!newPapelForm.titulo || !newPapelForm.objetivo}
                className={clsx('px-4 py-2.5', DesignTokens.border.radius, DesignTokens.bg.dark, DesignTokens.text.white, DesignTokens.typography.bodySmall, 'font-medium hover:bg-zinc-800', DesignTokens.animation.transition, 'disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2')}
              >
                <Save className="w-4 h-4" />
                Criar Papel
              </button>
            </div>
          </div>
          </div>
        </div>
        , document.body
      )}
    </div>
  );
}
