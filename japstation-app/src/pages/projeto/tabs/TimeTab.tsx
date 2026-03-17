import React, { useState, useEffect } from 'react';
import { projetosService } from '@/services/projetos.service';
import { Card, CardContent } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import type { JapProjectMember } from '@/types/japstation';

interface MemberWithTasks extends JapProjectMember {
  activeTasks?: number;
}

interface TimeTabProps {
  projectId: string;
  members: JapProjectMember[];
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

export function TimeTab({ projectId, members }: TimeTabProps) {
  const [membersWithTasks, setMembersWithTasks] = useState<MemberWithTasks[]>([]);

  useEffect(() => {
    projetosService.getMembers(projectId).then((res) => {
      const raw = (res.data as { data?: unknown })?.data;
      const data = Array.isArray(raw) ? raw.map((r: { userId: string; role: string; user: { id: string; name: string | null; email: string | null }; activeTasks: number }) => ({
        projetoId: projectId,
        userId: r.userId,
        role: r.role,
        user: r.user,
        activeTasks: r.activeTasks ?? 0,
      })) : members.map((m) => ({ ...m, activeTasks: 0 }));
      setMembersWithTasks(data as MemberWithTasks[]);
    }).catch(() => setMembersWithTasks(members.map((m) => ({ ...m, activeTasks: 0 }))));
  }, [projectId, members]);

  const list = membersWithTasks.length ? membersWithTasks : members.map((m) => ({ ...m, activeTasks: 0 }));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {list.map((m) => {
        const activeTasks = (m as MemberWithTasks).activeTasks ?? 0;
        const ocupacaoPct = Math.min(100, activeTasks * 25);
        return (
          <Card key={m.userId}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Avatar
                  initials={m.user?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-zinc-900">{m.user?.name ?? 'Membro'}</p>
                  <Badge variant="neutral" className="mt-1">{m.role}</Badge>
                  <div className="mt-3">
                    <ProgressBar value={ocupacaoPct} max={100} showLabel={false} variant={ocupacaoPct >= 75 ? 'danger' : ocupacaoPct >= 50 ? 'warning' : 'default'} />
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{activeTasks} tarefas neste projeto</p>
                  <Badge variant={availabilityVariant(activeTasks)} className="mt-2">
                    {availabilityLabel(activeTasks)}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
