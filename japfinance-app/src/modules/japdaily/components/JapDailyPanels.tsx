import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Gavel,
  LayoutDashboard,
  Mic,
  Users,
} from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricCardClass, jappayMetricGrid3, jappayPageRoot } from '../../jappay/jappayUi';
import { MetricCard } from '../../../components/ui/MetricCard';
import { JAPDAILY_AREAS } from '../constants';

const scoreLabel = (n: number) => {
  if (n >= 80) return { text: 'Acima do ritmo', tone: 'text-success-700', dot: 'bg-success-500' };
  if (n >= 60) return { text: 'No ritmo', tone: 'text-warning-700', dot: 'bg-warning-500' };
  if (n >= 40) return { text: 'Abaixo do ritmo', tone: 'text-error-600', dot: 'bg-error-500' };
  return { text: 'Crítico', tone: 'text-error-800', dot: 'bg-error-700' };
};

/** Dados ilustrativos alinhados ao mock do documento (substituir por API `/dashboard/coo`). */
const MOCK_COO_ROWS = [
  { area: 'Financeiro', score: 78, alertas: '1 tarefa vencida' },
  { area: 'Administrativo', score: 85, alertas: '—' },
  { area: 'Contábil', score: 91, alertas: '—' },
  { area: 'Fiscal', score: 62, alertas: '2 tarefas bloqueadas' },
  { area: 'Marketing', score: 48, alertas: 'Score baixo 3 dias' },
  { area: 'Departamento Pessoal', score: 73, alertas: '—' },
  { area: 'Recursos Humanos', score: 88, alertas: '—' },
  { area: 'Comercial', score: 55, alertas: 'Score baixo 3 dias' },
  { area: 'Logística', score: 79, alertas: '1 urgente parada' },
  { area: 'Importação', score: 83, alertas: '—' },
  { area: 'Licitação', score: 67, alertas: '—' },
];

function PanelIntro({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5 min-w-0">
      <h2 className="text-lg font-semibold text-japhub-black tracking-tight">{title}</h2>
      <p className={clsx('text-sm mt-1.5', DesignTokens.japhub.text.secondary)}>{subtitle}</p>
    </div>
  );
}

export function JapDailyExecutivePanel() {
  return (
    <div className={jappayPageRoot}>
      <PanelIntro
        title="Visão executiva"
        subtitle="Painel COO — score por área, alertas ativos e indicadores consolidados (MVP)."
      />
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-x-auto mt-5')}>
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-japhub-gray-medium/20 text-left text-japhub-gray-medium">
              <th className="px-4 py-3 font-semibold">Área</th>
              <th className="px-4 py-3 font-semibold">Score</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Alertas ativos</th>
            </tr>
          </thead>
          <tbody>
            {MOCK_COO_ROWS.map((row) => {
              const s = scoreLabel(row.score);
              return (
                <tr key={row.area} className="border-b border-japhub-gray-medium/10 hover:bg-white/60">
                  <td className="px-4 py-3 font-medium text-japhub-black">{row.area}</td>
                  <td className="px-4 py-3 tabular-nums font-semibold">{row.score}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2">
                      <span className={clsx('h-2 w-2 rounded-full', s.dot)} aria-hidden />
                      <span className={clsx('text-sm', s.tone)}>{s.text}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-japhub-gray-dark">{row.alertas}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      <div className="mt-4 flex flex-wrap gap-3 text-sm text-japhub-gray-dark">
        <span className="rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2">
          Vencidas hoje: <strong className="text-japhub-black">7</strong>
        </span>
        <span className="rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2">
          Bloqueadas: <strong className="text-japhub-black">4</strong>
        </span>
        <span className="rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2">
          Sem prazo: <strong className="text-japhub-black">12</strong>
        </span>
        <span className="rounded-lg border border-japhub-gray-medium/20 bg-white px-3 py-2">
          Urgentes: <strong className="text-japhub-black">2</strong>
        </span>
      </div>
    </div>
  );
}

export function JapDailyTeamPanel() {
  return (
    <JappayPageScaffold
      toolbar={
        <PanelIntro
          title="Meu time"
          subtitle="Score, tarefas abertas e alertas — visível apenas para gestores da área."
        />
      }
      metrics={
        <section className={jappayMetricGrid3}>
          <MetricCard icon={Users} title="Aguardando aprovação" value="3" className={jappayMetricCardClass} />
          <MetricCard icon={AlertTriangle} title="Tarefas bloqueadas" value="2" className={jappayMetricCardClass} />
          <MetricCard icon={Mic} title="Autorizações Slack" value="1" className={jappayMetricCardClass} />
        </section>
      }
    >
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 space-y-3')}>
        <p className={clsx(DesignTokens.typography.label, '!text-japhub-gray-medium')}>Pessoas (ilustrativo)</p>
        {[
          { nome: 'Ana Lima', score: 79, abertas: 8 },
          { nome: 'Carlos Mota', score: 54, abertas: 12 },
          { nome: 'Priya Santos', score: 88, abertas: 5 },
        ].map((p) => {
          const s = scoreLabel(p.score);
          return (
            <div
              key={p.nome}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5"
            >
              <span className="font-medium text-japhub-black">{p.nome}</span>
              <span className="tabular-nums text-sm text-japhub-gray-dark">
                Score {p.score}{' '}
                <span className={s.tone}>({s.text})</span> · {p.abertas} abertas
              </span>
            </div>
          );
        })}
      </section>
    </JappayPageScaffold>
  );
}

export function JapDailyMyDayPanel() {
  return (
    <JappayPageScaffold
      toolbar={
        <PanelIntro
          title="Meu dia"
          subtitle="Prioridades, aprovações e tarefas sem prazo — score visível só para você e seu gestor."
        />
      }
      metrics={
        <section className={jappayMetricGrid3}>
          <MetricCard icon={BarChart3} title="Score hoje" value="72" className={jappayMetricCardClass} />
          <MetricCard icon={LayoutDashboard} title="Semana" value="+8 pts" className={jappayMetricCardClass} />
          <MetricCard icon={CalendarClock} title="Vencem hoje" value="2" className={jappayMetricCardClass} />
        </section>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { t: 'Em andamento', items: ['Relatório mensal RH — vence 18h', 'Revisão política de férias'] },
          { t: 'Aguardando aprovação', items: ['Onboarding novo analista (enviado há 2h)'] },
          { t: 'Para iniciar', items: ['Benchmark salário TI — 15/04', 'Plano GPTW — sem prazo ⚠'] },
        ].map((col) => (
          <section key={col.t} className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
            <h3 className="text-sm font-semibold text-japhub-black mb-3">{col.t}</h3>
            <ul className="space-y-2 text-sm text-japhub-gray-dark">
              {col.items.map((x) => (
                <li key={x} className="flex gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-japhub-gray-medium mt-0.5" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </JappayPageScaffold>
  );
}

export function JapDailyTasksPanel() {
  return (
    <JappayPageScaffold
      toolbar={
        <PanelIntro
          title="Tarefas"
          subtitle="CRUD e fluxo de status (Aberta → Em andamento → …) — integração com API na Fase 2 do roadmap."
        />
      }
    >
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-4')}>
          Campos previstos: título, área (11 opções), responsável (roster JapHub), prazo, complexidade, prioridade, origem,
          descrição rica, conclusão e motivo de bloqueio conforme regras do documento.
        </p>
        <ul className="space-y-2 text-sm">
          {[
            { t: 'Pagamento fornecedor X', st: 'EM_ANDAMENTO', area: 'Financeiro' },
            { t: 'Revisão política de férias', st: 'AGUARDANDO_APROVACAO', area: 'RH' },
            { t: 'Relatório mensal RH', st: 'EM_ANDAMENTO', area: 'Departamento Pessoal' },
          ].map((x) => (
            <li
              key={x.t}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5"
            >
              <span className="font-medium text-japhub-black">{x.t}</span>
              <span className="text-xs text-japhub-gray-medium">{x.area}</span>
              <span className="rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-dark">
                {x.st}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </JappayPageScaffold>
  );
}

export function JapDailyMeetingsPanel() {
  return (
    <div className={jappayPageRoot}>
      <PanelIntro
        title="JapMeeting"
        subtitle="Gravação, transcrição (Whisper), resumo e ata (Claude) — decisão vira tarefa em um clique."
      />
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-6 mt-5 space-y-4')}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-japhub-gray-dark text-white">
            <Mic className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <div>
            <p className="font-semibold text-japhub-black">Próximos passos técnicos</p>
            <p className={clsx('text-sm mt-1', DesignTokens.japhub.text.secondary)}>
              Endpoints: POST /meetings, gravação em bucket privado <code className="text-xs">japdaily-recordings</code>,
              POST /meetings/:id/generate para ata e itens de ação.
            </p>
          </div>
        </div>
        <ul className={clsx('text-sm space-y-2 list-disc pl-5', DesignTokens.japhub.text.secondary)}>
          <li>Pauta sugerida com base em dados reais (tarefas vencendo, bloqueios)</li>
          <li>Integração Google Drive por área após confirmação do usuário</li>
          <li>Notificações e aprovações via Slack (Bolt)</li>
        </ul>
      </section>
    </div>
  );
}

export function JapDailyBoardPanel() {
  return (
    <div className={jappayPageRoot}>
      <PanelIntro
        title="Área de diretoria"
        subtitle="Deliberações, votações e execução rastreável — acesso restrito (perfil diretoria no documento)."
      />
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-6 mt-5')}>
        <div className="flex items-center gap-2 text-japhub-black mb-3">
          <Gavel className="h-5 w-5" strokeWidth={1.8} />
          <span className="font-semibold">Governança auditável</span>
        </div>
        <p className={clsx('text-sm', DesignTokens.japhub.text.secondary)}>
          Fluxo: POST /board/resolutions, votos em POST /board/votes, dashboard em GET /board/dashboard. Documentos com tag{' '}
          <strong>CONFIDENCIAL</strong> no Drive.
        </p>
      </section>
    </div>
  );
}

export function JapDailyAlertsPanel() {
  return (
    <JappayPageScaffold
      toolbar={
        <PanelIntro
          title="Alertas"
          subtitle="Gatilhos: urgente parada 4h, score baixo sequencial, bloqueio 24h+, tarefas sem prazo — Slack + JapHub."
        />
      }
    >
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 space-y-3')}>
        {[
          'Urgente sem movimentação 4h → Slack DM ao responsável',
          'Score abaixo de 60 por 3 dias seguidos → Slack DM ao gestor',
          'Gestor silencia alerta → log visível para COO (5 dias úteis)',
        ].map((text) => (
          <div
            key={text}
            className="flex gap-2 rounded-xl border border-japhub-gray-medium/15 bg-white px-3 py-2.5 text-sm text-japhub-gray-dark"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-warning-600 mt-0.5" />
            <span>{text}</span>
          </div>
        ))}
        <p className={clsx('text-xs', DesignTokens.japhub.text.secondary)}>
          Referência: Parte 2.5 do documento de arquitetura funcional — sem exposição lateral entre pares.
        </p>
      </section>
    </JappayPageScaffold>
  );
}

export function JapDailyAreasReference() {
  return (
    <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-4')}>
      <h3 className="text-sm font-semibold text-japhub-black mb-2 flex items-center gap-2">
        <ClipboardList className="h-4 w-4" />
        Áreas do MVP (referência)
      </h3>
      <ul className="grid gap-1 sm:grid-cols-2 text-sm text-japhub-gray-dark">
        {JAPDAILY_AREAS.map((a) => (
          <li key={a.id}>
            <span className="font-medium text-japhub-black">{a.label}</span>
            <span className="text-japhub-gray-medium"> — {a.gestorTipo}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
