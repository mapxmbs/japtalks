import axios from 'axios';
import { apiUrl, ensureValidToken, getToken } from '@japhub/shared';

export interface JaptalksApiMessage {
  id: string;
  threadId: string;
  body: string;
  createdAt: string;
  authorName: string;
  isSelf: boolean;
}

async function authHeaders(): Promise<Record<string, string>> {
  let token = getToken();
  if (!token) {
    token = await ensureValidToken();
  }
  if (!token) {
    throw new Error('Sessão inválida');
  }
  return { Authorization: `Bearer ${token}` };
}

export async function fetchJaptalkMessages(threadId: string): Promise<JaptalksApiMessage[]> {
  const res = await axios.get<{ success?: boolean; messages?: JaptalksApiMessage[] }>(
    apiUrl.build(`/japtalks/messages?threadId=${encodeURIComponent(threadId)}`),
    { headers: await authHeaders(), timeout: 15_000 },
  );
  if (res.data?.success !== true || !Array.isArray(res.data.messages)) {
    return [];
  }
  return res.data.messages;
}

export async function postJaptalkMessage(threadId: string, body: string): Promise<JaptalksApiMessage> {
  const res = await axios.post<{ success?: boolean; message?: JaptalksApiMessage }>(
    apiUrl.build('/japtalks/messages'),
    { threadId, body },
    { headers: await authHeaders(), timeout: 15_000 },
  );
  if (res.data?.success !== true || !res.data.message) {
    throw new Error('Resposta inválida do servidor');
  }
  return res.data.message;
}
