import { japApi } from './api';

export interface JapFileItem {
  id: string;
  nome: string;
  tipo: string;
  tamanho: string | null;
  url: string | null;
  pastaId: string | null;
  criadoEm: string;
  atualizadoEm: string;
  autor: { id: string; name: string };
}

export const filesService = {
  async listar(projectId: string): Promise<JapFileItem[]> {
    const { data } = await japApi.get(`/projects/${projectId}/files`);
    return data.data ?? [];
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
