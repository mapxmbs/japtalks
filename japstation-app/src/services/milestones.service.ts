import { japApi } from './api';
import type { JapMilestone } from '@/types/japstation';

export const milestonesService = {
  criar: (projetoId: string, data: { nome: string; ordem?: number }) =>
    japApi.post<{ success: boolean; data: JapMilestone }>(`/projects/${projetoId}/milestones`, data),

  atualizar: (id: string, data: Partial<{ nome: string; status: string; dataInicio: string | null; dataFim: string | null }>) =>
    japApi.patch<{ success: boolean; data: JapMilestone }>(`/milestones/${id}`, data),

  reordenar: (id: string, novaOrdem: number) =>
    japApi.patch<{ success: boolean; data: JapMilestone }>(`/milestones/${id}/reorder`, { novaOrdem }),
};
