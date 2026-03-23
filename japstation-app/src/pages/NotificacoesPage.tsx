import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckSquare, AlertCircle, Flag, UserPlus, MessageSquare, FileText, Plus, X } from 'lucide-react';
import clsx from 'clsx';
import { formatDistanceToNow, format, isToday, isYesterday, isThisWeek, subMinutes, subHours, subDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { notificationsService, type JapNotificationItem } from '@/services/notifications.service';
import { Skeleton } from '@/components/ui/Skeleton';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';

const ICON_BY_TIPO: Record<string, React.ComponentType<{ className?: string }>> = {
  tarefa: CheckSquare,
  atraso: AlertCircle,
  marco: Flag,
  atribuicao: UserPlus,
  mencao: MessageSquare,
  projeto: FileText,
};

const TIPOS = ['Todas', 'tarefa', 'atraso', 'marco', 'atribuicao', 'mencao', 'projeto'];

const TIPOS_SEM_TODAS = ['tarefa', 'atraso', 'marco', 'atribuicao', 'mencao', 'projeto'] as const;

/** Dados fictícios para protótipo — exibidos quando a API não está disponível ou para demonstração. */
function buildMockNotifications(): JapNotificationItem[] {
  const now = new Date();
  return [
    { id: 'mock-1', userId: 'u1', tipo: 'atribuicao', conteudo: 'Você foi atribuído à tarefa "Revisar escopo do MVP" no projeto Portal do Cliente.', referenciaId: null, referenciaTipo: null, lida: false, projetoId: 'proj-1', criadoEm: subMinutes(now, 15).toISOString() },
    { id: 'mock-2', userId: 'u1', tipo: 'atraso', conteudo: 'A tarefa "Integrar API de pagamento" está atrasada (vencimento há 2 dias).', referenciaId: null, referenciaTipo: null, lida: false, projetoId: 'proj-1', criadoEm: subHours(now, 2).toISOString() },
    { id: 'mock-3', userId: 'u1', tipo: 'marco', conteudo: 'O marco "Entrega Fase 1" foi concluído no projeto Portal do Cliente.', referenciaId: null, referenciaTipo: null, lida: true, projetoId: 'proj-1', criadoEm: subHours(now, 5).toISOString() },
    { id: 'mock-4', userId: 'u1', tipo: 'mencao', conteudo: 'Maria Silva mencionou você em um comentário da tarefa "Definir fluxo de onboarding".', referenciaId: null, referenciaTipo: null, lida: true, projetoId: 'proj-2', criadoEm: subDays(now, 1).toISOString() },
    { id: 'mock-5', userId: 'u1', tipo: 'tarefa', conteudo: 'Prazo em 3 dias: "Documentar APIs" no projeto Portal do Cliente.', referenciaId: null, referenciaTipo: null, lida: false, projetoId: 'proj-1', criadoEm: subDays(now, 2).toISOString() },
    { id: 'mock-6', userId: 'u1', tipo: 'projeto', conteudo: 'Status do projeto Portal do Cliente alterado para "Em andamento".', referenciaId: null, referenciaTipo: null, lida: true, projetoId: 'proj-1', criadoEm: subDays(now, 3).toISOString() },
  ];
}

const MOCK_EXEMPLOS: { tipo: typeof TIPOS_SEM_TODAS[number]; conteudo: string }[] = [
  { tipo: 'atribuicao', conteudo: 'Você foi atribuído à tarefa "Nova funcionalidade" no projeto X.' },
  { tipo: 'atraso', conteudo: 'A tarefa "Entrega crítica" está atrasada (vencimento há 1 dia).' },
  { tipo: 'marco', conteudo: 'O marco "Sprint 1" foi concluído no projeto Y.' },
  { tipo: 'mencao', conteudo: 'João mencionou você em um comentário.' },
  { tipo: 'tarefa', conteudo: 'Prazo em 7 dias: "Revisar documentação" no projeto Z.' },
  { tipo: 'projeto', conteudo: 'Saúde do projeto Alpha alterada para "Em risco".' },
];

function getGroupLabel(dateStr: string): string {
  const d = new Date(dateStr);
  if (isToday(d)) return 'Hoje';
  if (isYesterday(d)) return 'Ontem';
  if (isThisWeek(d, { weekStartsOn: 0 })) return 'Esta semana';
  return format(d, "d 'de' MMMM", { locale: ptBR });
}

function getNotificationLink(n: JapNotificationItem): string {
  if (n.projetoId) return `/projetos/${n.projetoId}`;
  return '/notificacoes';
}

function createTempItem(tipo: string, conteudo: string): JapNotificationItem {
  return {
    id: `temp-${Date.now()}`,
    userId: 'local',
    tipo,
    conteudo,
    referenciaId: null,
    referenciaTipo: null,
    lida: false,
    projetoId: null,
    criadoEm: new Date().toISOString(),
  };
}

export const NotificacoesPage = () => {
  const [items, setItems] = useState<JapNotificationItem[]>(() => buildMockNotifications());
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [tipoFilter, setTipoFilter] = useState<string>('Todas');
  const [loading, setLoading] = useState(true);
  const [usandoMock, setUsandoMock] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [novoTipo, setNovoTipo] = useState<string>(TIPOS_SEM_TODAS[0]);
  const [novoConteudo, setNovoConteudo] = useState('');
  const tipoFilterRef = useRef(tipoFilter);
  tipoFilterRef.current = tipoFilter;

  const load = useCallback((showLoading = true) => {
    if (showLoading) setLoading(true);
    const tipo = tipoFilterRef.current === 'Todas' ? undefined : tipoFilterRef.current;
    notificationsService
      .list({
        page,
        tipo,
      })
      .then((res) => {
        const data = (res.data as { data?: JapNotificationItem[] })?.data ?? [];
        const pagination = (res.data as { pagination?: { pages: number } })?.pagination;
        setItems(Array.isArray(data) && data.length > 0 ? data : buildMockNotifications());
        setTotalPages(pagination?.pages ?? 1);
        setUsandoMock(Array.isArray(data) && data.length === 0);
      })
      .catch(() => {
        setItems(buildMockNotifications());
        setTotalPages(1);
        setUsandoMock(true);
      })
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => {
    load(true);
  }, [load]);

  const handleFilterClick = (t: string) => {
    setTipoFilter(t);
    setPage(1);
  };

  const handleMarkRead = (n: JapNotificationItem) => {
    if (n.lida) return;
    if (n.id.startsWith('temp-') || usandoMock) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, lida: true } : x)));
      return;
    }
    notificationsService.markRead(n.id).then(() => {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, lida: true } : x)));
    }).catch(() => {});
  };

  const adicionarExemplo = () => {
    const ex = MOCK_EXEMPLOS[Math.floor(Math.random() * MOCK_EXEMPLOS.length)];
    setItems((prev) => [createTempItem(ex.tipo, ex.conteudo), ...prev]);
  };

  const adicionarNova = (e: React.FormEvent) => {
    e.preventDefault();
    const conteudo = novoConteudo.trim() || 'Nova notificação de exemplo (protótipo).';
    setItems((prev) => [createTempItem(novoTipo, conteudo), ...prev]);
    setNovoConteudo('');
    setShowForm(false);
  };

  const filteredItems = useMemo(() => {
    let filtered = tipoFilter === 'Todas'
      ? items
      : items.filter((n) => n.tipo === tipoFilter);
    
    // Aplicar busca
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((n) => n.conteudo.toLowerCase().includes(q));
    }
    
    return filtered;
  }, [items, tipoFilter, search]);

  const grouped = filteredItems.reduce<Record<string, JapNotificationItem[]>>((acc, n) => {
    const label = getGroupLabel(n.criadoEm);
    if (!acc[label]) acc[label] = [];
    acc[label].push(n);
    return acc;
  }, {});

  const filterOptions = TIPOS.map(t => ({ 
    id: t, 
    label: t.charAt(0).toUpperCase() + t.slice(1),
    icon: t !== 'Todas' ? (ICON_BY_TIPO[t] as any) : undefined
  }));

  const [search, setSearch] = useState('');

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={tipoFilter}
        onFilterChange={handleFilterClick}
        searchPlaceholder="Buscar por conteúdo..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, DesignTokens.animation.transition)}>
        <h2 className={clsx(DesignTokens.typography.pageTitle, 'mb-1')}>Notificações</h2>
        <p className={clsx(DesignTokens.typography.bodySecondary, 'mb-6')}>
          Eventos: atribuição a tarefa, prazo próximo (1/3/7 dias), atraso, menção @nome, dependência desbloqueada,
          alteração de status do projeto, milestone concluído, saúde Em risco, membro removido com tarefas abertas.
        </p>

        {usandoMock && (
          <div className={clsx(DesignTokens.border.radius, DesignTokens.bg.tertiary, 'border border-zinc-300', DesignTokens.card.paddingSmall, 'mb-6 flex flex-wrap items-center', DesignTokens.spacing.gapSmall)}>
            <span className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary)}>Dados de demonstração (protótipo)</span>
            <button
              type="button"
              onClick={() => load()}
              className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'hover:text-zinc-900 underline')}
            >
              Tentar carregar do servidor
            </button>
          </div>
        )}

        {/* Criar notificações temporárias para protótipo */}
        <div className={clsx(DesignTokens.border.radius, DesignTokens.border.default, DesignTokens.bg.secondary, DesignTokens.card.paddingSmall, 'mb-6')}>
          <h3 className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary, 'mb-3')}>Criar notificação temporária (protótipo)</h3>
          <div className={clsx('flex flex-wrap', DesignTokens.spacing.gapSmall)}>
            <button
              type="button"
              onClick={adicionarExemplo}
              className={clsx(DesignTokens.button.secondary, DesignTokens.spacing.gapSmall)}
            >
              <Plus className="w-4 h-4" />
              Adicionar exemplo aleatório
            </button>
            <button
              type="button"
              onClick={() => setShowForm((s) => !s)}
              className={clsx(DesignTokens.button.primary, DesignTokens.spacing.gapSmall)}
            >
              {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {showForm ? 'Fechar' : 'Nova notificação'}
            </button>
          </div>
          {showForm && (
            <form onSubmit={adicionarNova} className={clsx('mt-4', DesignTokens.card.paddingSmall, DesignTokens.border.radiusSmall, DesignTokens.bg.primary, DesignTokens.border.default, DesignTokens.spacing.section)}>
              <div>
                <label className={clsx('block', DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-1')}>Tipo</label>
                <select
                  value={novoTipo}
                  onChange={(e) => setNovoTipo(e.target.value)}
                  className={clsx('w-full', DesignTokens.border.radiusSmall, 'border border-zinc-300', DesignTokens.card.paddingSmall, DesignTokens.typography.label, DesignTokens.text.primary)}
                >
                  {TIPOS_SEM_TODAS.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={clsx('block', DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'mb-1')}>Conteúdo</label>
                <input
                  type="text"
                  value={novoConteudo}
                  onChange={(e) => setNovoConteudo(e.target.value)}
                  placeholder="Ex.: Você foi atribuído à tarefa..."
                  className={clsx('w-full', DesignTokens.border.radiusSmall, DesignTokens.border.default, DesignTokens.card.paddingSmall, DesignTokens.typography.label, DesignTokens.text.primary, 'placeholder:text-zinc-400')}
                />
              </div>
              <button
                type="submit"
                className={clsx(DesignTokens.button.primary)}
              >
                Adicionar
              </button>
            </form>
          )}
        </div>

        {loading ? (
          <div className={DesignTokens.spacing.section}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <Skeleton key={i} className={clsx('h-16', DesignTokens.border.radius, DesignTokens.bg.tertiary)} />
            ))}
          </div>
        ) : (
          <div className={DesignTokens.spacing.sectionLarge}>
            {Object.entries(grouped).map(([label, list]) => (
              <div key={label}>
                <h3 className={clsx(DesignTokens.typography.sectionSubtitle, DesignTokens.text.tertiary, 'mb-3')}>{label}</h3>
                <ul className={DesignTokens.spacing.section}>
                  {list.map((n) => {
                    const Icon = ICON_BY_TIPO[n.tipo] ?? Bell;
                    return (
                      <li key={n.id}>
                        <Link
                          to={getNotificationLink(n)}
                          onClick={() => handleMarkRead(n)}
                          className={clsx(
                            'flex', DesignTokens.spacing.gapSmall, DesignTokens.border.radius, DesignTokens.border.default, DesignTokens.card.paddingSmall, DesignTokens.animation.transition,
                            n.lida ? clsx(DesignTokens.border.default, DesignTokens.bg.primary) : clsx(DesignTokens.border.default, DesignTokens.bg.secondary),
                            'hover:bg-zinc-50'
                          )}
                        >
                          <span className={clsx('flex-shrink-0', DesignTokens.text.muted, 'mt-0.5')}>
                            <Icon className="w-5 h-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className={clsx(DesignTokens.typography.label, DesignTokens.text.primary)}>{n.conteudo}</p>
                            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-0.5')}>
                              {formatDistanceToNow(new Date(n.criadoEm), { addSuffix: true, locale: ptBR })}
                            </p>
                          </div>
                          {!n.lida && (
                            <span className={clsx('flex-shrink-0 w-2.5 h-2.5 rounded-full bg-blue-500 mt-1.5')} aria-hidden />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {filteredItems.length === 0 && (
              <p className={clsx(DesignTokens.typography.label, DesignTokens.text.tertiary, 'py-8 text-center')}>Nenhuma notificação. Use os botões acima para adicionar exemplos.</p>
            )}
          </div>
        )}

        {totalPages > 1 && !loading && (
          <div className={clsx('flex items-center justify-center', DesignTokens.spacing.gapSmall, 'mt-8')}>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className={clsx(DesignTokens.button.secondary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
            >
              Anterior
            </button>
            <span className={clsx(DesignTokens.typography.label, DesignTokens.text.secondary)}>
              Página {page} de {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className={clsx(DesignTokens.button.secondary, 'disabled:opacity-50 disabled:cursor-not-allowed')}
            >
              Próxima
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
