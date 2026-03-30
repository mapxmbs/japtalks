/**
 * Mata processos nas portas de desenvolvimento antes de iniciar.
 */
const { execSync } = require('child_process');

const PORTS = [3001, 5175, 5176, 5177, 5178, 5179];

for (const port of PORTS) {
  try {
    const pids = execSync(`lsof -ti :${port} 2>/dev/null`, { encoding: 'utf-8' }).trim();
    if (pids) {
      pids.split('\n').forEach((pid) => {
        try { process.kill(Number(pid), 'SIGKILL'); } catch (_) {}
      });
      console.log(`Porta ${port}: processos encerrados`);
    }
  } catch (_) {}
}

console.log('Portas de dev limpas.');
