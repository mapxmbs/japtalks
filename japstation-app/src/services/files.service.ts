import { japApi } from './api';

export interface JapFileItem {
  id: string;
  nome: string;
  tipo: string;
  tamanho: string | null;
  url: string | null;
  pastaId: string | null;
  taskId?: string | null;
  criadoEm: string;
  atualizadoEm: string;
  autor: { id: string; name: string; picture?: string | null };
}

export const filesService = {
  async listar(projectId: string, params?: { taskId?: string }): Promise<JapFileItem[]> {
    const { data } = await japApi.get(`/projects/${projectId}/files`, {
      params: params?.taskId ? { taskId: params.taskId } : undefined,
    });
    return data.data ?? [];
  },

  async uploadAnexoTarefa(projectId: string, taskId: string, file: File): Promise<JapFileItem> {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('taskId', taskId);
    const { data } = await japApi.post<{ success: boolean; data: JapFileItem }>(
      `/projects/${projectId}/files/upload`,
      fd
    );
    return data.data;
  },

  async obterUrlAssinada(projectId: string, fileId: string): Promise<string> {
    const { data } = await japApi.get<{ success: boolean; data: { url: string } }>(
      `/projects/${projectId}/files/${fileId}/signed-url`
    );
    return data.data.url;
  },

  async criar(
    projectId: string,
    payload: { nome: string; tipo: string; tamanho?: string; url?: string; pastaId?: string | null },
  ): Promise<JapFileItem> {
    const { data } = await japApi.post(`/projects/${projectId}/files`, payload);
    return data.data;
  },

  async atualizar(
    projectId: string,
    fileId: string,
    payload: { nome?: string; pastaId?: string | null },
  ): Promise<JapFileItem> {
    const { data } = await japApi.patch(`/projects/${projectId}/files/${fileId}`, payload);
    return data.data;
  },

  async excluir(projectId: string, fileId: string): Promise<void> {
    await japApi.delete(`/projects/${projectId}/files/${fileId}`);
  },
};
