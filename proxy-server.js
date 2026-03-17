/**
 * Proxy único JAPHub - tudo na mesma URL (porta 5175)
 * Roteia: / -> auth (5177), /admin -> sistema_admin (3000), /dashboard -> 5173, etc.
 */
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = 5175;

// Ordem importa: rotas mais específicas primeiro
// API Backend
app.use('/api', createProxyMiddleware({
  target: 'http://localhost:3001',
  changeOrigin: true,
}));

// WebSocket do CRA (sistema_admin) — path /sockjs-node quando acessando pelo proxy
app.use('/sockjs-node', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  ws: true,
}));
// Admin do Sistema (sistema_admin): assets em /admin/static; documento em /admin com rewrite para /
app.use('/admin/static', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  ws: true,
}));
app.use('/admin', createProxyMiddleware({
  target: 'http://localhost:3000',
  changeOrigin: true,
  pathRewrite: { '^/admin': '' },
  ws: true,
}));

// Dashboard (JAPForm Interno) - manter path para evitar loop de redirect (Vite base /dashboard/)
app.use('/dashboard', createProxyMiddleware({
  target: 'http://localhost:5173',
  changeOrigin: true,
  ws: true,
}));

// Submission (JAPForm) - manter path; /submission/icons -> 5174/icons para assets (mapa, etc.)
app.use('/submission/icons', createProxyMiddleware({
  target: 'http://localhost:5174',
  changeOrigin: true,
  pathRewrite: { '^/submission': '' },
}));
app.use('/submission', createProxyMiddleware({
  target: 'http://localhost:5174',
  changeOrigin: true,
  ws: true,
}));

// JAPFinance - manter path
app.use('/japfinance', createProxyMiddleware({
  target: 'http://localhost:5176',
  changeOrigin: true,
  ws: true,
}));

// JAPLog / japfleet - base /japfleet/ em 5178 (igual japfinance)
app.use('/japfleet', createProxyMiddleware({
  target: 'http://localhost:5178',
  changeOrigin: true,
  ws: true,
}));

// JapStation - gestão de projetos (5179, base /japstation/)
app.use('/japstation', createProxyMiddleware({
  target: 'http://localhost:5179',
  changeOrigin: true,
  ws: true,
}));

// Auth-app (login + seletor de apps) - por último para pegar /
app.use('/', createProxyMiddleware({
  target: 'http://localhost:5177',
  changeOrigin: true,
  ws: true,
}));

app.listen(PORT, () => {
  console.log(`\n✅ Proxy JAPHub rodando em http://localhost:${PORT}`);
  console.log('   Login e módulos: use sempre esta URL.\n');
});
