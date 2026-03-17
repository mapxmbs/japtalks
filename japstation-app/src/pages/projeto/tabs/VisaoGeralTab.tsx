import React from 'react';
import { CheckSquare, CheckCircle, AlertCircle, Lock } from 'lucide-react';
import type { JapProject, JapMilestone } from '@/types/japstation';
import { Card, CardContent } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';

interface VisaoGeralTabProps {
  project: JapProject;
}

export function VisaoGeralTab({ project }: VisaoGeralTabProps) {
  const tarefas = project.tarefas ?? [];
  const total = tarefas.length;
  const concluidas = tarefas.filter((t) => t.status === 'CONCLUIDA').length;
  const atrasadas = tarefas.filter((t) => {
    if (!t.prazo || t.status === 'CONCLUIDA') return false;
    return new Date(t.prazo) < new Date();
  }).length;
  const bloqueadas = tarefas.filter((t) => t.status === 'BLOQUEADA').length;

  const criterios = Array.isArray(project.criteriosSucesso) ? project.criteriosSucesso : [];
  const riscos = project.riscos != null
    ? (Array.isArray(project.riscos) ? project.riscos as { descricao?: string; nivel?: string }[] : [])
    : [];

  const milestonesAtivos = (project.milestones ?? []).filter(
    (m) => m.status === 'EM_ANDAMENTO'
  );
  const tarefasPorMilestone = tarefas.reduce<Record<string, typeof tarefas>>((acc, t) => {
    const mid = t.milestoneId ?? 'sem-marco';
    if (!acc[mid]) acc[mid] = [];
    acc[mid].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Resumo</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="rounded-lg bg-zinc-100 p-3">
                <CheckSquare className="h-6 w-6 text-zinc-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-zinc-900">{total}</p>
                <p className="text-sm text-zinc-500">Total de tarefas</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="rounded-lg bg-emerald-100 p-3">
                <CheckCircle className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-zinc-900">{concluidas}</p>
                <p className="text-sm text-zinc-500">Concluídas</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="rounded-lg bg-amber-100 p-3">
                <AlertCircle className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-zinc-900">{atrasadas}</p>
                <p className="text-sm text-zinc-500">Atrasadas</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4">
              <div className="rounded-lg bg-red-100 p-3">
                <Lock className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-zinc-900">{bloqueadas}</p>
                <p className="text-sm text-zinc-500">Bloqueadas</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Escopo</h2>
        <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
          {project.objetivo && (
            <div>
              <p className="text-sm font-medium text-zinc-500">Objetivo principal</p>
              <p className="text-zinc-800 mt-1">{project.objetivo}</p>
            </div>
          )}
          {project.okrVinculado && (
            <div>
              <p className="text-sm font-medium text-zinc-500">OKR vinculado</p>
              <p className="text-zinc-800 mt-1">{project.okrVinculado}</p>
            </div>
          )}
          {criterios.length > 0 && (
            <div>
              <p className="text-sm font-medium text-zinc-500 mb-2">Critérios de sucesso</p>
              <ul className="space-y-1.5">
                {criterios.map((c, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-zinc-300 bg-white text-zinc-400" />
                    <span className="text-zinc-800">{typeof c === 'string' ? c : (c as { label?: string }).label ?? String(c)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {riscos.length > 0 && (
            <div>
              <p className="text-sm font-medium text-zinc-500 mb-2">Riscos</p>
              <ul className="space-y-2">
                {riscos.map((r, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="text-zinc-800">{r.descricao ?? JSON.stringify(r)}</span>
                    <Badge variant={r.nivel === 'alto' ? 'danger' : r.nivel === 'médio' ? 'warning' : 'neutral'}>
                      {r.nivel ?? '—'}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!project.objetivo && !project.okrVinculado && criterios.length === 0 && riscos.length === 0 && (
            <p className="text-sm text-zinc-500">Nenhum escopo definido ainda.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-zinc-900 mb-4">Marcos ativos</h2>
        {milestonesAtivos.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhum marco em andamento no momento.</p>
        ) : (
          <div className="space-y-3">
            {milestonesAtivos.map((m) => {
              const tasks = tarefasPorMilestone[m.id] ?? [];
              const totalM = tasks.length;
              const doneM = tasks.filter((t) => t.status === 'CONCLUIDA').length;
              const pct = totalM ? Math.round((doneM / totalM) * 100) : 0;
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-zinc-900">{m.nome}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Prazo: {m.dataFim ? new Date(m.dataFim).toLocaleDateString('pt-BR') : '—'}
                    </p>
                  </div>
                  <div className="w-full sm:w-48">
                    <ProgressBar value={pct} max={100} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
