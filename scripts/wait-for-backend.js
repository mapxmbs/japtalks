#!/usr/bin/env node
/**
 * Espera o backend responder em /api/health antes de subir o proxy (evita 502 na raiz).
 * Uso: node scripts/wait-for-backend.js [url] [timeoutSegundos]
 */
const http = require('http');

const urlStr = process.argv[2] || 'http://127.0.0.1:3001/api/health';
const maxSec = Math.max(5, Number(process.argv[3]) || 120);
const start = Date.now();

function ping() {
  const u = new URL(urlStr);
  const opts = {
    hostname: u.hostname,
    port: u.port || (u.protocol === 'https:' ? 443 : 80),
    path: u.pathname + u.search,
    method: 'GET',
    timeout: 2500,
  };

  const req = http.request(opts, (res) => {
    res.resume();
    if (res.statusCode === 200) {
      console.log(`[wait-for-backend] OK em ${urlStr} (${Math.round((Date.now() - start) / 1000)}s)`);
      process.exit(0);
      return;
    }
    scheduleRetry(`HTTP ${res.statusCode}`);
  });

  req.on('error', (e) => scheduleRetry(e.code || e.message));
  req.on('timeout', () => {
    req.destroy();
    scheduleRetry('timeout');
  });
  req.end();
}

function scheduleRetry(reason) {
  const elapsed = (Date.now() - start) / 1000;
  if (elapsed > maxSec) {
    console.error(`[wait-for-backend] Timeout ${maxSec}s — ${urlStr} (${reason})`);
    console.error('Suba o backend: cd backend && npm run dev');
    process.exit(1);
  }
  setTimeout(ping, 600);
}

console.log(`[wait-for-backend] Aguardando ${urlStr} (até ${maxSec}s)...`);
ping();
