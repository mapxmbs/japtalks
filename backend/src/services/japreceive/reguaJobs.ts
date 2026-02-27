/**
 * Jobs da Régua de Cobrança.
 * - Diário: sync SISPRO + recalcular etapas para todos os títulos abertos.
 * - Contínuo: executar ExecucaoEtapa PENDENTE (AUTO → MC, MANUAL → tarefa cobrador, ADMIN → registrar).
 * Ref.: docs/REGUA_COBRANCA.md §6, §7
 */

import { prisma } from '../../lib/prisma';
import { ReguaEngineService } from './reguaEngineService';
import { getMarketingCloudDispatch } from './marketingCloudDispatchService';
import { REGUA_TIPO, getEtapaByCode } from './reguaConstants';
import { decidirCanalAutomatico } from './reguaEngineService';
import { logger } from '../../utils/logger';

const engine = new ReguaEngineService(prisma);

/** Intervalo de vencimento para pull SISPRO: D-7 a D+90 */
function getSisproFiltros(): { dataVencimentoDe: string; dataVencimentoAte: string } {
  const hoje = new Date();
  const de = new Date(hoje);
  de.setDate(de.getDate() - 7);
  const ate = new Date(hoje);
  ate.setDate(ate.getDate() + 90);
  return {
    dataVencimentoDe: de.toISOString().slice(0, 10),
    dataVencimentoAte: ate.toISOString().slice(0, 10),
  };
}

/**
 * Job diário: sync SISPRO + recalcular etapas para todos os títulos abertos.
 * Deve rodar uma vez por dia (ex.: 05:00).
 */
export async function runReguaJobDiario(): Promise<void> {
  const start = Date.now();
  try {
    const filtros = getSisproFiltros();
    const syncResult = await engine.syncFromSispro(filtros);
    const titulosAbertos = await prisma.japReceiveTitulo.findMany({
      where: { status: 'ABERTO' },
      select: { id: true },
    });
    let created = syncResult.created;
    let updated = syncResult.updated;
    for (const t of titulosAbertos) {
      const r = await engine.recalcularEtapasParaTitulo(t.id);
      created += r.created;
      updated += r.updated;
    }
    logger.info('[Regua] Job diário concluído', {
      titulosSispro: syncResult.titulos,
      titulosAbertos: titulosAbertos.length,
      execucoesCreated: created,
      execucoesUpdated: updated,
      durationMs: Date.now() - start,
    });
  } catch (e) {
    logger.error('[Regua] Job diário falhou', { error: (e as Error)?.message, durationMs: Date.now() - start });
  }
}

/**
 * Job contínuo: processar ExecucaoEtapa PENDENTE com dataPrevista <= agora.
 * AUTO → disparo Marketing Cloud; MANUAL → criar TarefaCobrador; ADMIN → apenas registrar.
 * Deve rodar a cada 5–15 min.
 */
export async function runReguaJobContinuo(): Promise<void> {
  const start = Date.now();
  try {
    const pendentes = await engine.listarExecucoesPendentesParaHoje(500);
    const mc = getMarketingCloudDispatch();
    let processados = 0;

    for (const p of pendentes) {
      try {
        const etapa = getEtapaByCode(p.etapaCode);
        if (etapa?.tipo === REGUA_TIPO.ADMIN) {
          await engine.atualizarStatusExecucao(p.id, 'DISPARADO');
          processados++;
          continue;
        }

        if (etapa?.tipo === REGUA_TIPO.AUTO) {
          const titulo = await prisma.japReceiveTitulo.findUnique({
            where: { id: p.tituloId },
            include: { cliente: { include: { contatos: true } } },
          });
          if (!titulo) continue;
          const contato = titulo.cliente?.contatos?.[0];
          const canal = decidirCanalAutomatico(Number(titulo.valor), {
            email: contato?.email ?? null,
            whatsapp: contato?.whatsapp ?? null,
            consent_email: contato?.consentEmail ?? false,
            consent_whatsapp: contato?.consentWhatsapp ?? false,
          });
          if (canal === 'TAREFA_MANUAL') {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
            processados++;
            continue;
          }
          const destinatario = canal === 'WHATSAPP' ? (contato?.whatsapp ?? '') : (contato?.email ?? '');
          if (!destinatario) {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
            processados++;
            continue;
          }
          const exec = await prisma.japReceiveExecucaoEtapa.findUnique({ where: { id: p.id } });
          const idempotencyKey = exec?.idempotencyKey ?? `${p.tituloId}|${p.etapaCode}|${p.versaoRegua}`;
          const payload = {
            tituloId: p.tituloId,
            etapaCode: p.etapaCode,
            idempotencyKey,
            canal,
            destinatario,
            variaveis: {},
          };
          const result = canal === 'WHATSAPP' ? await mc.sendWhatsApp(payload) : await mc.sendEmail(payload);
          if (result.success) {
            await engine.atualizarStatusExecucao(p.id, 'DISPARADO', result.providerMessageId);
          } else {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
          }
          processados++;
          continue;
        }

        if (etapa?.tipo === REGUA_TIPO.MANUAL) {
          const cobradores = await prisma.modulePermission.findMany({
            where: {
              moduleName: 'japfinance',
              canAccessJapReceive: true,
              user: { isActive: true },
            },
            take: 1,
            select: { userId: true },
          });
          const responsavelId = cobradores[0]?.userId;
          if (responsavelId) {
            await engine.criarTarefaCobrador(p.tituloId, p.etapaCode, responsavelId);
          }
          await engine.atualizarStatusExecucao(p.id, 'DISPARADO');
          processados++;
        }
      } catch (err) {
        logger.warn('[Regua] Falha ao processar execução', { execucaoId: p.id, error: (err as Error)?.message });
      }
    }

    if (pendentes.length > 0) {
      logger.info('[Regua] Job contínuo concluído', {
        pendentes: pendentes.length,
        processados,
        durationMs: Date.now() - start,
      });
    }
  } catch (e) {
    logger.error('[Regua] Job contínuo falhou', { error: (e as Error)?.message, durationMs: Date.now() - start });
  }
}
