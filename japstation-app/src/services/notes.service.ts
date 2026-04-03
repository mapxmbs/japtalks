import { japApi } from './api';

export type NoteRelevancia = 'ALTA' | 'MEDIA' | 'BAIXA';

export interface ProjectNote {
  id: string;
  titulo: string;
  conteudo: string;
  pinned: boolean;
  categoria: string | null;
  relevancia: NoteRelevancia;
  criadoEm: string;
  atualizadoEm: string;
  autor: { id: string; name: string | null; picture?: string | null };
}

export interface CreateNotePayload {
  titulo: string;
  conteudo: string;
  categoria?: string | null;
  relevancia?: NoteRelevancia;
  pinned?: boolean;
}

export interface UpdateNotePayload {
  titulo?: string;
  conteudo?: string;
  categoria?: string | null;
  relevancia?: NoteRelevancia;
  pinned?: boolean;
}

export const notesService = {
  listar: (projectId: string) =>
    japApi.get<{ success: boolean; data: ProjectNote[] }>(`/projects/${projectId}/notes`),

  criar: (projectId: string, data: CreateNotePayload) =>
    japApi.post<{ success: boolean; data: ProjectNote }>(`/projects/${projectId}/notes`, data),

  atualizar: (projectId: string, noteId: string, data: UpdateNotePayload) =>
    japApi.patch<{ success: boolean; data: ProjectNote }>(`/projects/${projectId}/notes/${noteId}`, data),

  excluir: (projectId: string, noteId: string) =>
    japApi.delete<{ success: boolean; message: string }>(`/projects/${projectId}/notes/${noteId}`),
};
