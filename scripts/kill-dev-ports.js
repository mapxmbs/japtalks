#!/usr/bin/env node
/**
 * Liberta portas usadas pelo hub local (admin, API, proxy, Vites — JapFinance / JapStation).
 * macOS/Linux: lsof + kill. No Windows não faz nada (use start-unified.ps1).
 */
const { execSync } = require('child_process');

const ports = [3000, 3001, 5173, 5174, 5175, 5176, 5177, 5178, 5179];

if (process.platform === 'win32') {
  process.exit(0);
}

for (const p of ports) {
  try {
    execSync(`lsof -tiTCP:${p} -sTCP:LISTEN 2>/dev/null | xargs kill -9 2>/dev/null`, {
      stdio: 'ignore',
    });
  } catch (_) {
    /* sem processo na porta */
  }
}
