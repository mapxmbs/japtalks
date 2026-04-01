import { japApi } from './api';

export interface KnowledgeMaterial {
  id: string;
  categoria: string;
  titulo: string;
  resumo: string;
  url: string;
  tags: string[];
  criadoEm: string;
  atualizadoEm: string;
  criadoPor?: { id: string; name: string };
}

export const knowledgeService = {
  async listar(): Promise<KnowledgeMaterial[]> {
    const { data } = await japApi.get('/knowledge');
    return data.data ?? [];
  },

  async criar(payload: {
    categoria: string;
    titulo: string;
    resumo?: string;
    url?: string;
    tags?: string[];
  }): Promise<KnowledgeMaterial> {
    const { data } = await japApi.post('/knowledge', payload);
    return data.data;
  },

  async atualizar(
    id: string,
    payload: Partial<{
      categoria: string;
      titulo: string;
      resumo: string;
      url: string;
      tags: string[];
    }>,
  ): Promise<KnowledgeMaterial> {
    const { data } = await japApi.patch(`/knowledge/${id}`, payload);
    return data.data;
  },

  async excluir(id: string): Promise<void> {
    await japApi.delete(`/knowledge/${id}`);
  },
};
