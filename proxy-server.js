/**
 * Proxy único JAPHub - tudo na mesma URL (porta 5175)
 * Roteia: / -> auth (5177), /admin -> sistema_admin (3000), /dashboard -> 5173, etc.
 * Usa 127.0.0.1 em vez de localhost para evitar problemas de resolução no Windows.
 *
 * maxHeaderSize: SSO via ?auth= (base64 + tokens) pode passar de 16KB — padrão do Node quebra o request.
 */
const http = require('http');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 5175;
const HOST = '127.0.0.1';
/** ~256KB — request-line + query ?auth= com JWT + refresh + user JSON */
const MAX_HTTP_HEADER_SIZE = 262144;

function proxyErrorHandler(serviceName, port, hint) {
  return (err, req, res) => {
    const path = req.url || req.path || '/';
    console.error(`[proxy ${path} -> ${port}]`, err.code || err.message);
    if (!res || typeof res.writeHead !== 'function') {
      if (res && typeof res.end === 'function') res.end();
      return;
    }
    if (res.writableEnded || res.headersSent) return;
    res.writeHead(502, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      `<pre>Proxy 5175: ${serviceName} (localhost:${port}) não está respondendo.\n` +
      (hint ? `${hint}\n` : '') +
      `Verifique se o serviço está rodando.</pre>`
    );
  };
}

// Ordem importa: rotas mais específicas primeiro
// SSO PRIMEIRO: ?auth= na raiz deve ir para /admin (sistema_admin consome), não para auth-app (5177)
app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  const pathNorm = (req.path || '/').replace(/\/$/, '') || '/';
  if (pathNorm !== '/') return next();
  const authQ = req.query.auth;
  if (typeof authQ !== 'string' || !authQ) return next();
  const q = req.originalUrl.indexOf('?');
  const search = q >= 0 ? req.originalUrl.slice(q) : '';
  return res.redirect(302, `/admin${search}`);
});

// API Backend
app.use('/api', createProxyMiddleware({
  target: `http://${HOST}:3001`,
  changeOrigin: true,
}));

// WebSocket do CRA (sistema_admin) — path /sockjs-node quando acessando pelo proxy
app.use('/sockjs-node', createProxyMiddleware({
  target: `http://${HOST}:3000`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('sistema_admin', 3000, ''),
}));
// Admin do Sistema (sistema_admin): assets em /admin/static; documento em /admin com rewrite para /
app.use('/admin/static', createProxyMiddleware({
  target: `http://${HOST}:3000`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('sistema_admin', 3000, ''),
}));
// CRA dev server ignora PUBLIC_URL em dev — assets vêm em /static/ sem prefixo /admin/
app.use('/static', createProxyMiddleware({
  target: `http://${HOST}:3000`,
  changeOrigin: true,
  onError: proxyErrorHandler('sistema_admin', 3000, ''),
}));
app.use('/admin', createProxyMiddleware({
  target: `http://${HOST}:3000`,
  changeOrigin: true,
  pathRewrite: { '^/admin': '' },
  ws: true,
  onError: proxyErrorHandler('Admin do Sistema (sistema_admin)', 3000, 'Certifique-se de que o sistema_admin está rodando na porta 3000.'),
}));

// Dashboard (JAPForm Interno) - manter path para evitar loop de redirect (Vite base /dashboard/)
app.use('/dashboard', createProxyMiddleware({
  target: `http://${HOST}:5173`,
  changeOrigin: true,
  ws: true,
}));

// Submission (JAPForm) — repassar /submission/icons/ intacto: o Vite (5174) só expõe ícones neste path
// (middleware serve-icons-under-base). pathRewrite ^/submission -> /icons quebrava logos, mapa e mask do footer.
app.use('/submission/icons', createProxyMiddleware({
  target: `http://${HOST}:5174`,
  changeOrigin: true,
  onError: proxyErrorHandler('JAPForm (submission-app)', 5174, 'Rode: cd submission-app && npm run dev (porta 5174).'),
}));
app.use('/submission', createProxyMiddleware({
  target: `http://${HOST}:5174`,
  changeOrigin: true,
  ws: true,
  proxyTimeout: 120000,
  onError: proxyErrorHandler('JAPForm (submission-app)', 5174, 'Rode: cd submission-app && npm run dev (porta 5174).'),
}));

// JAPFinance - manter path
app.use('/japfinance', createProxyMiddleware({
  target: `http://${HOST}:5176`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('JAPFinance (japfinance-app)', 5176, 'Certifique-se de que o japfinance-app está rodando na porta 5176.'),
}));

// Vite base exige trailing slash — redirecionar /modulo → /modulo/ para evitar 404
app.use((req, res, next) => {
  const noSlash = ['/japlog', '/japfinance', '/japdaily', '/japtalks', '/japstation', '/dashboard', '/submission'];
  const path = req.path;
  if (noSlash.includes(path)) {
    const q = req.originalUrl.indexOf('?');
    const search = q >= 0 ? req.originalUrl.slice(q) : '';
    return res.redirect(302, path + '/' + search);
  }
  next();
});

// JAPLog (japlog-app) - base /japlog/ em 5178
app.use('/japlog', createProxyMiddleware({
  target: `http://${HOST}:5178`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('JAPLog (japlog-app)', 5178, 'Rode: cd japlog-app && npm run dev'),
}));

// JapDaily — Vite dev (porta 5180) encaminhado pelo gateway 5175 → http://localhost:5175/japdaily/
// Se subir o Vite do JapDaily direto na 5175, não rode o proxy na mesma porta.
app.use('/japdaily', createProxyMiddleware({
  target: `http://${HOST}:5180`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('JapDaily (japdaily-app)', 5180, 'Rode: cd japdaily-app && npm run dev'),
}));

// JapTalks — comunicação interna (5181, base /japtalks/)
app.use('/japtalks', createProxyMiddleware({
  target: `http://${HOST}:5181`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('JapTalks (japtalks-app)', 5181, 'Rode: cd japtalks-app && npm run dev'),
}));

// JapStation - gestão de projetos (5179, base /japstation/)
app.use('/japstation', createProxyMiddleware({
  target: `http://${HOST}:5179`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('JapStation (japstation-app)', 5179, 'Rode: cd japstation-app && npm run dev'),
}));

// Auth-app (login + seletor de apps) - por último para pegar /
app.use('/', createProxyMiddleware({
  target: `http://${HOST}:5177`,
  changeOrigin: true,
  ws: true,
  onError: proxyErrorHandler('auth-app', 5177, 'O auth-app é necessário para login e seletor de módulos.'),
}));

const server = http.createServer({ maxHeaderSize: MAX_HTTP_HEADER_SIZE }, app);
server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Proxy JAPHub na porta ${PORT} (entrada única)`);
  console.log(`   → http://127.0.0.1:${PORT}  ou  http://localhost:${PORT}`);
  console.log('   Login na raiz; JAPFinance em /japfinance/; JAPLog em /japlog/; JapDaily em /japdaily/; JapTalks em /japtalks/; API em /api\n');
});
