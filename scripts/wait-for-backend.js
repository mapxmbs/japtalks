/**
 * Aguarda o backend responder em /api/health antes de prosseguir.
 * Usado pelos scripts de dev para garantir que o proxy só sobe quando a API estiver pronta.
 */
const http = require('http');

const MAX_ATTEMPTS = 60;
const INTERVAL_MS = 2000;
const URL = 'http://127.0.0.1:3001/api/health';

let attempts = 0;

function check() {
  attempts++;
  const req = http.get(URL, (res) => {
    if (res.statusCode === 200) {
      console.log('✅ Backend pronto (porta 3001)');
      process.exit(0);
    } else {
      retry();
    }
  });
  req.on('error', retry);
  req.setTimeout(2000, () => { req.destroy(); retry(); });
}

function retry() {
  if (attempts >= MAX_ATTEMPTS) {
    console.error('❌ Backend não respondeu após ' + MAX_ATTEMPTS + ' tentativas');
    process.exit(1);
  }
  setTimeout(check, INTERVAL_MS);
}

console.log('⏳ Aguardando backend na porta 3001...');
check();
