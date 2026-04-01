/**
 * Diagnóstico GoTo: valida token OAuth contra Users API e Call Events Report.
 * Ajuda a separar "autorizou OAuth" de "tem direito ao relatório" (muito comum: não é super admin).
 */

import axios from 'axios';
import { logger } from '../../utils/logger';
import { getAccessToken } from './gotoAuthService';

export interface GoToDiagnosticsResult {
  /** true se report-summaries respondeu 2xx */
  reportSummariesOk: boolean;
  gotoAccountKeySet: boolean;
  /** Primeiros/últimos caracteres do key, só para conferência */
  accountKeyPreview?: string;
  usersV1Users: {
    ok: boolean;
    status?: number;
    userCount?: number;
    message?: string;
  };
  reportSummaries: {
    ok: boolean;
    status?: number;
    message?: string;
  };
  /** Lista de account keys do usuário do token (se Admin API responder) */
  adminMe?: {
    ok: boolean;
    status?: number;
    accountKeys?: string[];
    message?: string;
  };
  hints: string[];
}

export async function runGoToDiagnostics(): Promise<GoToDiagnosticsResult> {
  const hints: string[] = [];
  const accountKey = process.env['GOTO_ACCOUNT_KEY']?.trim();
  const token = await getAccessToken();
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  const result: GoToDiagnosticsResult = {
    reportSummariesOk: false,
    gotoAccountKeySet: Boolean(accountKey),
    usersV1Users: { ok: false },
    reportSummaries: { ok: false },
    hints,
  };

  if (accountKey && accountKey.length >= 8) {
    result.accountKeyPreview = `${accountKey.slice(0, 4)}…${accountKey.slice(-4)}`;
  } else {
    hints.push('Configure GOTO_ACCOUNT_KEY no .env (account key da conta GoTo Connect).');
  }

  // 1) Users API — mesmo guia que fala em "super admin"
  try {
    const res = await axios.get('https://api.goto.com/users/v1/users', {
      headers,
      params: accountKey ? { accountKey } : {},
      timeout: 20_000,
      validateStatus: () => true,
    });
    const items = (res.data as { items?: unknown[] })?.items;
    const count = Array.isArray(items) ? items.length : undefined;
    if (res.status >= 200 && res.status < 300) {
      result.usersV1Users = {
        ok: true,
        status: res.status,
        ...(typeof count === 'number' ? { userCount: count } : {}),
      };
    } else {
      result.usersV1Users = {
        ok: false,
        status: res.status,
        message: (res.data as { message?: string })?.message ?? `HTTP ${res.status}`,
      };
      if (res.status === 403) {
        hints.push(
          'users/v1/users retornou 403: o usuário que autorizou o OAuth pode não ser super admin desta conta ou o accountKey não pertence ao token.',
        );
      }
    }
  } catch (e: any) {
    result.usersV1Users = {
      ok: false,
      message: e?.message ?? 'falha de rede',
    };
    logger.warn('[GoTo diagnóstico] users/v1/users', { message: e?.message });
  }

  // 2) Admin REST /me — lista contas do principal do token (pode falhar por escopo)
  try {
    const res = await axios.get('https://api.getgo.com/admin/rest/v1/me', {
      headers,
      timeout: 20_000,
      validateStatus: () => true,
    });
    const accounts = (res.data as { accounts?: Array<{ key: string; name?: string }> })?.accounts;
    const keys = Array.isArray(accounts) ? accounts.map((a) => String(a.key)) : undefined;
    if (res.status >= 200 && res.status < 300 && keys?.length) {
      result.adminMe = { ok: true, status: res.status, accountKeys: keys };
      if (accountKey && !keys.includes(accountKey)) {
        hints.push(
          `GOTO_ACCOUNT_KEY não está na lista de contas do token (${keys.length} conta(s) no token). Use um dos keys retornados em adminMe.accountKeys.`,
        );
      }
    } else {
      result.adminMe = {
        ok: false,
        status: res.status,
        message: (res.data as { message?: string })?.message ?? `HTTP ${res.status}`,
      };
    }
  } catch (e: any) {
    result.adminMe = { ok: false, message: e?.message ?? 'falha de rede' };
  }

  // 3) Call Events Report (janela 1 dia, pageSize 1)
  if (!accountKey) {
    result.reportSummaries = { ok: false, message: 'sem GOTO_ACCOUNT_KEY' };
    hints.push(
      'Call Events Report: no client + GOTO_SCOPE use cr.v1.read, call-events.v1.notifications.manage e call-events.v1.events.read; usuário super admin na conta (guias 09, 15 e 16).',
    );
    return result;
  }

  try {
    const end = new Date();
    const start = new Date(end.getTime() - 86_400_000);
    const res = await axios.get('https://api.goto.com/call-events-report/v1/report-summaries', {
      headers,
      params: {
        accountKey,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        pageSize: '1',
      },
      timeout: 20_000,
      validateStatus: () => true,
    });
    if (res.status >= 200 && res.status < 300) {
      result.reportSummaries = { ok: true, status: res.status };
      result.reportSummariesOk = true;
    } else {
      const msg = (res.data as { message?: string; errorCode?: string })?.message;
      const code = (res.data as { errorCode?: string })?.errorCode;
      result.reportSummaries = {
        ok: false,
        status: res.status,
        message: [code, msg].filter(Boolean).join(' — ') || `HTTP ${res.status}`,
      };
      if (res.status === 403) {
        hints.push(
          'report-summaries 403: mesmo com OAuth OK, a GoTo exige perfil de super admin na conta para Call Events Report (não basta “admin” do painel em alguns casos).',
        );
        hints.push(
          'Confira no developer.goto.com se o OAuth client inclui call-events.v1.notifications.manage e cr.v1.read; refaça /goto/authorize após alterar.',
        );
        hints.push(
          'Se users/v1/users funciona mas report-summaries não: abra ticket com GoTo API — pode haver restrição de produto/plano na conta.',
        );
      }
    }
  } catch (e: any) {
    result.reportSummaries = { ok: false, message: e?.message ?? 'falha de rede' };
  }

  if (!result.reportSummariesOk && result.usersV1Users.ok && hints.length < 4) {
    hints.push(
      'Token válido para listar usuários, mas não para o relatório — alinhe GOTO_ACCOUNT_KEY com uma conta retornada em adminMe (se disponível) e confirme super admin.',
    );
  }

  return result;
}
