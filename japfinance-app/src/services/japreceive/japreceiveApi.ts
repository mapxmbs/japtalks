import axios, { AxiosHeaders, AxiosInstance } from 'axios';
import {
  APP_CONFIG,
  getToken,
  redirectTo,
  clearAuth,
} from '@japhub/shared';
import type { JapReceiveConfigResponse } from './types';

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

/**
 * Histórico mescla DB + GoTo (report-summaries costuma levar 15–30s).
 * APP_CONFIG.API_TIMEOUT é 10s no shared — a instância inteira do JAPReceive precisa de teto maior.
 */
const HISTORICO_TIMEOUT_MS = 90_000;
const JAPRECEIVE_AXIOS_TIMEOUT_MS = Math.max(
  typeof APP_CONFIG.API_TIMEOUT === 'number' ? APP_CONFIG.API_TIMEOUT : 15_000,
  60_000
);

const api: AxiosInstance = axios.create({
  ...(getBaseURL() && { baseURL: getBaseURL() }),
  timeout: JAPRECEIVE_AXIOS_TIMEOUT_MS,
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

/** Prefixo das rotas JAPReceive no backend (evita /api/api quando baseURL já termina com /api). */
const PREFIX = (() => {
  const base = getBaseURL();
  if (base && /\/api\/?$/.test(base)) return '/japreceive';
  return '/api/japreceive';
})();

export const japreceiveApi = {
  /** Configuração do módulo (features, integrações ativas) */
  async getConfig(signal?: AbortSignal): Promise<JapReceiveConfigResponse> {
    const { data } = await api.get<JapReceiveConfigResponse>(`${PREFIX}/config`, { signal });
    return data;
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
    params?: { cobradorId?: string; fonte?: 'todos' | 'goto' | 'interno' },
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveHistoricoItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.cobradorId) searchParams.set('cobradorId', params.cobradorId);
    if (params?.fonte) searchParams.set('fonte', params.fonte);
    const qs = searchParams.toString();
    const res = await api.get<{ success?: boolean; data?: import('./types').JapReceiveHistoricoItem[] }>(
      `${PREFIX}/historicos${qs ? `?${qs}` : ''}`,
      { signal, timeout: HISTORICO_TIMEOUT_MS }
    );
    const data = res.data;
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Detalhes do histórico por título (dados + timeline de interações). */
  async getHistoricoDetalhe(
    tituloId: string,
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveHistoricoDetalhe | null> {
    const res = await api.get<{ success?: boolean; data?: import('./types').JapReceiveHistoricoDetalhe }>(
      `${PREFIX}/historicos/${encodeURIComponent(tituloId)}/detalhes`,
      { signal, timeout: HISTORICO_TIMEOUT_MS }
    );
    const data = res.data;
    return data?.success && data.data ? data.data : null;
  },

  /** Histórico de ligações só da linha GoTo do usuário logado (filtro por lineId no mapa). */
  async getMeGoToHistorico(
    limit = 150,
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveGoToCallEvent[]> {
    const cap = Math.min(200, Math.max(1, limit));
    const res = await api.get<{
      success?: boolean;
      data?: import('./types').JapReceiveGoToCallEvent[];
    }>(`${PREFIX}/me/goto-historico?limit=${cap}`, { signal, timeout: HISTORICO_TIMEOUT_MS });
    const body = res.data;
    return body?.success && Array.isArray(body.data) ? body.data : [];
  },

  /** Salva evolução da cobrança do título (cobrador). */
  async postHistoricoCobranca(
    payload: import('./types').JapReceiveSalvarHistoricoPayload,
    signal?: AbortSignal
  ): Promise<void> {
    await api.post(`${PREFIX}/cobrancas/historico`, payload, { signal });
  },

  /** Click-to-call (GoTo): inicia ligação para o título. Body: { tituloId }. */
  async postCall(tituloId: string, signal?: AbortSignal): Promise<import('./types').JapReceiveCallResponse> {
    const { data } = await api.post<import('./types').JapReceiveCallResponse>(`${PREFIX}/actions/call`, { tituloId }, { signal });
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

  /** Solute / CobCloud: empresas com token configurado (só admin JAPReceive). */
  async getSoluteClients(signal?: AbortSignal): Promise<import('./types').SoluteClientOption[]> {
    const { data } = await api.get<{ success: boolean; data?: import('./types').SoluteClientOption[] }>(
      `${PREFIX}/admin/solute/clients`,
      { signal }
    );
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  /** Solute: uma página de títulos. */
  async getSoluteTitulos(
    params: { client: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<import('./types').SoluteListPage | null> {
    const sp = new URLSearchParams();
    sp.set('client', params.client);
    if (params.page != null) sp.set('page', String(params.page));
    if (params.limit != null) sp.set('limit', String(params.limit));
    const { data } = await api.get<{ success: boolean; data?: import('./types').SoluteListPage }>(
      `${PREFIX}/admin/solute/titulos?${sp}`,
      { signal }
    );
    return data.success && data.data ? data.data : null;
  },

  async getSoluteDevedores(
    params: { client: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<import('./types').SoluteListPage | null> {
    const sp = new URLSearchParams();
    sp.set('client', params.client);
    if (params.page != null) sp.set('page', String(params.page));
    if (params.limit != null) sp.set('limit', String(params.limit));
    const { data } = await api.get<{ success: boolean; data?: import('./types').SoluteListPage }>(
      `${PREFIX}/admin/solute/devedores?${sp}`,
      { signal }
    );
    return data.success && data.data ? data.data : null;
  },

  async getSoluteOcorrencias(
    params: { client: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<import('./types').SoluteListPage | null> {
    const sp = new URLSearchParams();
    sp.set('client', params.client);
    if (params.page != null) sp.set('page', String(params.page));
    if (params.limit != null) sp.set('limit', String(params.limit));
    const { data } = await api.get<{ success: boolean; data?: import('./types').SoluteListPage }>(
      `${PREFIX}/admin/solute/ocorrencias?${sp}`,
      { signal }
    );
    return data.success && data.data ? data.data : null;
  },

  async getSoluteDevolucoes(
    params: { client: string; page?: number; limit?: number },
    signal?: AbortSignal
  ): Promise<import('./types').SoluteListPage | null> {
    const sp = new URLSearchParams();
    sp.set('client', params.client);
    if (params.page != null) sp.set('page', String(params.page));
    if (params.limit != null) sp.set('limit', String(params.limit));
    const { data } = await api.get<{ success: boolean; data?: import('./types').SoluteListPage }>(
      `${PREFIX}/admin/solute/devolucoes?${sp}`,
      { signal }
    );
    return data.success && data.data ? data.data : null;
  },

  async createConciliacao(
    payload: {
      empresa: 'JAPURA' | 'MSM';
      semanaInicio: string;
      semanaFim: string;
      arquivoBancarioNome: string;
      arquivoSistemaNome: string;
      arquivoBancarioFile?: File;
      arquivoSistemaFile?: File;
    },
    signal?: AbortSignal
  ): Promise<JapReceiveConciliacaoItem> {
    const form = new FormData();
    form.append('empresa', payload.empresa);
    form.append('semanaInicio', payload.semanaInicio);
    form.append('semanaFim', payload.semanaFim);
    form.append('arquivoBancarioNome', payload.arquivoBancarioNome);
    form.append('arquivoSistemaNome', payload.arquivoSistemaNome);
    if (payload.arquivoBancarioFile) form.append('arquivoBancario', payload.arquivoBancarioFile);
    if (payload.arquivoSistemaFile) form.append('arquivoSistema', payload.arquivoSistemaFile);
    try {
      const { data } = await api.post<{ success: boolean; data: JapReceiveConciliacaoItem }>(`${PREFIX}/conciliacao`, form, { signal });
      return data.data;
    } catch {
      // Fallback: alguns proxies/dev setups têm problema com multipart; tenta JSON.
      const { data } = await api.post<{ success: boolean; data: JapReceiveConciliacaoItem }>(
        `${PREFIX}/conciliacao`,
        {
          empresa: payload.empresa,
          semanaInicio: payload.semanaInicio,
          semanaFim: payload.semanaFim,
          arquivoBancarioNome: payload.arquivoBancarioNome,
          arquivoSistemaNome: payload.arquivoSistemaNome,
        },
        { signal }
      );
      return data.data;
    }
  },

  async getConciliacaoHistorico(
    empresa?: 'JAPURA' | 'MSM',
    signal?: AbortSignal
  ): Promise<JapReceiveConciliacaoItem[]> {
    const qs = empresa ? `?empresa=${encodeURIComponent(empresa)}` : '';
    const { data } = await api.get<{ success: boolean; data?: JapReceiveConciliacaoItem[] }>(`${PREFIX}/conciliacao/historico${qs}`, { signal });
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  async getConciliacaoById(id: string, signal?: AbortSignal): Promise<JapReceiveConciliacaoItem | null> {
    const { data } = await api.get<{ success: boolean; data?: JapReceiveConciliacaoItem }>(
      `${PREFIX}/conciliacao/${encodeURIComponent(id)}`,
      { signal }
    );
    return data.success && data.data ? data.data : null;
  },

  async getConciliacaoLancamentos(
    id: string,
    params?: {
      banco?: string;
      status?: 'TODOS' | 'PENDENTE' | 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE';
      n8nStatus?: 'TODOS' | 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';
      valor?: number;
      texto?: string;
      dataDe?: string;
      dataAte?: string;
      tipo?: 'ENTRADA' | 'SAIDA' | 'AMBOS';
    },
    signal?: AbortSignal
  ): Promise<JapReceiveConciliacaoLancamento[]> {
    const sp = new URLSearchParams();
    if (params?.banco) sp.set('banco', params.banco);
    if (params?.status) sp.set('status', params.status);
    if (params?.n8nStatus) sp.set('n8nStatus', params.n8nStatus);
    if (params?.valor != null) sp.set('valor', String(params.valor));
    if (params?.texto) sp.set('texto', params.texto);
    if (params?.dataDe) sp.set('dataDe', params.dataDe);
    if (params?.dataAte) sp.set('dataAte', params.dataAte);
    if (params?.tipo) sp.set('tipo', params.tipo);
    const { data } = await api.get<{ success: boolean; data?: JapReceiveConciliacaoLancamento[] }>(
      `${PREFIX}/conciliacao/${encodeURIComponent(id)}/lancamentos${sp.toString() ? `?${sp.toString()}` : ''}`,
      { signal }
    );
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  async marcarConciliacaoLancamentos(
    id: string,
    payload: { ids: string[]; statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE'; observacao?: string },
    signal?: AbortSignal
  ): Promise<JapReceiveConciliacaoItem> {
    const { data } = await api.patch<{ success: boolean; data: JapReceiveConciliacaoItem }>(
      `${PREFIX}/conciliacao/${encodeURIComponent(id)}/lancamentos/marcar`,
      payload,
      { signal }
    );
    return data.data;
  },

  async finalizarConciliacao(id: string, signal?: AbortSignal): Promise<JapReceiveConciliacaoItem> {
    const { data } = await api.post<{ success: boolean; data: JapReceiveConciliacaoItem }>(
      `${PREFIX}/conciliacao/${encodeURIComponent(id)}/finalizar`,
      {},
      { signal }
    );
    return data.data;
  },

  async getCrossBancoSugestoes(
    id: string,
    params: { valor: number; data?: string; bancoAtual?: string },
    signal?: AbortSignal
  ): Promise<Array<{ bancoNomeAba: string; dataBanco: string; historicoBanco: string }>> {
    const sp = new URLSearchParams();
    sp.set('valor', String(params.valor));
    if (params.data) sp.set('data', params.data);
    if (params.bancoAtual) sp.set('bancoAtual', params.bancoAtual);
    const { data } = await api.get<{ success: boolean; data?: Array<{ bancoNomeAba: string; dataBanco: string; historicoBanco: string }> }>(
      `${PREFIX}/conciliacao/${encodeURIComponent(id)}/cross-banco?${sp.toString()}`,
      { signal }
    );
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  async getContasConciliacao(empresa?: 'JAPURA' | 'MSM', signal?: AbortSignal): Promise<Array<{ empresa: 'JAPURA' | 'MSM'; nomeAba: string; codigoSistema: string; schemaParser: string }>> {
    const qs = empresa ? `?empresa=${encodeURIComponent(empresa)}` : '';
    const { data } = await api.get<{ success: boolean; data?: Array<{ empresa: 'JAPURA' | 'MSM'; nomeAba: string; codigoSistema: string; schemaParser: string }> }>(
      `${PREFIX}/contas${qs}`,
      { signal }
    );
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  async getRegrasConciliacao(signal?: AbortSignal): Promise<Array<{ id: string; empresa?: 'JAPURA' | 'MSM'; padrao: string; classificacao: string; ativa: boolean }>> {
    const { data } = await api.get<{ success: boolean; data?: Array<{ id: string; empresa?: 'JAPURA' | 'MSM'; padrao: string; classificacao: string; ativa: boolean }> }>(`${PREFIX}/regras`, { signal });
    return data.success && Array.isArray(data.data) ? data.data : [];
  },

  async postRegraConciliacao(
    payload: { empresa?: 'JAPURA' | 'MSM'; padrao: string; classificacao: string },
    signal?: AbortSignal
  ): Promise<{ id: string; empresa?: 'JAPURA' | 'MSM'; padrao: string; classificacao: string; ativa: boolean }> {
    const { data } = await api.post<{ success: boolean; data: { id: string; empresa?: 'JAPURA' | 'MSM'; padrao: string; classificacao: string; ativa: boolean } }>(
      `${PREFIX}/regras`,
      payload,
      { signal }
    );
    return data.data;
  },

  /** Dados pré-computados dos gráficos do dashboard (aging, recuperação, promessas). */
  async getDashboardCharts(signal?: AbortSignal): Promise<import('./types').JapReceiveDashboardCharts | null> {
    const { data } = await api.get<{ success: boolean; data: import('./types').JapReceiveDashboardCharts }>(`${PREFIX}/dashboard/charts`, { signal });
    return data.success ? data.data : null;
  },

  async getSerasaTitulos(
    params?: { status?: 'hibernacao' | 'negativado' | 'todos'; clienteNome?: string; doc?: string },
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveSerasaTituloItem[]> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.set('status', params.status);
    if (params?.clienteNome) searchParams.set('clienteNome', params.clienteNome);
    if (params?.doc) searchParams.set('doc', params.doc);
    const qs = searchParams.toString();
    const { data } = await api.get<{ success?: boolean; data?: import('./types').JapReceiveSerasaTituloItem[] }>(
      `${PREFIX}/serasa/titulos${qs ? `?${qs}` : ''}`,
      { signal }
    );
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  async postSerasaIncluir(tituloId: string, signal?: AbortSignal): Promise<{ sucesso: string; tituloId: string }> {
    const { data } = await api.post<{ success: boolean; data: { sucesso: string; tituloId: string } }>(
      `${PREFIX}/serasa/incluir`,
      { tituloId },
      { signal }
    );
    return data.data;
  },

  async postSerasaExcluir(
    tituloId: string,
    motivoExclusaoId?: number,
    signal?: AbortSignal
  ): Promise<{ sucesso: string; tituloId: string }> {
    const { data } = await api.post<{ success: boolean; data: { sucesso: string; tituloId: string } }>(
      `${PREFIX}/serasa/excluir`,
      { tituloId, ...(motivoExclusaoId ? { motivoExclusaoId } : {}) },
      { signal }
    );
    return data.data;
  },

  async getSerasaConsulta(
    documento: string,
    tipoPessoa?: 'F' | 'J',
    codigoProduto?: string,
    signal?: AbortSignal
  ): Promise<import('./types').JapReceiveSerasaResultadoConsulta | null> {
    const searchParams = new URLSearchParams();
    if (tipoPessoa) searchParams.set('tipoPessoa', tipoPessoa);
    if (codigoProduto) searchParams.set('codigoProduto', codigoProduto);
    const qs = searchParams.toString();
    const { data } = await api.get<{ success?: boolean; data?: import('./types').JapReceiveSerasaResultadoConsulta }>(
      `${PREFIX}/serasa/consulta/${encodeURIComponent(documento)}${qs ? `?${qs}` : ''}`,
      { signal }
    );
    return data?.success && data.data ? data.data : null;
  },

  async getSerasaNaturezas(signal?: AbortSignal): Promise<import('./types').JapReceiveSerasaNatureza[]> {
    const { data } = await api.get<{ success?: boolean; data?: import('./types').JapReceiveSerasaNatureza[] }>(
      `${PREFIX}/serasa/naturezas`,
      { signal }
    );
    return data?.success && Array.isArray(data.data) ? data.data : [];
  },

  async getSerasaMotivosExclusao(signal?: AbortSignal): Promise<import('./types').JapReceiveSerasaMotivoExclusao[]> {
    const { data } = await api.get<{ success?: boolean; data?: import('./types').JapReceiveSerasaMotivoExclusao[] }>(
      `${PREFIX}/serasa/motivos-exclusao`,
      { signal }
    );
    return data?.success && Array.isArray(data.data) ? data.data : [];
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

export interface JapReceiveConciliacaoResumo {
  totalLancamentos: number;
  confirmados: number;
  estornos: number;
  divergentes: number;
  pendentes: number;
}

export interface JapReceiveConciliacaoLancamento {
  id: string;
  bancoNomeAba: string;
  statusAuto: 'AUTO_CONFIRMADO' | 'PENDENTE' | 'DIVERGENTE_SUGERIDO';
  statusUsuario: 'CONFIRMADO' | 'ESTORNO' | 'DIVERGENTE' | null;
  n8nStatus?: 'CONCILIADO_SOMA' | 'CONCILIADO_EXATO' | 'DIVERGENTE_BANCO' | 'NAO_ENCONTRADO_NO_SISTEMA' | 'DIVERGENTE_SISTEMA';
  dataBanco: string;
  historicoBanco: string;
  entradaBancoCentavos: number;
  saidaBancoCentavos: number;
  historicoSistema: string | null;
  tipoMatch: 'EXATO' | 'SOMA' | 'FUZZY' | 'NENHUM';
  sugestao: string | null;
  classificacaoAuto: string | null;
}

export interface JapReceiveConciliacaoItem {
  id: string;
  empresa: 'JAPURA' | 'MSM';
  semanaInicio: string;
  semanaFim: string;
  status: 'PROCESSANDO' | 'EM_VALIDACAO' | 'FINALIZADO';
  arquivoBancarioNome: string;
  arquivoSistemaNome: string;
  criadoEm: string;
  finalizadoEm: string | null;
  pdfUrl: string | null;
  resumo: JapReceiveConciliacaoResumo;
}
