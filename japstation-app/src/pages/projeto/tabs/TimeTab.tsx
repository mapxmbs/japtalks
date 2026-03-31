import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  MoreHorizontal,
  UserPlus,
  X,
  Trash2,
  Edit,
  CheckCircle,
  Clock,
  Lock,
  Pause,
  FileText,
  Activity,
  Calendar,
  Paperclip,
  Briefcase,
  History,
  Layers,
  CircleCheck,
  Flame,
  ChevronDown,
} from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { projetosService } from '@/services/projetos.service';
import { teamService } from '@/services/team.service';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';
import type { JapProjectMember, JapMemberRole } from '@/types/japstation';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
  input: clsx(DesignTokens.form.control, DesignTokens.typography.bodySmall, DesignTokens.animation.transition),
};

interface MemberWithTasks extends JapProjectMember {
  activeTasks?: number;
}

interface TimeTabProps {
  projectId: string;
  members: JapProjectMember[];
  /** Atualiza o projeto no pai (ex.: avatares no header) após mudar membros */
  onMembersChange?: () => void;
  onShowHistory?: () => void;
}

function parseAtribuicoes(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

interface MemberTaskStats {
  fazendo: number;
  feitas: number;
  bloqueadas: number;
  pausadas: number;
  total: number;
}

interface MemberActivityLog {
  id: string;
  action: string;
  resourceType: string;
  details?: string;
  createdAt: string;
}

interface MemberProfileData {
  member: MemberWithTasks;
  taskStats: MemberTaskStats;
  notesCount: number;
  filesCount: number;
  logs: MemberActivityLog[];
  lastAccess?: string;
}

function availabilityLabel(activeTasks: number): string {
  if (activeTasks === 0) return 'Disponível';
  if (activeTasks <= 3) return 'Ocupado';
  return 'Sobrecarregado';
}

function availabilityVariant(activeTasks: number): 'success' | 'warning' | 'danger' {
  if (activeTasks === 0) return 'success';
  if (activeTasks <= 3) return 'warning';
  return 'danger';
}

const ROLE_LABELS: Record<JapMemberRole, string> = {
  ADMIN: 'Administrador',
  GERENTE: 'Gerente',
  MEMBRO: 'Membro',
  VISUALIZADOR: 'Visualizador',
};

const ROLES: JapMemberRole[] = ['ADMIN', 'GERENTE', 'MEMBRO', 'VISUALIZADOR'];

const ATRIBUICAO_OPCOES = [
  'UI/UX',
  'Frontend',
  'Backend',
  'Mobile',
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






// Função para buscar dados do perfil do membro
const getMemberProfileData = (member: MemberWithTasks, _projectId: string): MemberProfileData => {
  const taskStats: MemberTaskStats = {
    fazendo: 0,
    feitas: 0,
    bloqueadas: 0,
    pausadas: 0,
    total: 0,
  };

  return {
    member,
    taskStats,
    notesCount: 0,
    filesCount: 0,
    logs: [],
    lastAccess: undefined,
  };
};

export function TimeTab({ projectId, members, onMembersChange, onShowHistory }: TimeTabProps) {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [membersWithTasks, setMembersWithTasks] = useState<MemberWithTasks[]>([]);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedMemberProfile, setSelectedMemberProfile] = useState<MemberProfileData | null>(null);
  const [filteredView, setFilteredView] = useState<{ type: 'notas' | 'arquivos' | 'tarefas' | null; status?: string }>({ type: null });
  const [memberAvailabilityFilter, setMemberAvailabilityFilter] = useState<
    'todos' | 'disponiveis' | 'ocupados' | 'sobrecarregados'
  >('todos');

  // Form para adicionar membro
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<JapMemberRole>('MEMBRO');
  const [atribuicoes, setAtribuicoes] = useState<string[]>([]);
  const [directoryUsers, setDirectoryUsers] = useState<{ id: string; name: string | null; email: string | null }[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberWithTasks | null>(null);
  const [editRole, setEditRole] = useState<JapMemberRole>('MEMBRO');
  const [editAtribuicoes, setEditAtribuicoes] = useState<string[]>([]);

  const refreshMembersFromApi = useCallback(() => {
    return projetosService.getMembers(projectId).then((res) => {
      const raw = res.data?.data;
      const data = Array.isArray(raw)
        ? raw.map(
            (r: {
              userId: string;
              role: string;
              atribuicao?: string | null;
              user: { id: string; name: string | null; email: string | null };
              activeTasks: number;
            }) => ({
              projetoId: projectId,
              userId: r.userId,
              role: r.role as JapMemberRole,
              atribuicao: r.atribuicao == null ? undefined : r.atribuicao,
              user: r.user,
              activeTasks: r.activeTasks ?? 0,
            })
          )
        : members.map((m) => ({ ...m, activeTasks: 0 }));
      setMembersWithTasks(data as MemberWithTasks[]);
      return data as MemberWithTasks[];
    });
  }, [projectId, members]);

  useEffect(() => {
    refreshMembersFromApi().catch(() => setMembersWithTasks(members.map((m) => ({ ...m, activeTasks: 0 }))));
  }, [projectId, members, refreshMembersFromApi]);

  useEffect(() => {
    if (!showAddModal) return;
    setLoadingDirectory(true);
    teamService
      .listDirectory()
      .then((res) => {
        const rows = res.data?.data;
        if (Array.isArray(rows)) {
          setDirectoryUsers(
            rows.map((u: { id: string; name: string | null; email: string | null }) => ({
              id: u.id,
              name: u.name,
              email: u.email,
            }))
          );
        } else {
          setDirectoryUsers([]);
        }
      })
      .catch(() => {
        toast.error('Não foi possível carregar o diretório de usuários.');
        setDirectoryUsers([]);
      })
      .finally(() => setLoadingDirectory(false));
  }, [showAddModal]);

  const list = membersWithTasks.length ? membersWithTasks : members.map((m) => ({ ...m, activeTasks: 0 }));

  const searchFiltered = useMemo(
    () =>
      list.filter(
        (m) =>
          (m.user?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
          (m.user?.email ?? '').toLowerCase().includes(search.toLowerCase())
      ),
    [list, search]
  );

  const filteredList = useMemo(() => {
    return searchFiltered.filter((m) => {
      const t = (m as MemberWithTasks).activeTasks ?? 0;
      switch (memberAvailabilityFilter) {
        case 'disponiveis':
          return t === 0;
        case 'ocupados':
          return t > 0 && t <= 3;
        case 'sobrecarregados':
          return t > 3;
        default:
          return true;
      }
    });
  }, [searchFiltered, memberAvailabilityFilter]);

  const totalMembers = list.length;
  const disponiveis = list.filter((m) => (m as MemberWithTasks).activeTasks === 0).length;
  const ocupados = list.filter((m) => {
    const tasks = (m as MemberWithTasks).activeTasks ?? 0;
    return tasks > 0 && tasks <= 3;
  }).length;
  const sobrecarregados = list.filter((m) => ((m as MemberWithTasks).activeTasks ?? 0) > 3).length;

  const memberUserIds = useMemo(() => new Set(list.map((m) => m.userId)), [list]);

  const addableDirectory = useMemo(
    () => directoryUsers.filter((u) => !memberUserIds.has(u.id)),
    [directoryUsers, memberUserIds]
  );

  const handleAddMember = async () => {
    if (!selectedUserId || savingMember) return;
    setSavingMember(true);
    try {
      const atribuicaoStr = atribuicoes.length > 0 ? atribuicoes.join(', ') : null;
      const res = await projetosService.addMember(projectId, {
        userId: selectedUserId,
        role: selectedRole,
        atribuicao: atribuicaoStr,
      });
      if (res.data?.success === false) {
        toast.error((res.data as { message?: string }).message ?? 'Erro ao adicionar membro');
        return;
      }
      toast.success('Membro adicionado ao projeto.');
      setShowAddModal(false);
      setSelectedUserId('');
      setSelectedRole('MEMBRO');
      setAtribuicoes([]);
      await refreshMembersFromApi();
      onMembersChange?.();
    } catch (e: unknown) {
      const msg = e && typeof e === 'object' && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined;
      toast.error(msg ?? 'Erro ao adicionar membro.');
    } finally {
      setSavingMember(false);
    }
  };

  const toggleAtribuicao = (opt: string) => {
    setAtribuicoes(prev => 
      prev.includes(opt) 
        ? prev.filter(a => a !== opt) 
        : [...prev, opt]
    );
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Tem certeza que deseja remover este membro do projeto?')) return;
    try {
      await projetosService.removeMember(projectId, userId);
      toast.success('Membro removido do projeto.');
      setOpenMenuId(null);
      setSelectedMemberProfile(null);
      await refreshMembersFromApi();
      onMembersChange?.();
    } catch (e: unknown) {
      const msg = e && typeof e === 'object' && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined;
      toast.error(msg ?? 'Erro ao remover membro.');
    }
  };

  const openEditMember = (m: MemberWithTasks) => {
    setOpenMenuId(null);
    setEditingMember(m);
    setEditRole((m.role as JapMemberRole) ?? 'MEMBRO');
    setEditAtribuicoes(parseAtribuicoes(m.atribuicao));
  };

  const toggleEditAtribuicao = (opt: string) => {
    setEditAtribuicoes((prev) =>
      prev.includes(opt) ? prev.filter((a) => a !== opt) : [...prev, opt]
    );
  };

  const handleSaveEditMember = async () => {
    if (!editingMember || savingMember) return;
    setSavingMember(true);
    try {
      const atribuicaoStr = editAtribuicoes.length > 0 ? editAtribuicoes.join(', ') : null;
      await projetosService.updateMember(projectId, editingMember.userId, {
        role: editRole,
        atribuicao: atribuicaoStr,
      });
      toast.success('Membro atualizado.');
      setEditingMember(null);
      await refreshMembersFromApi();
      onMembersChange?.();
    } catch (e: unknown) {
      const msg = e && typeof e === 'object' && 'response' in e
        ? (e as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined;
      toast.error(msg ?? 'Erro ao atualizar membro.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleNavigateToNotas = (userId: string) => {
    if (!id) return;
    setSelectedMemberProfile(null);
    navigate(`/projetos/${id}/notas?autor=${userId}`);
  };

  const handleNavigateToArquivos = (userId: string) => {
    if (!id) return;
    setSelectedMemberProfile(null);
    navigate(`/projetos/${id}/arquivos?autor=${userId}`);
  };

  const handleNavigateToTarefas = (userId: string, status?: string) => {
    if (!id) return;
    setSelectedMemberProfile(null);
    const statusMap: Record<string, string> = {
      'fazendo': 'EM_ANDAMENTO',
      'concluidas': 'CONCLUIDA',
      'bloqueadas': 'BLOQUEADA',
      'pausadas': 'EM_REVISAO',
    };
    const statusParam = status ? statusMap[status] || status : '';
    const url = statusParam 
      ? `/projetos/${id}/tarefas?responsavel=${userId}&status=${statusParam}`
      : `/projetos/${id}/tarefas?responsavel=${userId}`;
    navigate(url);
  };

  const pt = DesignTokens.projectTab;

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className={clsx(
                  pt.pill,
                  DesignTokens.bg.dark,
                  DesignTokens.text.white,
                  'shadow-md hover:opacity-95'
                )}
              >
                <UserPlus className="h-4 w-4 flex-shrink-0" />
                <span>Adicionar membro</span>
              </button>
              <button
                type="button"
                onClick={() => setMemberAvailabilityFilter('todos')}
                className={projectTabPillClass(memberAvailabilityFilter === 'todos')}
              >
                <Layers
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    memberAvailabilityFilter === 'todos' ? 'text-white' : DesignTokens.text.secondary
                  )}
                />
                <span className="truncate">Todos</span>
              </button>
              <button
                type="button"
                onClick={() => setMemberAvailabilityFilter('disponiveis')}
                className={projectTabPillClass(memberAvailabilityFilter === 'disponiveis')}
              >
                <CircleCheck
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    memberAvailabilityFilter === 'disponiveis' ? 'text-white' : 'text-emerald-600'
                  )}
                />
                <span className="truncate">Disponíveis</span>
                {disponiveis > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      memberAvailabilityFilter === 'disponiveis'
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-500 text-white'
                    )}
                  >
                    {disponiveis}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMemberAvailabilityFilter('ocupados')}
                className={projectTabPillClass(memberAvailabilityFilter === 'ocupados')}
              >
                <Clock
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    memberAvailabilityFilter === 'ocupados' ? 'text-white' : 'text-amber-600'
                  )}
                />
                <span className="truncate">Ocupados</span>
                {ocupados > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      memberAvailabilityFilter === 'ocupados'
                        ? 'bg-white/20 text-white'
                        : 'bg-amber-500 text-white'
                    )}
                  >
                    {ocupados}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setMemberAvailabilityFilter('sobrecarregados')}
                className={projectTabPillClass(memberAvailabilityFilter === 'sobrecarregados')}
              >
                <Flame
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    memberAvailabilityFilter === 'sobrecarregados' ? 'text-white' : 'text-red-600'
                  )}
                />
                <span className="truncate">Sobrecarregados</span>
                {sobrecarregados > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      memberAvailabilityFilter === 'sobrecarregados'
                        ? 'bg-white/20 text-white'
                        : 'bg-red-500 text-white'
                    )}
                  >
                    {sobrecarregados}
                  </span>
                )}
              </button>
            </>
          }
          searchPlaceholder="Buscar membro..."
          searchValue={search}
          onSearchChange={setSearch}
          searchAriaLabel="Buscar membro"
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

        {/* Stats inline - padronizado */}
        <div className={clsx(DesignTokens.tabStats.container, DesignTokens.typography.bodySmall, 'pb-4 mb-4')}>
        <div className={DesignTokens.tabStats.item}>
          <span className={DesignTokens.tabStats.value}>{totalMembers}</span>
          <span className={DesignTokens.tabStats.label}>membros</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-emerald-100 text-emerald-700')}>{disponiveis}</span>
          <span className="text-emerald-700 font-medium">disponíveis</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-amber-100 text-amber-700')}>{ocupados}</span>
          <span className="text-amber-700 font-medium">ocupados</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-red-100 text-red-700')}>{sobrecarregados}</span>
          <span className="text-red-700 font-medium">sobrecarregados</span>
        </div>
        </div>

        {/* Lista de membros */}
        {filteredList.length === 0 ? (
          <div className="text-center py-12">
            <Users className={clsx('h-12 w-12', DesignTokens.text.muted, 'mx-auto mb-3')} />
            <p className={STYLES.muted}>Nenhum membro encontrado.</p>
            <button
              onClick={() => setShowAddModal(true)}
              className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium', 'mt-4 inline-flex items-center gap-2')}
            >
              <UserPlus className="h-4 w-4" />
              Adicionar primeiro membro
            </button>
          </div>
        ) : (
          <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
          {filteredList.map((m) => {
            const activeTasks = (m as MemberWithTasks).activeTasks ?? 0;
            const ocupacaoPct = Math.min(100, activeTasks * 25);
            return (
              <div
                key={m.userId}
                onClick={() => {
                  const profileData = getMemberProfileData(m as MemberWithTasks, projectId);
                  setSelectedMemberProfile(profileData);
                }}
                className={clsx(
                  DesignTokens.border.radiusLarge, 
                  'border-0', 
                  DesignTokens.bg.primary, 
                  DesignTokens.card.paddingSmall, 
                  'shadow-md hover:shadow-xl', 
                  DesignTokens.animation.transition, 
                  'group cursor-pointer'
                )}
              >
                <div className={clsx('flex items-start gap-3')}>
                  <Avatar
                    initials={m.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                    size="lg"
                    className="flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className={clsx('font-semibold truncate', DesignTokens.text.primary)}>{m.user?.name ?? 'Membro'}</p>
                        <p className={clsx(STYLES.small, 'mt-0.5 truncate')}>{m.user?.email ?? 'Sem e-mail'}</p>
                      </div>
                      <div className="relative flex-shrink-0">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(openMenuId === m.userId ? null : m.userId);
                          }}
                          className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500 opacity-0 group-hover:opacity-100 transition-all duration-200"
                          title="Mais opções"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                        {openMenuId === m.userId && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(null);
                            }} />
                            <div className="absolute right-0 top-8 bg-white rounded-xl border border-zinc-200 shadow-xl py-1 z-20 min-w-[140px]">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditMember(m as MemberWithTasks);
                                }}
                                className="w-full px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50 flex items-center gap-2 transition-colors"
                              >
                                <Edit className="h-4 w-4" /> Editar papel e funções
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveMember(m.userId);
                                }}
                                className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" /> Remover
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Badge variant="neutral">{ROLE_LABELS[m.role] ?? m.role}</Badge>
                      <Badge variant={availabilityVariant(activeTasks)}>
                        {availabilityLabel(activeTasks)}
                      </Badge>
                    </div>
                    {(m as MemberWithTasks).atribuicao && (
                      <p className={clsx(STYLES.small, 'mt-2 text-zinc-700 line-clamp-2')}>{(m as MemberWithTasks).atribuicao}</p>
                    )}
                    <div className="mt-4 pt-4 border-t border-zinc-100">
                      <div className={clsx('flex items-center justify-between mb-2')}>
                        <span className={clsx(STYLES.small, 'font-medium')}>Carga de trabalho</span>
                        <span className={clsx(STYLES.small, 'font-semibold')}>{activeTasks} tarefas</span>
                      </div>
                      <ProgressBar
                        value={ocupacaoPct}
                        max={100}
                        showLabel={false}
                        variant={ocupacaoPct >= 75 ? 'danger' : ocupacaoPct >= 50 ? 'warning' : 'default'}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </ProjectTabCard>

      {/* Modal Adicionar Membro */}
      {showAddModal && createPortal(
        <div className="fixed bg-black/50 overflow-y-auto" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}>
          <div className="min-h-full flex items-center justify-center p-4">
          <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'shadow-2xl w-full max-w-lg')}>
            <div className={clsx('flex items-center justify-between p-6 bg-zinc-50/80')}>
              <h2 className={clsx(DesignTokens.typography.modalTitle, DesignTokens.text.primary)}>Adicionar Membro</h2>
              <button
                type="button"
                onClick={() => !savingMember && setShowAddModal(false)}
                className={clsx('p-2', DesignTokens.border.radius, 'hover:bg-zinc-100', DesignTokens.text.tertiary, DesignTokens.animation.transition)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx('p-6', DesignTokens.spacing.section)}>
              <div>
                <label className={STYLES.label} htmlFor="time-add-member-user">
                  Pessoa *
                </label>
                <div className="relative mt-1">
                  <select
                    id="time-add-member-user"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={loadingDirectory || savingMember}
                    className={clsx(STYLES.input, 'w-full bg-white appearance-none pr-9')}
                  >
                    <option value="">{loadingDirectory ? 'Carregando…' : 'Selecione quem entra no projeto'}</option>
                    {addableDirectory.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name ?? u.email ?? u.id}
                        {u.email && u.name ? ` · ${u.email}` : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                </div>
                {!loadingDirectory && addableDirectory.length === 0 && (
                  <p className="text-xs text-amber-700 mt-2">
                    Não há mais pessoas disponíveis no diretório do JapStation para este projeto, ou todas já fazem parte do time.
                  </p>
                )}
                <p className="text-xs text-zinc-500 mt-2">
                  Lista: quem tem acesso ao módulo JapStation (e administradores). Para incluir alguém novo, conceda acesso em Configurações → Membros.
                </p>
              </div>
              <div>
                <label className={STYLES.label} htmlFor="time-add-member-role">
                  Papel no projeto *
                </label>
                <select
                  id="time-add-member-role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as JapMemberRole)}
                  disabled={savingMember}
                  className={clsx(STYLES.input, 'mt-1 bg-white')}
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                  ))}
                </select>
                {selectedRole === 'GERENTE' && (
                  <p className="text-xs text-zinc-500 mt-1.5">
                    Gestor do projeto (PM). Marque também em &quot;Funções&quot; o que a pessoa exerce além da gestão — ex.: UI/UX, Frontend, Backend.
                  </p>
                )}
              </div>
              <div>
                <label className={STYLES.label}>Funções no projeto</label>
                <p className="text-xs text-zinc-500 mb-2">Opcional: o que a pessoa faz no dia a dia (além do papel acima)</p>
                <div className="max-h-48 overflow-y-auto border-0 bg-zinc-100/80 rounded-xl p-3 space-y-2">
                  {ATRIBUICAO_OPCOES.map((opt) => (
                    <label 
                      key={opt} 
                      className={clsx(
                        'flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors',
                        atribuicoes.includes(opt) ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={atribuicoes.includes(opt)}
                        onChange={() => toggleAtribuicao(opt)}
                        className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500"
                      />
                      <span className="text-sm text-zinc-700">{opt}</span>
                    </label>
                  ))}
                </div>
                {atribuicoes.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {atribuicoes.map((a) => (
                      <span 
                        key={a} 
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-100 text-zinc-700 rounded-lg text-xs font-medium"
                      >
                        {a}
                        <button 
                          onClick={() => toggleAtribuicao(a)}
                          className="hover:text-red-600 transition-colors"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className={clsx('flex items-center justify-end p-6 bg-zinc-50/60', DesignTokens.spacing.gapSmall)}>
              <button
                type="button"
                disabled={savingMember}
                onClick={() => setShowAddModal(false)}
                className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium')}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleAddMember()}
                disabled={!selectedUserId || savingMember}
                className={clsx('px-4 py-2', DesignTokens.border.radius, DesignTokens.bg.dark, DesignTokens.typography.onDarkSurface, 'hover:bg-zinc-800', DesignTokens.animation.transition, 'disabled:opacity-50 disabled:cursor-not-allowed')}
              >
                {savingMember ? 'Adicionando…' : 'Adicionar'}
              </button>
            </div>
          </div>
          </div>
        </div>
        , document.body
      )}

      {editingMember &&
        createPortal(
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center overflow-y-auto bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="time-edit-member-title"
          >
            <div className={clsx(DesignTokens.bg.primary, DesignTokens.border.radiusLarge, 'shadow-2xl w-full max-w-lg')}>
              <div className={clsx('flex items-center justify-between p-6 bg-zinc-50/80')}>
                <h2 id="time-edit-member-title" className={clsx(DesignTokens.typography.modalTitle, DesignTokens.text.primary)}>
                  Papel e funções
                </h2>
                <button
                  type="button"
                  disabled={savingMember}
                  onClick={() => setEditingMember(null)}
                  className={clsx('p-2', DesignTokens.border.radius, 'hover:bg-zinc-100', DesignTokens.text.tertiary)}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className={clsx('p-6', DesignTokens.spacing.section)}>
                <p className={clsx(STYLES.body, 'mb-4')}>
                  <span className="font-medium text-zinc-800">{editingMember.user?.name ?? editingMember.user?.email}</span>
                </p>
                <div>
                  <label className={STYLES.label} htmlFor="time-edit-member-role">
                    Papel no projeto *
                  </label>
                  <select
                    id="time-edit-member-role"
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as JapMemberRole)}
                    disabled={savingMember}
                    className={clsx(STYLES.input, 'mt-1 bg-white')}
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                  {editRole === 'GERENTE' && (
                    <p className="text-xs text-zinc-500 mt-1.5">
                      Como gestor, você pode marcar também as funções técnicas ou de produto que a pessoa desempenha.
                    </p>
                  )}
                </div>
                <div>
                  <label className={STYLES.label}>Funções no projeto</label>
                  <p className="text-xs text-zinc-500 mb-2">UI/UX, Frontend, Backend, etc.</p>
                  <div className="max-h-48 overflow-y-auto rounded-xl bg-zinc-100/80 p-3 space-y-2">
                    {ATRIBUICAO_OPCOES.map((opt) => (
                      <label
                        key={opt}
                        className={clsx(
                          'flex cursor-pointer items-center gap-3 rounded-lg p-2 transition-colors',
                          editAtribuicoes.includes(opt) ? 'bg-zinc-100' : 'hover:bg-zinc-50'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={editAtribuicoes.includes(opt)}
                          onChange={() => toggleEditAtribuicao(opt)}
                          disabled={savingMember}
                          className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-500"
                        />
                        <span className="text-sm text-zinc-700">{opt}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div className={clsx('flex items-center justify-end gap-2 p-6 bg-zinc-50/60')}>
                <button
                  type="button"
                  disabled={savingMember}
                  onClick={() => setEditingMember(null)}
                  className={clsx(DesignTokens.button.secondary, DesignTokens.typography.bodySmall, 'font-medium')}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveEditMember()}
                  disabled={savingMember}
                  className={clsx(
                    'px-4 py-2',
                    DesignTokens.border.radius,
                    DesignTokens.bg.dark,
                    DesignTokens.typography.onDarkSurface,
                    'hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed'
                  )}
                >
                  {savingMember ? 'Salvando…' : 'Salvar'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal Perfil do Membro */}
      {selectedMemberProfile && createPortal(
        <div 
          className="fixed bg-black/50 flex items-center justify-center overflow-y-auto transition-opacity duration-200"
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 9999, margin: 0 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedMemberProfile(null);
            }
          }}
        >
          <div className="p-4 w-full h-full flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8 transform transition-all duration-300 scale-100">
              {/* Header */}
              <div className="flex items-center justify-between p-4 bg-zinc-50/90 rounded-t-2xl">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={selectedMemberProfile.member.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="md"
                />
                <div>
                  <h2 className="text-base font-semibold text-zinc-900">{selectedMemberProfile.member.user?.name ?? 'Membro'}</h2>
                  <p className="text-xs text-zinc-700 mt-0.5">{selectedMemberProfile.member.user?.email ?? ''}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedMemberProfile(null)}
                className="p-1.5 rounded-xl hover:bg-zinc-200 text-zinc-600 transition-all duration-200 hover:scale-110"
              >
                <X className="h-4 w-4" />
              </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-5 max-h-[calc(90vh-120px)] overflow-y-auto bg-white">
              {/* Informações Básicas e Estatísticas em Grid Uniforme */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {/* Cargo */}
                <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Briefcase className="h-3.5 w-3.5 text-zinc-600" />
                    <span className="text-xs font-medium text-zinc-700">Cargo</span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-900">{ROLE_LABELS[selectedMemberProfile.member.role] ?? selectedMemberProfile.member.role}</p>
                </div>

                {/* Notas */}
                <button
                  onClick={() => handleNavigateToNotas(selectedMemberProfile.member.userId)}
                  className="rounded-xl border border-zinc-300 bg-zinc-50 p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-zinc-100"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <FileText className="h-3.5 w-3.5 text-zinc-600" />
                    <span className="text-xs font-medium text-zinc-700">Notas</span>
                  </div>
                  <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.notesCount}</p>
                </button>

                {/* Arquivos */}
                <button
                  onClick={() => handleNavigateToArquivos(selectedMemberProfile.member.userId)}
                  className="rounded-xl border border-zinc-300 bg-zinc-50 p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-zinc-100"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Paperclip className="h-3.5 w-3.5 text-zinc-600" />
                    <span className="text-xs font-medium text-zinc-700">Arquivos</span>
                  </div>
                  <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.filesCount}</p>
                </button>

                {/* Último Acesso */}
                {selectedMemberProfile.lastAccess && (
                  <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Calendar className="h-3.5 w-3.5 text-zinc-600" />
                      <span className="text-xs font-medium text-zinc-700">Último Acesso</span>
                    </div>
                    <p className="text-xs font-semibold text-zinc-900 leading-tight">
                      {new Date(selectedMemberProfile.lastAccess).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                )}
              </div>

              {/* Áreas de Trabalho */}
              {parseAtribuicoes(selectedMemberProfile.member.atribuicao).length > 0 && (
                <div className="rounded-xl border border-zinc-300 bg-zinc-50 p-3 shadow-sm hover:shadow-md transition-all duration-200">
                  <div className="flex items-center gap-1.5 mb-2">
                    <Users className="h-3.5 w-3.5 text-zinc-600" />
                    <span className="text-xs font-medium text-zinc-700">Áreas de Trabalho</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parseAtribuicoes(selectedMemberProfile.member.atribuicao).map((area, idx) => (
                      <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-lg bg-zinc-200 text-zinc-800 text-xs font-medium shadow-sm hover:shadow transition-all duration-200">
                        {area}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tasks Stats */}
              <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200 shadow-md">
                <h3 className="text-xs font-semibold text-zinc-800 mb-3 uppercase tracking-wide">Tasks no Projeto</h3>
                <div className="grid grid-cols-4 gap-3">
                  <button
                    onClick={() => handleNavigateToTarefas(selectedMemberProfile.member.userId, 'fazendo')}
                    className="rounded-xl border border-zinc-300 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Clock className="h-3.5 w-3.5 text-zinc-600" />
                      <span className="text-xs font-medium text-zinc-700">Fazendo</span>
                    </div>
                    <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.taskStats.fazendo}</p>
                  </button>
                  <button
                    onClick={() => handleNavigateToTarefas(selectedMemberProfile.member.userId, 'concluidas')}
                    className="rounded-xl border border-zinc-300 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-emerald-50"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <CheckCircle className="h-3.5 w-3.5 text-zinc-600" />
                      <span className="text-xs font-medium text-zinc-700">Concluídas</span>
                    </div>
                    <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.taskStats.feitas}</p>
                  </button>
                  <button
                    onClick={() => handleNavigateToTarefas(selectedMemberProfile.member.userId, 'bloqueadas')}
                    className="rounded-xl border border-zinc-300 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-red-50"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Lock className="h-3.5 w-3.5 text-zinc-600" />
                      <span className="text-xs font-medium text-zinc-700">Bloqueadas</span>
                    </div>
                    <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.taskStats.bloqueadas}</p>
                  </button>
                  <button
                    onClick={() => handleNavigateToTarefas(selectedMemberProfile.member.userId, 'pausadas')}
                    className="rounded-xl border border-zinc-300 bg-white p-3 shadow-sm hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 cursor-pointer text-left w-full hover:bg-amber-50"
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Pause className="h-3.5 w-3.5 text-zinc-600" />
                      <span className="text-xs font-medium text-zinc-700">Pausadas</span>
                    </div>
                    <p className="text-lg font-bold text-zinc-900">{selectedMemberProfile.taskStats.pausadas}</p>
                  </button>
                </div>
                <div className="mt-3 text-center pt-2 border-t border-zinc-300">
                  <span className="text-xs text-zinc-600">Total: <strong className="text-zinc-900 font-semibold">{selectedMemberProfile.taskStats.total}</strong></span>
                </div>
              </div>

              {/* Logs de Atividade */}
              <div>
                <h3 className="text-xs font-semibold text-zinc-800 mb-3 uppercase tracking-wide flex items-center gap-1.5">
                  <Activity className="h-3.5 w-3.5 text-zinc-600" />
                  Logs de Atividade
                </h3>
                <div className="space-y-1.5">
                  {selectedMemberProfile.logs.length > 0 ? (
                    selectedMemberProfile.logs.map((log, idx) => (
                      <div 
                        key={log.id} 
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border border-zinc-300 ${idx % 2 === 0 ? 'bg-white' : 'bg-zinc-50'} hover:bg-zinc-100 hover:shadow-md transition-all duration-200 hover:-translate-x-1`}
                        style={{ animationDelay: `${idx * 50}ms` }}
                      >
                        <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-zinc-500 mt-1.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-zinc-900">{log.action}</p>
                          {log.details && (
                            <p className="text-xs text-zinc-700 mt-0.5 truncate">{log.details}</p>
                          )}
                          <p className="text-xs text-zinc-600 mt-1">
                            {new Date(log.createdAt).toLocaleDateString('pt-BR', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-xs text-zinc-600 border border-zinc-300 rounded-xl bg-zinc-100 shadow-sm">
                      Nenhum log encontrado
                    </div>
                  )}
                </div>
              </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 p-4 border-t border-zinc-300 bg-zinc-50 rounded-b-2xl">
              <button
                onClick={() => setSelectedMemberProfile(null)}
                className="px-3 py-1.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-all duration-200 hover:shadow-lg hover:scale-105"
              >
                Fechar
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
