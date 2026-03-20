import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import {
  APP_CONFIG,
  getToken,
  redirectTo,
  clearAuth,
} from '@japhub/shared';
import type {
  JapReceiveHealthResponse,
  JapReceiveConfigResponse,
} from './types';

/**
 * Base URL do backend JAPReceive.
 * Em desenvolvimento usa o mesmo host (proxy Vite).
 * Opcionalmente VITE_JAPRECEIVE_API_URL para apontar para um serviço externo no futuro.
 */
const getBaseURL = (): string | undefined => {
  const explicit = import.meta.env.VITE_JAPRECEIVE_API_URL;
  if (explicit) return explicit;
  if (APP_CONFIG.IS_DEVELOPMENT) return undefined;
  const base = import.meta.env.VITE_API_BASE_URL ?? APP_CONFIG.API_BASE_URL;
  if (base && base.endsWith('/api')) return base.slice(0, -4);
  return base;
};

const api: AxiosInstance = axios.create({
  ...(getBaseURL() && { baseURL: getBaseURL() }),
  timeout: APP_CONFIG.API_TIMEOUT ?? 15000,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    const headers =
      config.headers instanceof AxiosHeaders ? config.headers : AxiosHeaders.from(config.headers ?? {});
    headers.set('Authorization', `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      redirectTo.login();
    }
    return Promise.reject(error);
  }
);

/** Prefixo das rotas JAPReceive no backend */
const PREFIX = '/api/japreceive';

export const japreceiveApi = {
  /** Health check do módulo (útil para monitoramento e futuras integrações) */
  async getHealth(signal?: AbortSignal): Promise<JapReceiveHealthResponse> {
    const { data } = await api.get<JapReceiveHealthResponse>(`${PREFIX}/health`, { signal });
    return data;
  },

  /** Configuração do módulo (features, integrações ativas) */
  async getConfig(signal?: AbortSignal): Promise<JapReceiveConfigResponse> {
    const { data } = await api.get<JapReceiveConfigResponse>(`${PREFIX}/config`, { signal });
    return data;
  },

  /** Lista de cobradores (para admin escolher qual usuário ver). Requer canAccessJapReceiveAdmin. */
  async getCobradores(signal?: AbortSignal): Promise<{ id: string; name: string; email: string }[]> {
    const { data } = await api.get<{ success: boolean; data: { id: string; name: string; email: string }[] }>(`${PREFIX}/cobradores`, { signal });
    return data.success ? data.data : [];
  },

  /** Resumo de todos os cobradores (meta, arrecadado, pendentes, notas) para o painel admin. */
  async getCobradoresResumo(signal?: AbortSignal): Promise<import('./types').CobradorResumoItem[]> {
    const res = await api.get<{ success?: boolean; data?: import('./types').CobradorResumoItem[] }>(`${PREFIX}/cobradores/resumo`, { signal });
    const data = res.data;
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Detalhe de um cobrador (resumo + desempenho mensal + metas por semana por mês). Requer admin para ver outro cobrador. */
  async getCobradorDetalhe(cobradorId: string, signal?: AbortSignal): Promise<import('./types').CobradorDetalhe | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').CobradorDetalhe }>(`${PREFIX}/cobradores/${encodeURIComponent(cobradorId)}/detalhe`, { signal });
    return data.success ? data.data : null;
  },

  /** Detalhe do cobrador logado (mesmo formato que getCobradorDetalhe). Qualquer usuário com acesso JAPReceive pode chamar. */
  async getCobradorMeDetalhe(signal?: AbortSignal): Promise<import('./types').CobradorDetalhe | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').CobradorDetalhe }>(`${PREFIX}/cobradores/me/detalhe`, { signal });
    return data.success ? data.data : null;
  },

  /** Atualizar meta, notas, foco do dia, agenda e ações do cobrador no período. */
  async patchCobradorMeta(
    cobradorId: string,
    payload: {
      periodo?: string;
      metaValor?: number;
      notas?: string;
      focoDia?: import('./types').FocoDiaData;
      agendaDia?: import('./types').AgendaDiaItem[];
      acoesAmanha?: string;
    },
    signal?: AbortSignal
  ): Promise<void> {
    await api.patch(`${PREFIX}/cobradores/${encodeURIComponent(cobradorId)}/meta`, payload, { signal });
  },

  /** Listagem de títulos (tela Títulos). Requer canAccessJapReceiveTitulos. */
  async getTitulos(
    params?: {
      page?: number;
      pageSize?: number;
      status?: string;
      situacaoCobranca?: string;
      clienteNome?: string;
      vencimentoDe?: string;
      vencimentoAte?: string;
      empresa?: string;
      estabelecimento?: string;
      tipoDocumento?: string;
      tipoDocumentoCodigo?: string;
    },
    signal?: AbortSignal
  ): Promise<{ items: import('./types').JapReceiveTituloListItem[]; total: number }> {
    const searchParams = new URLSearchParams();
    if (params?.page != null) searchParams.set('page', String(params.page));
    if (params?.pageSize != null) searchParams.set('pageSize', String(params.pageSize));
    if (params?.status) searchParams.set('status', params.status);
    if (params?.situacaoCobranca) searchParams.set('situacaoCobranca', params.situacaoCobranca);
    if (params?.clienteNome) searchParams.set('clienteNome', params.clienteNome);
    if (params?.vencimentoDe) searchParams.set('vencimentoDe', params.vencimentoDe);
    if (params?.vencimentoAte) searchParams.set('vencimentoAte', params.vencimentoAte);
    if (params?.empresa) searchParams.set('empresa', params.empresa);
    if (params?.estabelecimento) searchParams.set('estabelecimento', params.estabelecimento);
    if (params?.tipoDocumento) searchParams.set('tipoDocumento', params.tipoDocumento);
    if (params?.tipoDocumentoCodigo) searchParams.set('tipoDocumentoCodigo', params.tipoDocumentoCodigo);
    const qs = searchParams.toString();
    const res = await api.get<{ success: boolean; data?: import('./types').JapReceiveTituloListItem[]; total?: number }>(
      `${PREFIX}/titulos${qs ? `?${qs}` : ''}`,
      { signal }
    );
    const data = res.data;
    const items = data?.success && Array.isArray(data.data) ? data.data : [];
    return { items, total: data?.total ?? items.length };
  },

  /** Opções distintas do campo `tipoDocumento` (ex.: DUP-ADTCAR). */
  async getTipoDocumentoOptions(signal?: AbortSignal): Promise<string[]> {
    const { data } = await api.get<{ success: boolean; data?: string[] }>(`${PREFIX}/titulos/tipo-documento-options`, { signal });
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Estatísticas do dashboard admin. */
  async getDashboardStats(signal?: AbortSignal): Promise<import('./types').JapReceiveDashboardStats | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveDashboardStats }>(`${PREFIX}/dashboard/stats`, { signal });
    return data.success ? data.data : null;
  },

  /** Tarefas da régua do cobrador logado (fila de cobrança). */
  async getTarefas(signal?: AbortSignal): Promise<import('./types').JapReceiveTarefaItem[]> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveTarefaItem[] }>(`${PREFIX}/regua/tarefas`, { signal });
    return data.success ? data.data : [];
  },

  /** Ligações reativas (cliente ligou) para o cobrador. */
  async getLigacoesReativas(signal?: AbortSignal): Promise<import('./types').JapReceiveLigacaoReativaItem[]> {
    const res = await api.get<{ success?: boolean; data?: import('./types').JapReceiveLigacaoReativaItem[] }>(`${PREFIX}/ligacoes-reativas`, { signal });
    const data = res.data;
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Atribui títulos a um cobrador (admin). */
  async postAtribuirTitulos(cobradorId: string, tituloIds: string[], signal?: AbortSignal): Promise<{ attributed: number; total: number }> {
    const res = await api.post<{ success: boolean; attributed?: number; total?: number }>(`${PREFIX}/titulos/atribuir`, { cobradorId, tituloIds }, { signal });
    const data = res.data;
    return { attributed: data?.attributed ?? 0, total: data?.total ?? tituloIds.length };
  },

  /** Cobranças semanais: títulos atribuídos ao usuário logado (para a aba Cobranças Semanais). */
  async getCobrancasSemanais(signal?: AbortSignal): Promise<import('./types').CobrancaSemanalItem[]> {
    const res = await api.get<{ success?: boolean; data?: import('./types').CobrancaSemanalItem[] }>(`${PREFIX}/cobrancas-semanais`, { signal });
    const body = res.data;
    const list = body && Array.isArray(body.data) ? body.data : [];
    return list;
  },

  /** Revisitas: títulos movidos para fora da carteira semanal (statusFila = MOVIDO_REVISITA). */
  async getRevisitas(signal?: AbortSignal): Promise<import('./types').RevisitaItem[]> {
    const res = await api.get<{ success?: boolean; data?: import('./types').RevisitaItem[] }>(`${PREFIX}/revisitas`, { signal });
    const body = res.data;
    return body && Array.isArray(body.data) ? body.data : [];
  },

  /** Histórico de cobrança (interações) para o admin. */
  async getHistoricos(
    params?: { cobradorId?: string },
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveHistoricoItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.cobradorId) searchParams.set('cobradorId', params.cobradorId);
    const qs = searchParams.toString();
    const res = await api.get<{ success?: boolean; data?: import('./types').JapReceiveHistoricoItem[] }>(
      `${PREFIX}/historicos${qs ? `?${qs}` : ''}`,
      { signal }
    );
    const data = res.data;
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Salva evolução da cobrança do título (cobrador). */
  async postHistoricoCobranca(
    payload: import('./types').JapReceiveSalvarHistoricoPayload,
    signal?: AbortSignal
  ): Promise<void> {
    await api.post(`${PREFIX}/cobrancas/historico`, payload, { signal });
  },

  /** Configuração das 17 etapas da régua (para frontend). */
  async getReguaEtapas(signal?: AbortSignal): Promise<import('./types').JapReceiveReguaEtapa[]> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveReguaEtapa[] }>(`${PREFIX}/regua/etapas`, { signal });
    return data.success ? data.data : [];
  },

  /** Click-to-call (GoTo): inicia ligação para o título. Body: { tituloId }. */
  async postCall(tituloId: string, signal?: AbortSignal): Promise<import('./types').JapReceiveCallResponse> {
    const { data } = await api.post<import('./types').JapReceiveCallResponse>(`${PREFIX}/actions/call`, { tituloId }, { signal });
    return data;
  },

  /** WebRTC click-to-call (GoTo): fala no navegador. Body: { tituloId, offerSdp }. */
  async postCallWebRtc(
    tituloId: string,
    offerSdp: string,
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveWebRtcCallResponse> {
    const { data } = await api.post<import('./types').JapReceiveWebRtcCallResponse>(
      `${PREFIX}/actions/call-webrtc`,
      { tituloId, offerSdp },
      { signal }
    );
    return data;
  },

  /** Envio de mensagem (GoTo): WhatsApp ou SMS para o título. Body: { tituloId, canal?, texto? }. */
  async postSendMessage(
    tituloId: string,
    options?: { canal?: 'WHATSAPP' | 'SMS'; texto?: string },
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveSendMessageResponse> {
    const { data } = await api.post<import('./types').JapReceiveSendMessageResponse>(`${PREFIX}/actions/send-message`, { tituloId, ...options }, { signal });
    return data;
  },

  /** Lista de avisos do mural (admin e cobradores). */
  async getAvisos(signal?: AbortSignal): Promise<JapReceiveAvisoItem[]> {
    const { data } = await api.get<{ success: boolean; data: JapReceiveAvisoItem[] }>(`${PREFIX}/avisos`, { signal });
    return data.success ? data.data : [];
  },

  /** Criar aviso (apenas admin do módulo). */
  async postAviso(payload: { title: string; content: string }, signal?: AbortSignal): Promise<JapReceiveAvisoItem> {
    const { data } = await api.post<{ success: boolean; data: JapReceiveAvisoItem }>(`${PREFIX}/avisos`, payload, { signal });
    return data.data;
  },

  /** Atualizar aviso (ex.: fixar). Apenas admin. */
  async patchAviso(id: string, payload: { pinned: boolean }, signal?: AbortSignal): Promise<JapReceiveAvisoItem> {
    const { data } = await api.patch<{ success: boolean; data: JapReceiveAvisoItem }>(`${PREFIX}/avisos/${encodeURIComponent(id)}`, payload, { signal });
    return data.data;
  },

  /** Excluir aviso. Apenas admin. */
  async deleteAviso(id: string, signal?: AbortSignal): Promise<void> {
    await api.delete(`${PREFIX}/avisos/${encodeURIComponent(id)}`, { signal });
  },

  /** Lista de notas do cobrador logado (NotasPanel). */
  async getNotas(signal?: AbortSignal): Promise<JapReceiveNotaItem[]> {
    const { data } = await api.get<{ success: boolean; data: JapReceiveNotaItem[] }>(`${PREFIX}/notas`, { signal });
    return data.success ? data.data : [];
  },

  /** Criar nota (cobrador). */
  async postNota(payload: { data?: string; horario?: string; descricao: string; status?: string }, signal?: AbortSignal): Promise<JapReceiveNotaItem> {
    const { data } = await api.post<{ success: boolean; data: JapReceiveNotaItem }>(`${PREFIX}/notas`, payload, { signal });
    return data.data;
  },

  /** Atualizar status da nota (inclui "Enviar ao supervisor" com status enviado). */
  async patchNota(id: string, payload: { status: string }, signal?: AbortSignal): Promise<JapReceiveNotaItem> {
    const { data } = await api.patch<{ success: boolean; data: JapReceiveNotaItem }>(`${PREFIX}/notas/${encodeURIComponent(id)}`, payload, { signal });
    return data.data;
  },

  /** Notas enviadas ao supervisor de um cobrador (admin). */
  async getCobradorNotas(cobradorId: string, signal?: AbortSignal): Promise<JapReceiveNotaItem[]> {
    const { data } = await api.get<{ success: boolean; data: JapReceiveNotaItem[] }>(`${PREFIX}/cobradores/${encodeURIComponent(cobradorId)}/notas`, { signal });
    return data.success ? data.data : [];
  },
};

/** Item do mural de avisos (resposta da API). */
export interface JapReceiveAvisoItem {
  id: string;
  title: string;
  content: string;
  author: string;
  date: string;
  pinned: boolean;
}

/** Item de nota do cobrador (NotasPanel / admin). */
export interface JapReceiveNotaItem {
  id: string;
  data: string;
  horario: string;
  descricao: string;
  status: 'pendente' | 'em_andamento' | 'concluido' | 'enviado';
  usuario: string;
  dataEnvio?: string;
}
