import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  TrendingUp,
  CheckSquare,
  Flag,
  AlertTriangle,
  Users,
  FolderKanban,
  Lock,
} from 'lucide-react';
import { inicioService, type DashboardData } from '@/services/inicio.service';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { MetricCardWithList } from '@/components/dashboard/MetricCardWithList';
import { ProjetoAtrasadoCard } from '@/components/dashboard/ProjetoAtrasadoCard';
import { AtividadeRecenteSection } from '@/components/dashboard/AtividadeRecenteSection';
import { ProximasEntregasSection } from '@/components/dashboard/ProximasEntregasSection';
import { LogPreviewSection } from '@/components/dashboard/LogPreviewSection';
import { ModalProximasEntregas } from '@/components/dashboard/ModalProximasEntregas';
import { DesignTokens } from '@/constants/designTokens';
import { projetosService } from '@/services/projetos.service';
import { teamService } from '@/services/team.service';
import type { JapProjectStatus } from '@/types/japstation';

export default function Inicio() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showProximasEntregas, setShowProximasEntregas] = useState(false);
  const [projetosStatus, setProjetosStatus] = useState<Record<JapProjectStatus, number>>({
    BACKLOG_IDEIAS: 0,
    ANALISE_MAPEAMENTO_DOR: 0,
    ARQUITETURA_SOLUCAO: 0,
    DESIGN_UX_PROTOTIPACAO: 0,
    PLANEJAMENTO_TECNICO: 0,
    DESENVOLVIMENTO: 0,
    AUTOMACOES_INTEGRACOES: 0,
    CODE_REVIEW: 0,
    TESTES: 0,
    DEPLOY: 0,
    MONITORAMENTO_MELHORIAS: 0,
    PAUSADO: 0,
    CANCELADO: 0,
  });
  const [membrosAtivos, setMembrosAtivos] = useState<number>(0);

  const fetchDashboard = useCallback(() => {
    inicioService.getDashboard().then((res) => {
      const d = (res.data as { data?: DashboardData })?.data;
      // #region agent log
      fetch('http://127.0.0.1:7773/ingest/de758d4a-329f-432a-814a-c79f616a38f6',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'19b26c'},body:JSON.stringify({sessionId:'19b26c',location:'Inicio.tsx:fetchDashboard',message:'DASHBOARD_DATA',data:{hasData:!!d,cards:d?.cards,proximosMarcos:d?.proximosMarcos?.length,feedAtividade:d?.feedAtividade?.length,rawKeys:d?Object.keys(d):null},timestamp:Date.now(),hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      setData(d ?? null);
    }).catch((err) => {
      // #region agent log
      fetch('http://127.0.0.1:7773/ingest/de758d4a-329f-432a-814a-c79f616a38f6',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'19b26c'},body:JSON.stringify({sessionId:'19b26c',location:'Inicio.tsx:fetchDashboard',message:'DASHBOARD_ERR',data:{errMsg:err?.message,status:err?.response?.status},timestamp:Date.now(),hypothesisId:'B'})}).catch(()=>{});
      // #endregion
      setData(null);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  // Buscar status dos projetos
  useEffect(() => {
    projetosService.listar({ filter: 'meus' })
      .then((res) => {
        const projetos = (res.data as { data?: any[] })?.data ?? [];
        // #region agent log
        fetch('http://127.0.0.1:7773/ingest/de758d4a-329f-432a-814a-c79f616a38f6',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'19b26c'},body:JSON.stringify({sessionId:'19b26c',location:'Inicio.tsx:projetosList',message:'PROJETOS_LIST',data:{count:projetos.length,first:projetos[0]?{id:projetos[0].id,nome:projetos[0].nome,status:projetos[0].status}:null},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
        // #endregion
        const statusCount: Record<JapProjectStatus, number> = {
          BACKLOG_IDEIAS: 0,
          ANALISE_MAPEAMENTO_DOR: 0,
          ARQUITETURA_SOLUCAO: 0,
          DESIGN_UX_PROTOTIPACAO: 0,
          PLANEJAMENTO_TECNICO: 0,
          DESENVOLVIMENTO: 0,
          AUTOMACOES_INTEGRACOES: 0,
          CODE_REVIEW: 0,
          TESTES: 0,
          DEPLOY: 0,
          MONITORAMENTO_MELHORIAS: 0,
          PAUSADO: 0,
          CANCELADO: 0,
        };
        projetos.forEach((p: { status?: JapProjectStatus }) => {
          const st = p.status;
          if (st && st in statusCount) {
            statusCount[st]++;
          }
        });
        setProjetosStatus(statusCount);
      })
      .catch(() => {
        // Usar dados mockados em caso de erro
      });
  }, []);

  // Buscar membros ativos
  useEffect(() => {
    teamService.listar()
      .then((res) => {
        const members = (res.data as { data?: any[] })?.data ?? [];
        const ativos = members.filter((m: any) => m.active !== false).length;
        setMembrosAtivos(ativos);
      })
      .catch(() => {
        setMembrosAtivos(0);
      });
  }, []);

  const cards = data?.cards ?? null;
  /** MetricCardWithList espera `projeto` como string e `data` formatada; não `DashboardMarco` completo. */
  const proximosMarcosCardItems = useMemo(
    () =>
      (data?.proximosMarcos ?? []).map((m) => ({
        nome: m.nome,
        projeto: m.projeto?.nome ?? m.projetoId,
        data: m.dataFim ? new Date(m.dataFim).toLocaleDateString('pt-BR') : '',
      })),
    [data?.proximosMarcos]
  );
  const projetoAtrasado = data?.projetosEmRisco?.[0] ?? null;
  const deadlineAtrasado = projetoAtrasado?.prazoHard ?? projetoAtrasado?.dataTerminoPlanejada ?? null;
  const diasAtrasoProjeto = deadlineAtrasado
    ? Math.max(0, Math.floor((Date.now() - new Date(deadlineAtrasado).getTime()) / 86400000))
    : 0;

  // Containers padronizados usando design tokens
  const containerClass = `rounded-3xl ${DesignTokens.bg.primary} ${DesignTokens.card.padding} lg:${DesignTokens.card.paddingLarge} shadow-dashboard-container ${DesignTokens.animation.transition}`;
  const containerClassSmall = `${DesignTokens.bg.primary} rounded-2xl shadow-dashboard-container ${DesignTokens.card.paddingSmall} lg:p-5 ${DesignTokens.animation.transition}`;

  return (
    <div className={`${DesignTokens.spacing.section} lg:${DesignTokens.spacing.sectionLarge}`}>
      {/* Indicadores principais — só os cards, sem container */}
      <section>
        <h2 className={`${DesignTokens.typography.sectionSubtitle} mb-4`}>Indicadores principais</h2>
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-4`}>
          <MetricCard
            label="Projetos ativos"
            value={cards?.projetosAtivos ?? 0}
            subLabel="Total em andamento"
            icon={<TrendingUp className="w-5 h-5 text-blue-600" />}
            to="/projetos"
            bgClass="bg-blue-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Tarefas abertas"
            value={cards?.tarefasAbertas ?? 0}
            subLabel="Não concluídas"
            icon={<CheckSquare className="w-5 h-5 text-violet-600" />}
            to="/tarefas?filter=abertas&all=true"
            bgClass="bg-violet-200/95 backdrop-blur-sm"
          />
          <MetricCardWithList
            label="Tarefas Bloqueadas"
            value={cards?.tarefasBloqueadas ?? 0}
            subLabel="Tarefas bloqueadas"
            items={[]}
            variant="bloqueios"
            icon={<Lock className="w-5 h-5 text-red-600" />}
            to="/tarefas?status=BLOQUEADA"
            bgClass="bg-red-200/95 backdrop-blur-sm"
          />
          <MetricCardWithList
            label="Próximas entregas"
            value={cards?.marcosProximos ?? 0}
            subLabel="Mês vigente"
            items={proximosMarcosCardItems}
            variant="milestones"
            icon={<Flag className="w-5 h-5 text-emerald-600" />}
            onClick={() => setShowProximasEntregas(true)}
            bgClass="bg-emerald-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Projetos que participo"
            value={cards?.projetosQueParticipo ?? 0}
            subLabel="Membro ou PM"
            icon={<FolderKanban className="w-5 h-5 text-blue-600" />}
            to="/projetos"
            bgClass="bg-blue-200/95 backdrop-blur-sm"
          />
        </div>
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3`}>
          <ProjetoAtrasadoCard
            nome={projetoAtrasado?.nome ?? '—'}
            diasAtraso={diasAtrasoProjeto}
            count={cards?.projetosAtrasados ?? 0}
            to="/projetos?filter=atrasados"
          />
          <MetricCardWithList
            label="Prazos vencidos"
            value={cards?.prazosVencidos ?? 0}
            subLabel={`${cards?.prazosVencidos ?? 0} Tarefas vencidas`}
            items={[]}
            variant="vencidas"
            icon={<AlertTriangle className="w-5 h-5 text-red-600" />}
            to="/tarefas?view=vencidas"
            bgClass="bg-red-200/95 backdrop-blur-sm"
          />
          <MetricCardWithList
            label="Membros sobrecarregados"
            value={cards?.membrosSobrecarregados ?? 0}
            subLabel="Membros acima da capacidade"
            items={[]}
            variant="sobrecarregados"
            icon={<Users className="w-5 h-5 text-orange-600" />}
            to="/time?view=carga"
            bgClass="bg-orange-200/95 backdrop-blur-sm"
          />
          <MetricCard
            label="Membros ativos"
            value={membrosAtivos}
            subLabel="Membros do time"
            icon={<Users className="w-5 h-5 text-slate-600" />}
            to="/time"
            bgClass="bg-slate-200/95 backdrop-blur-sm"
          />
        </div>
      </section>

      {/* Containers 3, 4 e 5: Atividade recente | Próximas entregas + Log */}
      <div className={`grid grid-cols-1 lg:grid-cols-2 ${DesignTokens.spacing.gapLarge} lg:gap-8`}>
        <section className={containerClass}>
          <AtividadeRecenteSection
            items={data?.feedAtividade ?? []}
            loading={loading}
            maxItems={6}
          />
        </section>
        <div className={`${DesignTokens.spacing.section} lg:${DesignTokens.spacing.sectionLarge}`}>
          <section className={containerClass}>
            <ProximasEntregasSection marcos={data?.proximosMarcos ?? []} loading={loading} />
          </section>
          <section className={containerClass}>
            <LogPreviewSection entries={(data?.feedAtividade ?? []).slice(0, 5)} />
          </section>
        </div>
      </div>

      <ModalProximasEntregas
        open={showProximasEntregas}
        onClose={() => setShowProximasEntregas(false)}
      />
    </div>
  );
}
