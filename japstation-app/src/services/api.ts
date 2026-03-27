/**
 * Cliente HTTP para a API JapStation (/api/japstation).
 * Importe e use nos módulos de serviços (ex.: projects.service.ts).
 */
import axios from 'axios';
import { getToken } from '@japhub/shared';

const baseURL =
  typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : '/api';

export const japApi = axios.create({
  baseURL: `${baseURL}/japstation`,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

japApi.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// #region agent log
const _dbg = (msg: string, data: Record<string, unknown>) => fetch('http://127.0.0.1:7773/ingest/de758d4a-329f-432a-814a-c79f616a38f6',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'19b26c'},body:JSON.stringify({sessionId:'19b26c',location:'api.ts',message:msg,data,timestamp:Date.now()})}).catch(()=>{});
// #endregion

japApi.interceptors.response.use(
  (res) => {
    // #region agent log
    _dbg('API_OK',{url:res.config.url,method:res.config.method,status:res.status,dataKeys:res.data?Object.keys(res.data):null,dataSnap:JSON.stringify(res.data).slice(0,500),hypothesisId:'A'});
    // #endregion
    return res;
  },
  (err) => {
    // #region agent log
    _dbg('API_ERR',{url:err.config?.url,method:err.config?.method,status:err.response?.status,errMsg:err.message,respData:JSON.stringify(err.response?.data).slice(0,500),hypothesisId:'A'});
    // #endregion
    if (err.response?.status === 401) {
      // Opcional: redirecionar para login ou renovar token
    }
    return Promise.reject(err);
  }
);
