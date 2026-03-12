/**
 * Proxy para mesma origem (porta 3000):
 * - /api -> backend (3001)
 * - /dashboard-app -> dev server do dashboard (5173)
 */
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: process.env.REACT_APP_API_PROXY_TARGET || 'http://localhost:3001',
      changeOrigin: true,
    })
  );
  app.use(
    '/dashboard-app',
    createProxyMiddleware({
      target: 'http://localhost:5173',
      changeOrigin: true,
      ws: true,
    })
  );
};
