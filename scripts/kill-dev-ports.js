#!/usr/bin/env node
/**
 * Liberta portas usadas pelo hub local (admin, API, proxy, Vites — JapFinance / JapStation).
 * macOS/Linux: lsof + kill. No Windows não faz nada (use start-unified.ps1).
 */
const { execSync } = require('child_process');

const ports = [3000, 3001, 5173, 5174, 5175, 5176, 5177, 5178, 5179, 5180, 5181];

if (process.platform === 'win32') {
  process.exit(0);
}

for (const port of ports) {
  try {
    const pids = execSync(`lsof -ti :${port} 2>/dev/null`, { encoding: 'utf-8' }).trim();
    if (pids) {
      pids.split('\n').forEach((pid) => {
        try {
          process.kill(Number(pid), 'SIGKILL');
        } catch (_) {}
      });
    }
  } catch (_) {
    /* sem processo na porta */
  }
}

console.log('Portas de dev limpas.');
