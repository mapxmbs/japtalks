/**
 * Atribui titulos de um cliente fixo para um cobrador fixo (cenario de teste).
 *
 * Uso (uma vez):
 *   npx ts-node scripts/assign-client-titulos-to-user.ts
 *
 * Uso (loop para "pegar" novos titulos criados):
 *   npx ts-node scripts/assign-client-titulos-to-user.ts --watch --interval=15000
 */

import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env['DATABASE_URL'] || process.env['DIRECT_URL'];
if (!databaseUrl) {
  throw new Error('DATABASE_URL ou DIRECT_URL deve estar definido no .env');
}

const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } },
});

const TARGET_USER_ID =
  process.env['TEST_ASSIGN_TARGET_USER_ID'] ?? 'abacecf7-31b3-42e3-8fcf-696616f5a69e';
const TARGET_CLIENT_ID =
  process.env['TEST_ASSIGN_TARGET_CLIENT_ID'] ?? '136cdcad-21cd-4ef5-a6e6-285b6fde5574';

const ACTIVE_STATUS = ['PENDENTE', 'EM_ATENDIMENTO', 'MOVIDO_REVISITA'] as const;

function parseWatchArgs(): { watch: boolean; intervalMs: number; explicitTituloIds: string[] } {
  const args = process.argv.slice(2);
  const watch = args.includes('--watch');
  const intervalArg = args.find((a) => a.startsWith('--interval='));
  const idsArg = args.find((a) => a.startsWith('--tituloIds='));
  const intervalMs = intervalArg ? Number(intervalArg.split('=')[1]) : 15000;
  const explicitTituloIds = idsArg
    ? (idsArg.split('=')[1] ?? '')
        .split(/[,\s.]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    : [];
  return {
    watch,
    intervalMs: Number.isFinite(intervalMs) && intervalMs >= 3000 ? intervalMs : 15000,
    explicitTituloIds,
  };
}

async function assignOnce(explicitTituloIds: string[] = []): Promise<void> {
  const titulos = explicitTituloIds.length > 0
    ? await prisma.japReceiveTitulo.findMany({
        where: { id: { in: explicitTituloIds } },
        select: { id: true },
      })
    : await prisma.japReceiveTitulo.findMany({
        where: {
          clienteId: TARGET_CLIENT_ID,
          saldo: { gt: 0 },
          dataLiquidacao: null,
        },
        select: { id: true },
        orderBy: { createdAt: 'desc' },
      });

  if (titulos.length === 0) {
    if (explicitTituloIds.length > 0) {
      console.log('[assign-test] Nenhum dos tituloIds informados foi encontrado.');
    } else {
      console.log(`[assign-test] Nenhum titulo aberto para o cliente ${TARGET_CLIENT_ID}.`);
    }
    return;
  }

  const tituloIds = titulos.map((t) => t.id);
  const notFound = explicitTituloIds.filter((id) => !tituloIds.includes(id));
  const activeAssignments = await prisma.japReceiveTituloAtribuicao.findMany({
    where: {
      tituloId: { in: tituloIds },
      statusFila: { in: [...ACTIVE_STATUS] },
    },
    select: { id: true, tituloId: true, cobradorId: true, statusFila: true },
  });

  const assignmentByTitulo = new Map(activeAssignments.map((a) => [a.tituloId, a]));
  const toCreate = tituloIds.filter((id) => !assignmentByTitulo.has(id));
  const toUpdate = activeAssignments.filter((a) => a.cobradorId !== TARGET_USER_ID);
  const alreadyOk = activeAssignments.length - toUpdate.length;

  if (toCreate.length > 0) {
    await prisma.japReceiveTituloAtribuicao.createMany({
      data: toCreate.map((tituloId) => ({
        tituloId,
        cobradorId: TARGET_USER_ID,
        origem: 'ADMIN_MANUAL',
        prioridade: 0,
        statusFila: 'PENDENTE',
      })),
    });
  }

  if (toUpdate.length > 0) {
    await prisma.$transaction(
      toUpdate.map((a) =>
        prisma.japReceiveTituloAtribuicao.update({
          where: { id: a.id },
          data: {
            cobradorId: TARGET_USER_ID,
            origem: 'ADMIN_MANUAL',
          },
        })
      )
    );
  }

  console.log(
    `[assign-test] Cliente ${TARGET_CLIENT_ID} -> usuario ${TARGET_USER_ID} | titulos=${tituloIds.length} created=${toCreate.length} updated=${toUpdate.length} alreadyOk=${alreadyOk} notFound=${notFound.length}`
  );
  if (notFound.length > 0) {
    console.log(`[assign-test] IDs não encontrados: ${notFound.join(', ')}`);
  }
}

async function main() {
  const { watch, intervalMs, explicitTituloIds } = parseWatchArgs();

  const user = await prisma.user.findUnique({
    where: { id: TARGET_USER_ID },
    select: { id: true, email: true, name: true },
  });
  if (!user) throw new Error(`Usuario alvo nao encontrado: ${TARGET_USER_ID}`);

  const client = await prisma.japReceiveCliente.findUnique({
    where: { id: TARGET_CLIENT_ID },
    select: { id: true, nome: true, doc: true },
  });
  if (!client) throw new Error(`Cliente alvo nao encontrado: ${TARGET_CLIENT_ID}`);

  console.log(`[assign-test] Usuario alvo: ${user.name ?? '-'} <${user.email ?? '-'}> (${user.id})`);
  console.log(`[assign-test] Cliente alvo: ${client.nome ?? '-'} (${client.id})`);

  await assignOnce(explicitTituloIds);

  if (!watch) return;

  console.log(`[assign-test] Modo watch ativo (intervalo ${intervalMs}ms). Ctrl+C para sair.`);
  setInterval(() => {
    assignOnce(explicitTituloIds).catch((err) => {
      console.error('[assign-test] Falha no ciclo:', err?.message ?? err);
    });
  }, intervalMs);
}

main()
  .catch((e) => {
    console.error('[assign-test] Erro:', e?.message ?? e);
    process.exit(1);
  })
  .finally(async () => {
    // Em modo watch, nao desconectar imediatamente.
    if (!process.argv.includes('--watch')) {
      await prisma.$disconnect();
    }
  });

