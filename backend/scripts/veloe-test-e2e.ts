/**
 * Teste E2E da Integração Veloe contra o ambiente de homologação.
 *
 * Executa operações reais e verifica os dados no banco.
 * Uso: npx tsx backend/scripts/veloe-test-e2e.ts
 */

import { prisma } from '../src/lib/prisma';
import { VeloeIntegration } from '../src/services/vehicle/veloeIntegration';
import { VeloeTokenManager } from '../src/services/vehicle/veloeTokenManager';

// ─── Helpers ───────────────────────────────────────────────────────────────────

const ok  = (msg: string) => console.log(`  \x1b[32m✓\x1b[0m ${msg}`);
const fail = (msg: string) => console.log(`  \x1b[31m✗\x1b[0m ${msg}`);
const info = (msg: string) => console.log(`  \x1b[36mℹ\x1b[0m ${msg}`);
const hr   = (title: string) => console.log(`\n─── ${title} ${'─'.repeat(Math.max(0, 50 - title.length))}`);

function printTable(rows: Record<string, unknown>[]) {
  if (rows.length === 0) return info('(nenhum registro)');
  for (const row of rows.slice(0, 5)) {
    const parts = Object.entries(row)
      .filter(([, v]) => v !== null && v !== undefined)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | ');
    console.log(`    ${parts}`);
  }
  if (rows.length > 5) info(`... e mais ${rows.length - 5} registro(s)`);
}

// ─── Testes ────────────────────────────────────────────────────────────────────

async function testImportVehicles() {
  hr('1. Importar Veículos da Veloe');

  const result = await VeloeIntegration.importVehiclesFromVeloe();
  console.log(`  Status: ${result.status}`);
  console.log(`  ${result.message}`);

  if (result.status === 'success') {
    ok(`${result.linked} veículo(s) vinculado(s), ${result.notFound} não encontrado(s)`);
  } else {
    fail(result.message);
  }

  // Verificar no banco
  const linked = await prisma.vehicle.findMany({
    where: { veloeLinkedAt: { not: null } },
    select: { plate: true, veloeCardStatus: true, veloeCardNumber: true, veloeLinkedAt: true },
    take: 10,
  });

  info(`Veículos com vínculo Veloe no banco: ${linked.length}`);
  printTable(linked.map(v => ({
    placa: v.plate,
    status: v.veloeCardStatus,
    cartao: v.veloeCardNumber,
    vinculado: v.veloeLinkedAt?.toISOString().split('T')[0],
  })));
}

async function testGetCardStatus() {
  hr('2. Consultar Status dos Cartões');

  const result = await VeloeIntegration.getCardStatus();
  console.log(`  Status: ${result.status}`);
  console.log(`  ${result.message}`);

  if (result.status === 'success' && result.cards) {
    ok(`${result.cards.length} cartão(ões) encontrado(s)`);
    printTable(result.cards.map(c => ({
      cartao: c.cardNumber ? '****' + String(c.cardNumber).slice(-4) : '?',
      saldo: `R$ ${c.balance}`,
      limite: `R$ ${c.limit}`,
      status: c.status,
      placa: c.licensePlate ?? '-',
    })));
  } else {
    fail(result.message);
  }

  // Verificar atualização no banco
  const updated = await prisma.vehicle.findMany({
    where: { veloeCardBalance: { not: null } },
    select: { plate: true, veloeCardNumber: true, veloeCardBalance: true, veloeCardStatus: true },
    take: 10,
  });

  info(`Veículos com saldo Veloe no banco: ${updated.length}`);
  printTable(updated.map(v => ({
    placa: v.plate,
    cartao: v.veloeCardNumber,
    saldo: v.veloeCardBalance ? `R$ ${v.veloeCardBalance}` : '-',
    status: v.veloeCardStatus,
  })));
}

async function testSyncFuelEntries() {
  hr('3. Sincronizar Abastecimentos (últimos 30 dias)');

  const now = new Date();
  const fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  // Contar entradas existentes antes
  const beforeCount = await prisma.fuelEntry.count({ where: { source: 'veloe' } });
  info(`FuelEntries Veloe antes da sync: ${beforeCount}`);

  const result = await VeloeIntegration.syncFuelEntries({ fromDate, toDate: now });
  console.log(`  Status: ${result.status}`);
  console.log(`  ${result.message}`);

  if (result.status === 'success') {
    ok(`Criados: ${result.synced} | Negados: ${result.denied} | Ignorados: ${result.skipped}`);
  } else {
    fail(result.message);
  }

  // Contar depois
  const afterCount = await prisma.fuelEntry.count({ where: { source: 'veloe' } });
  info(`FuelEntries Veloe após sync: ${afterCount} (+${afterCount - beforeCount} novos)`);

  // Buscar últimas entradas para verificar qualidade dos dados
  const entries = await prisma.fuelEntry.findMany({
    where: { source: 'veloe' },
    orderBy: { refuelDate: 'desc' },
    take: 5,
    select: {
      refuelDate: true,
      liters: true,
      amount: true,
      fuelType: true,
      gasStationName: true,
      driverName: true,
      veloeStatus: true,
      veloeAuthorization: true,
      odometerKm: true,
      kmTraveled: true,
      pricePerLiter: true,
      costPerKm: true,
      vehicle: { select: { plate: true } },
    },
  });

  if (entries.length > 0) {
    info('Últimos abastecimentos importados:');
    for (const e of entries) {
      console.log(`    ┌ ${e.vehicle.plate} | ${e.refuelDate.toLocaleDateString('pt-BR')} | ${e.veloeStatus}`);
      console.log(`    │ ${e.liters}L de ${e.fuelType ?? '?'} = R$ ${e.amount}`);
      console.log(`    │ Posto: ${e.gasStationName ?? '?'} | Motorista: ${e.driverName ?? '?'}`);
      console.log(`    │ Odômetro: ${e.odometerKm ?? '?'} km | Percorrido: ${e.kmTraveled ?? '?'} km`);
      console.log(`    │ R$/L: ${e.pricePerLiter ?? '?'} | Custo/km: ${e.costPerKm ?? '?'}`);
      console.log(`    └ Auth: ${e.veloeAuthorization}`);
    }

    // Verificar completude dos campos
    const fields = ['fuelType', 'gasStationName', 'driverName', 'odometerKm', 'pricePerLiter'] as const;
    for (const field of fields) {
      const filled = entries.filter(e => e[field] !== null && e[field] !== undefined).length;
      const icon = filled === entries.length ? '\x1b[32m✓\x1b[0m' : filled > 0 ? '\x1b[33m~\x1b[0m' : '\x1b[31m✗\x1b[0m';
      console.log(`    ${icon} Campo ${field}: ${filled}/${entries.length} preenchidos`);
    }
  }

  // Testar idempotência (re-sync não deve duplicar)
  info('Testando idempotência (re-sync)...');
  const result2 = await VeloeIntegration.syncFuelEntries({ fromDate, toDate: now });
  const afterReSync = await prisma.fuelEntry.count({ where: { source: 'veloe' } });

  if (afterReSync === afterCount) {
    ok(`Idempotência OK — re-sync não criou duplicatas (${afterReSync} registros)`);
  } else {
    fail(`Duplicatas detectadas! Antes: ${afterCount}, Depois: ${afterReSync} (+${afterReSync - afterCount})`);
  }
}

async function testLockUnlock() {
  hr('4. Bloqueio/Desbloqueio de Cartão');

  if (!process.argv.includes('--test-lock')) {
    info('PULADO — passe --test-lock para testar bloqueio/desbloqueio');
    info('Exemplo: npx tsx backend/scripts/veloe-test-e2e.ts --test-lock');
    return;
  }

  // Buscar dados do primeiro cartão vinculado
  const card = await prisma.vehicle.findFirst({
    where: { veloeCardNumber: { not: null } },
    select: { plate: true, veloeCardNumber: true },
  });

  if (!card?.veloeCardNumber) {
    fail('Nenhum cartão vinculado encontrado para testar');
    return;
  }

  info(`Testando com cartão ${card.veloeCardNumber} (placa ${card.plate})`);
  info('ATENÇÃO: Isso vai bloquear e desbloquear o cartão!');

  // Para bloqueio, precisamos de base e branch — usar valores do teste de veículos
  // Esses valores vêm da API de veículos, não estão no nosso banco
  fail('Teste de bloqueio requer base/branch da filial — implemente manualmente com os valores corretos');
}

// ─── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║    Teste E2E — Integração Veloe (Homologação)       ║');
  console.log('╚══════════════════════════════════════════════════════╝');

  if (!VeloeTokenManager.isConfigured()) {
    fail('Credenciais Veloe não configuradas no .env');
    process.exit(1);
  }

  ok(`Client ID: ${VeloeTokenManager.clientId.substring(0, 8)}...`);
  ok(`Contrato: ${VeloeTokenManager.contract}`);

  try {
    await testImportVehicles();
    await testGetCardStatus();
    await testSyncFuelEntries();
    await testLockUnlock();

    hr('Resultado Final');
    ok('Todos os testes executados. Verifique os resultados acima.');
  } catch (error: any) {
    fail(`Erro fatal: ${error.message}`);
    console.error(error);
  } finally {
    await prisma.$disconnect();
  }

  console.log('');
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
