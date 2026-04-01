/**
 * Jobs da Régua de Cobrança.
 * - Diário: sync SISPRO + recalcular etapas para todos os títulos abertos.
 * - Contínuo: executar ExecucaoEtapa PENDENTE (AUTO → MC, MANUAL → tarefa cobrador, ADMIN → registrar).
 * Ref.: docs/REGUA_COBRANCA.md §6, §7
 */

import { prisma } from '../../lib/prisma';
import { ReguaEngineService, calcularDiasRelativos } from './reguaEngineService';
import { getMarketingCloudDispatch } from './marketingCloudDispatchService';
import { REGUA_TIPO, getEtapaByCode } from './reguaConstants';
import { decidirCanalAutomatico } from './reguaEngineService';
import { logger } from '../../utils/logger';
import { getSerasaService } from './serasaService';

const engine = new ReguaEngineService(prisma);

function getCorteSoluti(): Date | null {
  const raw = process.env['JAPRECEIVE_CORTE_SOLUTI']?.trim();
  if (!raw) return null;

  const parsed = new Date(raw);
  if (!Number.isFinite(parsed.getTime())) {
    logger.warn('[Regua] JAPRECEIVE_CORTE_SOLUTI invalido; corte SOLUTI desabilitado', {
      rawValue: raw,
    });
    return null;
  }

  return parsed;
}

const CORTE_SOLUTI = getCorteSoluti();

function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Intervalo de vencimento para pull SISPRO: D-7 a D+5 (automação). */
function getSisproFiltros(): { dataVencimentoDe: string; dataVencimentoAte: string } {
  const hoje = new Date();
  const de = new Date(hoje);
  de.setDate(de.getDate() - 7);
  const ate = new Date(hoje);
  ate.setDate(ate.getDate() + 5);
  return {
    dataVencimentoDe: de.toISOString().slice(0, 10),
    dataVencimentoAte: ate.toISOString().slice(0, 10),
  };
}

function isConvenio(titulo: { tipoDocumento?: string | null; situacaoCobranca?: string | null }): boolean {
  const situacao = normalizarNomeParaMatch(titulo.situacaoCobranca ?? '');
  if (situacao.startsWith('CONVEN')) return true;
  const tipo = normalizarNomeParaMatch(titulo.tipoDocumento ?? '');
  return tipo.startsWith('CONVEN');
}

function getPrioridadeByEtapa(etapaCode: string): number {
  if (etapaCode === 'D+75') return 3;
  if (etapaCode === 'D+27' || etapaCode === 'D+47') return 2;
  return 1;
}

/** Lista fixa dos 50 maiores clientes (fonte: clientes maiores.pdf). Mapeia para JOANNE. */
const NOMES_50_MAIORES_RAW: ReadonlyArray<string> = [
  'DRIVE AUTO CENTER COMERCIO DE PNEUS LTDA',
  'ADUKARGO TRANSPORTES LOGISTICA E SERV.ARMAZ.GER. LTDA',
  'ARMAC LOCACAO, LOGISTICA E SERVICOS S.A.',
  'ATACADAO DISTRIBUICAO COMERCIO E INDUSTRIA LTDA',
  'AUTO ONIBUS LIDER LTDA',
  'AVB MINERACAO LTDA.',
  'BENCHIMOL IRMAO E CIA LTDA',
  'ENTEC - MAQUINAS E EQUIPAMENTOS LTDA',
  'BURITIS COMERCIO DE PNEUS LTDA EPP',
  'BV PNEUS COMERCIO LTDA ME',
  'CAPITAL DO CAFE TRANSPORTE COLETIVO DE PASSAGEIROS LTDA',
  'CATTANI SA TRANSPORTES E TURISMO',
  'CHIBATAO NAVEGACAO E COMERCIO LTDA',
  'COEMA CONSTRUTORA LTDA',
  'CONSTRUFORT CONSTRUCAO E PAVIMENTACAO LTDA',
  'CONSTRUTORA APIA S/A',
  'CONSTRUTORA ETAM LTDA',
  'COOP. DE TRANSPORTES DE RONDONIA - CTR',
  'DECAR COMERCIO E IMPORTACAO DE AUTO PECAS LTDA',
  'ECOPOSTOS LUBRIFICANTES E PNEUS LTDA',
  'EXPRESSO TRANSAMAZONICA LTDA',
  'F PELEGRINELLI EIRELI',
  'FACCIO ALIMENTOS LTDA',
  'FAST & AGILE SERVICOS DE TRANSPORTE DE CARGAS E LOGISTICA LTDA',
  'FIDENS CONSTRUCOES S/A.',
  'FOX PNEUS LTDA',
  'GBIM IMP. EXP. E COMERCIALIZACAO DE ACESSORIOS P/ VEICULOS LTDA-ME',
  'HL SERVICOS DE ALINHAMENTO E BALANCEAMENTO DE VEIC',
  'IMARAL PNEUS E PECAS LTDA',
  'INTEGRACAO TRANSPORTES LTDA',
  'ITALUX LUBRIFICANTES E ACUMULADORES LTDA',
  'KAELE LTDA- ME',
  'L G ALIMENTOS DO BRASIL LTDA',
  'L B CONSTRUCOES LTDA',
  'LETS RENT A CAR S/A',
  'MINERACAO PARAGOMINAS S.A.',
  'MINERACAO TABOCA S/A',
  'MOTO HONDA DA AMAZONIA LTDA',
  'PARENTE ANDRADE LTDA',
  'PAU RAINHA GERACAO E COMERCIO DE ENERGIA SPE S/A',
  'PIONEIRO COMBUSTIVEIS LTDA',
  'POLIMIX CONCRETO LTDA',
  'RIGON & CIA',
  'SOCIEDADE FOGAS LTDA',
  'SOLIMOES TRANSPORTES DE PASSAGEIROS E CARGAS LTDA',
  'SUPERMERCADO DB LTDA',
  'TEMA TRANSPORTES ESPECIAIS DE MANAUS LTDA',
  'TODOBRASIL TRANSPORTES LTDA',
  'U E M MINERACAO E CONSTRUCAO S/A',
  'UM MINERACAO E CONSTRUCAO S A',
  'VIACAO SAO PEDRO LTDA',
  'VILHENORTE COMERCIO DE PNEUS E TRANSPORTADORA LTDA',
];
/** Nomes pré-normalizados para comparação (sem acentos, uppercase, espaços simples). */
const NOMES_50_MAIORES: ReadonlyArray<string> = NOMES_50_MAIORES_RAW.map(normalizarNomeParaMatch);

function normalizarNomeParaMatch(nome: string): string {
  return (nome ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[Ç]/g, 'C')
    .replace(/[ÃÂÁÀ]/g, 'A')
    .replace(/[ÊÉÈ]/g, 'E')
    .replace(/[ÎÍÌ]/g, 'I')
    .replace(/[ÔÕÓÒ]/g, 'O')
    .replace(/[ÛÚÙ]/g, 'U');
}

type PerfilCobrador = 'APRENDIZ' | 'APRENDIZ2' | 'REBECCA' | 'ANDRE' | 'KAMILLA' | 'JOANNE';
const PERFIS_CARTEIRA: ReadonlyArray<PerfilCobrador> = ['APRENDIZ', 'APRENDIZ2', 'REBECCA', 'ANDRE', 'KAMILLA', 'JOANNE'];

function hasWholePhrase(haystack: string, needle: string): boolean {
  return ` ${haystack} `.includes(` ${needle} `);
}

function isSpecificEnoughForPhraseMatch(value: string): boolean {
  const tokens = value.split(' ').filter((token) => token.length >= 3);
  return tokens.length >= 2 || value.replace(/\s+/g, '').length >= 12;
}

/**
 * Quando existir 2º aprendiz (APRENDIZ2), volte a dividir com hash do clienteId.
 * Por enquanto só há um aprendiz → tudo fica em APRENDIZ (Felipe).
 */
function splitAprendiz(_clienteId: string): 'APRENDIZ' | 'APRENDIZ2' {
  return 'APRENDIZ';
}

/** Verifica se o cliente é um dos 50 maiores (lista fixa no código). */
function isCliente50Maiores(clienteNome: string | null | undefined): boolean {
  if (!clienteNome?.trim()) return false;
  const norm = normalizarNomeParaMatch(clienteNome);
  return NOMES_50_MAIORES.some(
    (n) =>
      n === norm ||
      (isSpecificEnoughForPhraseMatch(n) && hasWholePhrase(norm, n)) ||
      (isSpecificEnoughForPhraseMatch(norm) && hasWholePhrase(n, norm))
  );
}

async function getPerfilByTituloEtapa(
  titulo: {
    id: string;
    clienteId: string;
    tipoDocumento?: string | null;
    situacaoCobranca?: string | null;
    vencimento: Date;
    doc?: string | null;
    cliente?: { doc?: string | null; nome?: string | null } | null;
  },
  etapa: { code: string; diaOffset: number }
): Promise<PerfilCobrador | null> {
  // SOLUTI não entra em fila interna.
  if (CORTE_SOLUTI && new Date(titulo.vencimento) <= CORTE_SOLUTI) return null;

  const is50Maiores = isCliente50Maiores(titulo.cliente?.nome);
  // 50 Maiores: apenas etapas MANUAIS (D+10 em diante) → JOANNE.
  // Etapas AUTO (D-7, D-3, D0, D+1, D+5) continuam indo para o Marketing Cloud.
  if (is50Maiores && etapa.diaOffset >= 10) return 'JOANNE';

  // Convênio: apenas etapas MANUAIS (D+10 em diante) → KAMILLA.
  if (isConvenio(titulo) && etapa.diaOffset >= 10) return 'KAMILLA';

  // Carteira padrão por etapa — aprendiz único: APRENDIZ (ver splitAprendiz).
  if (['D+10', 'D+15', 'D+20'].includes(etapa.code)) return splitAprendiz(titulo.clienteId);
  if (['D+27', 'D+33', 'D+40'].includes(etapa.code)) return 'REBECCA';
  if (['D+47', 'D+60', 'D+75', 'D+90'].includes(etapa.code)) return 'ANDRE';
  return null;
}

const PERFIL_EMAIL_MAP: Record<PerfilCobrador, string> = {
  APRENDIZ: 'felipe.cbr@japura.com.br',
  APRENDIZ2: 'aprendiz2@japura.com.br',
  REBECCA: 'rebeca.cbr@japura.com.br',
  ANDRE: 'andre.adm@japura.com.br',
  KAMILLA: 'kamilla.crt@japura.com.br',
  JOANNE: 'joane.cbr@japura.com.br',
};

const PERFIL_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutos
const perfilUserCache = new Map<string, { userId: string | null; expiresAt: number }>();

async function resolveResponsavelUserIdByPerfil(
  perfilCodigo: PerfilCobrador
): Promise<string | null> {
  const cached = perfilUserCache.get(perfilCodigo);
  if (cached !== undefined && cached.expiresAt > Date.now()) return cached.userId;

  // 1) Prioridade: perfil cadastrado na tabela jap_receive_cobrador_perfil_usuario
  const perfil = await prisma.japReceiveCobradorPerfil.findFirst({
    where: { codigo: perfilCodigo, ativo: true },
    select: {
      usuarios: {
        where: { ativo: true },
        select: { userId: true },
        take: 1,
      },
    },
  });
  const userIdViaPerfil = perfil?.usuarios?.[0]?.userId ?? null;
  if (userIdViaPerfil) {
    perfilUserCache.set(perfilCodigo, { userId: userIdViaPerfil, expiresAt: Date.now() + PERFIL_CACHE_TTL_MS });
    return userIdViaPerfil;
  }

  // 2) Fallback: busca por email (compatibilidade com sistemas sem perfil cadastrado)
  const email = PERFIL_EMAIL_MAP[perfilCodigo];
  if (!email) {
    perfilUserCache.set(perfilCodigo, { userId: null, expiresAt: Date.now() + PERFIL_CACHE_TTL_MS });
    return null;
  }
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), isActive: true },
    select: { id: true },
  });
  const userId = user?.id ?? null;
  perfilUserCache.set(perfilCodigo, { userId, expiresAt: Date.now() + PERFIL_CACHE_TTL_MS });
  return userId;
}

async function ensureAtribuicaoEResponsavel(
  tituloId: string,
  etapaCode: string,
  responsavelId: string
): Promise<void> {
  const active = await prisma.japReceiveTituloAtribuicao.findFirst({
    where: { tituloId, statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] } },
    select: { id: true },
  });
  if (!active) {
    await prisma.japReceiveTituloAtribuicao.create({
      data: {
        tituloId,
        cobradorId: responsavelId,
        origem: 'REGUA',
        prioridade: getPrioridadeByEtapa(etapaCode),
        statusFila: 'PENDENTE',
        statusCobranca: 'EM_ANDAMENTO',
      },
    });
  }
  const existingTask = await prisma.japReceiveTarefaCobrador.findFirst({
    where: { tituloId, etapaCode, responsavelId, status: 'PENDENTE' },
    select: { id: true },
  });
  if (!existingTask) {
    await engine.criarTarefaCobrador(tituloId, etapaCode, responsavelId);
  }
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
      where: { saldo: { gt: 0 } },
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
    const dispatch = getMarketingCloudDispatch();
    let processados = 0;

    for (const p of pendentes) {
      try {
        const etapa = getEtapaByCode(p.etapaCode);
        if (etapa?.tipo === REGUA_TIPO.ADMIN) {
          // D+30: envia para Serasa e inicia hibernação.
          if (p.etapaCode === 'D+30') {
            try {
              await getSerasaService().incluirSpc(p.tituloId);
            } catch (error) {
              await engine.atualizarStatusExecucao(p.id, 'FALHOU');
              logger.warn('[Regua] Falha ao enviar título para Serasa no D+30', {
                tituloId: p.tituloId,
                execucaoId: p.id,
                error: (error as Error)?.message,
              });
              processados++;
              continue;
            }
          }
          // D+48: marca negativação efetiva no estado da régua.
          if (p.etapaCode === 'D+48') {
            await prisma.japReceiveTituloReguaEstado.upsert({
              where: { tituloId: p.tituloId },
              create: {
                tituloId: p.tituloId,
                statusRegua: 'NEGATIVADO_SERASA',
                etapaAtualCodigo: 'D+48',
                dataUltimaExecucao: new Date(),
              },
              update: {
                statusRegua: 'NEGATIVADO_SERASA',
                etapaAtualCodigo: 'D+48',
                dataUltimaExecucao: new Date(),
              },
            });
          }
          await engine.atualizarStatusExecucao(p.id, 'DISPARADO');
          processados++;
          continue;
        }

        const titulo = await prisma.japReceiveTitulo.findUnique({
          where: { id: p.tituloId },
          include: { cliente: { include: { contatos: true } } },
        });
        if (!titulo) continue;
        if (CORTE_SOLUTI && new Date(titulo.vencimento) <= CORTE_SOLUTI) {
          // SOLUTI: título fora da fila interna.
          await engine.atualizarStatusExecucao(p.id, 'CANCELADO');
          processados++;
          continue;
        }

        const perfilTarget = etapa ? await getPerfilByTituloEtapa(titulo, etapa) : null;
        if (perfilTarget) {
          const responsavelId = await resolveResponsavelUserIdByPerfil(perfilTarget);
          if (responsavelId) {
            await ensureAtribuicaoEResponsavel(p.tituloId, p.etapaCode, responsavelId);
            await engine.atualizarStatusExecucao(p.id, 'DISPARADO');
          } else {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
            logger.warn('[Regua] Perfil sem responsável ativo', { perfilTarget, tituloId: p.tituloId, etapaCode: p.etapaCode });
          }
          processados++;
          continue;
        }

        if (etapa?.tipo === REGUA_TIPO.AUTO) {
          const contato = titulo.cliente?.contatos?.[0];
          const canal = decidirCanalAutomatico(Number(titulo.valor), {
            email: contato?.email ?? titulo.email ?? null,
            whatsapp: contato?.whatsapp ?? null,
            consent_email: contato?.consentEmail ?? false,
            consent_whatsapp: contato?.consentWhatsapp ?? false,
          });
          if (canal === 'TAREFA_MANUAL') {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
            processados++;
            continue;
          }
          if (canal === 'WHATSAPP') {
            logger.warn('[Regua] WhatsApp bloqueado na Fase 1, forçando EMAIL', { tituloId: p.tituloId, etapaCode: p.etapaCode });
          }
          const destinatario = contato?.email ?? titulo.email ?? '';
          if (!destinatario) {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
            processados++;
            continue;
          }
          const exec = await prisma.japReceiveExecucaoEtapa.findUnique({ where: { id: p.id } });
          const idempotencyKey = exec?.idempotencyKey ?? `${p.tituloId}|${p.etapaCode}|${p.versaoRegua}`;

          const diasAtraso = calcularDiasRelativos(new Date(titulo.vencimento));
          const vencDate = new Date(titulo.vencimento);
          const variaveis: Record<string, string> = {
            nome: titulo.cliente?.nome ?? titulo.razaoSocial ?? '--',
            valor: formatCurrencyBRL(Number(titulo.valor)),
            vencimento: `${String(vencDate.getDate()).padStart(2, '0')}/${String(vencDate.getMonth() + 1).padStart(2, '0')}/${vencDate.getFullYear()}`,
            diasAtraso: String(Math.abs(diasAtraso)),
            numeroTitulo: titulo.numeroDocumento ?? titulo.externalId ?? '--',
            nomeEmpresa: titulo.nomeEmpresa ?? titulo.estabelecimento ?? '--',
            linkPagamento: '',
          };

          const payload = {
            tituloId: p.tituloId,
            etapaCode: p.etapaCode,
            idempotencyKey,
            canal: 'EMAIL' as const,
            destinatario,
            variaveis,
          };
          const result = await dispatch.sendEmail(payload);
          if (result.success) {
            await engine.atualizarStatusExecucao(p.id, 'DISPARADO', result.providerMessageId);
          } else {
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
          }
          processados++;
          continue;
        }

        if (etapa?.tipo === REGUA_TIPO.MANUAL) {
          // Etapa manual sem perfil resolvido explicitamente: fallback para primeiro cobrador ativo.
          const fallback = await prisma.modulePermission.findFirst({
            where: {
              moduleName: 'japreceive',
              canAccessJapReceive: true,
              user: { isActive: true },
            },
            orderBy: { createdAt: 'asc' },
            select: { userId: true },
          });
          if (fallback?.userId) {
            logger.warn('[Regua] Etapa manual sem perfil, usando fallback', { tituloId: p.tituloId, etapaCode: p.etapaCode, fallbackUserId: fallback.userId });
            await ensureAtribuicaoEResponsavel(p.tituloId, p.etapaCode, fallback.userId);
            await engine.atualizarStatusExecucao(p.id, 'DISPARADO');
          } else {
            logger.warn('[Regua] Etapa manual sem perfil e sem fallback', { tituloId: p.tituloId, etapaCode: p.etapaCode });
            await engine.atualizarStatusExecucao(p.id, 'FALHOU');
          }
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

/** Retorna segunda 00:00 e domingo 23:59:59 da semana anterior (seg–dom). */
function getSemanaAnteriorSegundaDomingo(referencia: Date): { segunda: Date; domingo: Date } {
  const d = new Date(referencia);
  d.setHours(0, 0, 0, 0);
  const dia = d.getDay(); // 0 dom .. 6 sáb
  // Volta até a segunda-feira mais recente, depois pega a semana anterior completa
  const diasAtéSegundaAtual = dia === 0 ? 6 : dia - 1;
  const segundaAtual = new Date(d);
  segundaAtual.setDate(d.getDate() - diasAtéSegundaAtual);
  const domingo = new Date(segundaAtual);
  domingo.setDate(segundaAtual.getDate() - 1);
  domingo.setHours(23, 59, 59, 999);
  const segunda = new Date(domingo);
  segunda.setDate(domingo.getDate() - 6);
  segunda.setHours(0, 0, 0, 0);
  return { segunda, domingo };
}

/** Retorna segunda 00:00 da semana atual (seg–dom). */
function getSegundaAtual(referencia: Date): Date {
  const d = new Date(referencia);
  d.setHours(0, 0, 0, 0);
  const dia = d.getDay(); // 0 dom .. 6 sáb
  const diasAteSegundaAtual = dia === 0 ? 6 : dia - 1;
  const segundaAtual = new Date(d);
  segundaAtual.setDate(d.getDate() - diasAteSegundaAtual);
  segundaAtual.setHours(0, 0, 0, 0);
  return segundaAtual;
}

/** Primeira etapa manual da régua (D+10) para entrada na carteira semanal. */
const ETAPA_CARTEIRA_SEMANAL = { code: 'D+10', diaOffset: 10 };

/**
 * Job carteira semanal: todo domingo prepara a semana seguinte.
 * - Move pendências da carteira semanal anterior para revisita.
 * - Junta os títulos que venceram na semana passada (seg–dom)
 * e cria atribuições para a semana seguinte, conforme a regra do PDF (50 Maiores → Joanne,
 * Convênio → Kamilla, padrão por etapa → Aprendiz/Rebecca/André).
 * Deve rodar todo domingo (ex.: 06:00) para a segunda já abrir com carteira/revisitas atualizadas.
 */
export interface RunReguaCarteiraSemanalResult {
  semanaAtualInicio: string;
  semanaVencimentoDe: string;
  semanaVencimentoAte: string;
  movidosRevisita: number;
  titulosEncontrados: number;
  atribuidos: number;
  ignorados: number;
  durationMs: number;
}

export async function runReguaCarteiraSemanal(): Promise<RunReguaCarteiraSemanalResult> {
  const start = Date.now();
  const hoje = new Date();
  try {
    const segundaAtual = getSegundaAtual(hoje);
    const { segunda, domingo } = getSemanaAnteriorSegundaDomingo(hoje);

    // 1) Virada da carteira: tudo que ficou pendente/em atendimento até a semana passada
    // vai para revisita, preservando o mesmo cobrador.
    const moveToRevisita = await prisma.japReceiveTituloAtribuicao.updateMany({
      where: {
        origem: 'CARTEIRA_SEMANAL',
        statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO'] },
        dataAtribuicao: { lt: segundaAtual },
        titulo: {
          ...(CORTE_SOLUTI ? { vencimento: { gt: CORTE_SOLUTI } } : {}),
          dataLiquidacao: null,
          saldo: { gt: 0 },
        },
      },
      data: {
        statusFila: 'MOVIDO_REVISITA',
      },
    });

    const responsavelByPerfil = new Map<PerfilCobrador, string | null>();
    await Promise.all(
      PERFIS_CARTEIRA.map(async (perfil) => {
        const userId = await resolveResponsavelUserIdByPerfil(perfil);
        responsavelByPerfil.set(perfil, userId);
      })
    );

    let titulosEncontrados = 0;
    let atribuidos = 0;
    let ignorados = 0;

    const batchSizeRaw = Number(process.env['JAPRECEIVE_CARTEIRA_BATCH_SIZE'] ?? 4000);
    const batchSize = Number.isInteger(batchSizeRaw) && batchSizeRaw >= 500 && batchSizeRaw <= 20000
      ? batchSizeRaw
      : 4000;

    let cursorId: string | undefined;
    while (true) {
      const titulos = await prisma.japReceiveTitulo.findMany({
        where: {
          // Carteira semanal: tudo que venceu na semana anterior (seg–dom) e ainda está em aberto.
          vencimento: {
            gte: segunda,
            lte: domingo,
            ...(CORTE_SOLUTI ? { gt: CORTE_SOLUTI } : {}),
          },
          dataLiquidacao: null,
          saldo: { gt: 0 },
        },
        orderBy: { id: 'asc' },
        take: batchSize,
        ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
        include: {
          cliente: { select: { doc: true, nome: true } },
        },
      });

      if (titulos.length === 0) break;
      titulosEncontrados += titulos.length;
      cursorId = titulos[titulos.length - 1]?.id;

      const tituloIds = titulos.map((t) => t.id);
      const existing = await prisma.japReceiveTituloAtribuicao.findMany({
        where: {
          tituloId: { in: tituloIds },
          statusFila: { in: ['PENDENTE', 'EM_ATENDIMENTO', 'MOVIDO_REVISITA'] },
        },
        select: { tituloId: true },
      });
      const existingSet = new Set(existing.map((e) => e.tituloId));

      const toCreate: Array<{
        tituloId: string;
        cobradorId: string;
        origem: string;
        prioridade: number;
        statusFila: string;
        statusCobranca: string;
      }> = [];

      for (const titulo of titulos) {
        if (existingSet.has(titulo.id)) {
          ignorados++;
          continue;
        }

        const perfil = await getPerfilByTituloEtapa(titulo, ETAPA_CARTEIRA_SEMANAL);
        if (!perfil) {
          ignorados++;
          continue;
        }

        const responsavelId = responsavelByPerfil.get(perfil) ?? null;
        if (!responsavelId) {
          ignorados++;
          continue;
        }

        toCreate.push({
          tituloId: titulo.id,
          cobradorId: responsavelId,
          origem: 'CARTEIRA_SEMANAL',
          prioridade: getPrioridadeByEtapa(ETAPA_CARTEIRA_SEMANAL.code),
          statusFila: 'PENDENTE',
          statusCobranca: 'EM_ANDAMENTO',
        });
      }

      if (toCreate.length > 0) {
        await prisma.japReceiveTituloAtribuicao.createMany({ data: toCreate });
        atribuidos += toCreate.length;
      }
    }

    const summary: RunReguaCarteiraSemanalResult = {
      semanaAtualInicio: segundaAtual.toISOString().slice(0, 10),
      semanaVencimentoDe: segunda.toISOString().slice(0, 10),
      semanaVencimentoAte: domingo.toISOString().slice(0, 10),
      movidosRevisita: moveToRevisita.count,
      titulosEncontrados,
      atribuidos,
      ignorados,
      durationMs: Date.now() - start,
    };
    logger.info('[Regua] Carteira semanal concluída', summary);
    return summary;
  } catch (e) {
    logger.error('[Regua] Carteira semanal falhou', { error: (e as Error)?.message, durationMs: Date.now() - start });
    throw e;
  }
}
