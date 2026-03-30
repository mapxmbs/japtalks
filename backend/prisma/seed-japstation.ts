/**
 * Seed JapStation: dados fictícios para visualização (projetos, tarefas, marcos, atividade, notificações).
 * Garante acesso ao app para admin e usuário de teste.
 * Reexecutável: remove projetos com codigo_interno JAP-DEMO-* (e logs/notificações ligados) antes de inserir.
 * Rodar: npm run db:seed:japstation (na pasta backend; seed principal antes)
 */
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const databaseUrl = process.env['DIRECT_URL'] || process.env['DATABASE_URL'];
if (!databaseUrl) {
  throw new Error('Defina DATABASE_URL ou DIRECT_URL no .env (Supabase: DIRECT_URL para seed/migrations).');
}

const prisma = new PrismaClient({
  datasources: {
    db: { url: databaseUrl },
  },
});

/** Remove demo anterior para o seed ser idempotente (FKs em activity_log / notification sem cascade no projeto). */
async function removeDemoJapProjects() {
  const demos = await prisma.japProject.findMany({
    where: { codigoInterno: { startsWith: 'JAP-DEMO-' } },
    select: { id: true },
  });
  const ids = demos.map((p) => p.id);
  if (ids.length === 0) return;
  await prisma.japActivityLog.deleteMany({ where: { projetoId: { in: ids } } });
  await prisma.japNotification.deleteMany({ where: { projetoId: { in: ids } } });
  await prisma.japProject.deleteMany({ where: { id: { in: ids } } });
  console.log('🧹 Removidos', ids.length, 'projeto(s) demo anterior(es).');
}

async function main() {
  console.log('🌱 Seed JapStation: dados fictícios...');
  await removeDemoJapProjects();

  const admin = await prisma.user.findUnique({ where: { email: 'admin@japura.com.br' } });
  const teste = await prisma.user.findUnique({ where: { email: 'teste@japura.com.br' } });

  if (!admin) {
    console.warn('⚠️ Usuário admin@japura.com.br não encontrado. Rode o seed principal primeiro.');
    return;
  }

  // Acesso ao app JapStation (admin já passa por role === 'admin', mas deixamos registro para consistência)
  await prisma.appAccess.upsert({
    where: { userId_appName: { userId: admin.id, appName: 'japstation' } },
    update: { hasAccess: true },
    create: { userId: admin.id, appName: 'japstation', hasAccess: true },
  });
  if (teste) {
    await prisma.appAccess.upsert({
      where: { userId_appName: { userId: teste.id, appName: 'japstation' } },
      update: { hasAccess: true },
      create: { userId: teste.id, appName: 'japstation', hasAccess: true },
    });
  }
  console.log('✅ Acesso JapStation garantido para admin e teste.');

  const now = new Date();
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + 7);
  const lastWeek = new Date(now);
  lastWeek.setDate(lastWeek.getDate() - 7);
  const past = new Date(now);
  past.setDate(past.getDate() - 3);

  // Projeto 1: em andamento, no trilho
  const p1 = await prisma.japProject.upsert({
    where: { codigoInterno: 'JAP-DEMO-01' },
    update: {},
    create: {
      codigoInterno: 'JAP-DEMO-01',
      nome: 'Portal do Cliente v2',
      descricaoCurta: 'Redesign do portal e área logada',
      status: 'DESENVOLVIMENTO',
      saude: 'NO_TRILHO',
      dataInicio: lastWeek,
      dataTerminoPlanejada: nextWeek,
      pmId: admin.id,
      tags: [],
      criteriosSucesso: [],
    },
  });

  // Projeto 2: em risco / atrasado
  const p2 = await prisma.japProject.upsert({
    where: { codigoInterno: 'JAP-DEMO-02' },
    update: {},
    create: {
      codigoInterno: 'JAP-DEMO-02',
      nome: 'API de Pagamentos',
      descricaoCurta: 'Integração com gateway e conciliação',
      status: 'DESENVOLVIMENTO',
      saude: 'EM_RISCO',
      dataInicio: lastWeek,
      dataTerminoPlanejada: past,
      prazoHard: past,
      pmId: admin.id,
      tags: [],
      criteriosSucesso: [],
    },
  });

  // Projeto 3
  const p3 = await prisma.japProject.upsert({
    where: { codigoInterno: 'JAP-DEMO-03' },
    update: {},
    create: {
      codigoInterno: 'JAP-DEMO-03',
      nome: 'App Mobile Inovação',
      descricaoCurta: 'App nativo iOS/Android',
      status: 'DESENVOLVIMENTO',
      saude: 'ATENCAO',
      dataInicio: now,
      dataTerminoPlanejada: nextWeek,
      pmId: admin.id,
      tags: [],
      criteriosSucesso: [],
    },
  });

  console.log('✅ Projetos criados:', p1.nome, p2.nome, p3.nome);

  // Membros nos projetos
  const membersToCreate = [
    { projetoId: p1.id, userId: admin.id, role: 'GERENTE' as const },
    ...(teste ? [{ projetoId: p1.id, userId: teste.id, role: 'MEMBRO' as const }] : []),
    { projetoId: p2.id, userId: admin.id, role: 'GERENTE' as const },
    { projetoId: p3.id, userId: admin.id, role: 'GERENTE' as const },
  ];
  for (const m of membersToCreate) {
    await prisma.japProjectMember.upsert({
      where: { projetoId_userId: { projetoId: m.projetoId, userId: m.userId } },
      update: {},
      create: m,
    });
  }

  // Marcos do projeto 1
  const m1_1 = await prisma.japMilestone.create({
    data: {
      nome: 'Discovery e UX',
      projetoId: p1.id,
      ordem: 1,
      dataInicio: lastWeek,
      dataFim: now,
      status: 'CONCLUIDO',
    },
  });
  const m1_2 = await prisma.japMilestone.create({
    data: {
      nome: 'Desenvolvimento Backend',
      projetoId: p1.id,
      ordem: 2,
      dataInicio: now,
      dataFim: nextWeek,
      status: 'EM_ANDAMENTO',
    },
  });
  const m2_1 = await prisma.japMilestone.create({
    data: {
      nome: 'Especificação API',
      projetoId: p2.id,
      ordem: 1,
      dataFim: nextWeek,
      status: 'EM_ANDAMENTO',
    },
  });

  // Tarefas
  const tasksData = [
    { titulo: 'Wireframes alta fidelidade', projetoId: p1.id, milestoneId: m1_1.id, status: 'CONCLUIDA' as const, responsavelId: admin.id, prazo: now, estimativaHoras: 16, horasRealizadas: 14 },
    { titulo: 'Testes de usabilidade', projetoId: p1.id, milestoneId: m1_1.id, status: 'CONCLUIDA' as const, responsavelId: admin.id, prazo: now, estimativaHoras: 8, horasRealizadas: 8 },
    { titulo: 'Endpoint de login', projetoId: p1.id, milestoneId: m1_2.id, status: 'EM_ANDAMENTO' as const, responsavelId: admin.id, prazo: nextWeek, estimativaHoras: 12 },
    { titulo: 'Endpoint de perfil', projetoId: p1.id, milestoneId: m1_2.id, status: 'NAO_INICIADA' as const, responsavelId: teste?.id ?? admin.id, prazo: nextWeek, estimativaHoras: 8 },
    { titulo: 'Documentação OpenAPI', projetoId: p2.id, milestoneId: m2_1.id, status: 'EM_ANDAMENTO' as const, responsavelId: admin.id, prazo: past, estimativaHoras: 20 },
    { titulo: 'Integração gateway', projetoId: p2.id, milestoneId: m2_1.id, status: 'NAO_INICIADA' as const, responsavelId: admin.id, prazo: nextWeek, estimativaHoras: 40 },
    { titulo: 'Design system mobile', projetoId: p3.id, milestoneId: null, status: 'NAO_INICIADA' as const, responsavelId: admin.id, prazo: nextWeek, estimativaHoras: 24 },
  ];
  const createdTasks: { id: string; projetoId: string; titulo: string; criadoEm: Date; responsavelId: string | null }[] = [];
  for (const t of tasksData) {
    const task = await prisma.japTask.create({
      data: {
        ...t,
        tags: [],
        descricao: null,
      },
    });
    createdTasks.push({ id: task.id, projetoId: task.projetoId, titulo: task.titulo, criadoEm: task.criadoEm, responsavelId: task.responsavelId });
  }
  console.log('✅ Tarefas e marcos criados.');

  const t0 = createdTasks[0];
  const t2 = createdTasks[2];
  const t3 = createdTasks[3];
  const t4 = createdTasks[4];
  const t5 = createdTasks[5];
  // Activity log (feed)
  const logEntries = [
    { tipoAcao: 'Criação', refTipo: 'project', refId: p1.id, projetoId: p1.id, autorId: admin.id, criadoEm: new Date(Date.now() - 3600000) },
    ...(t0 ? [{ tipoAcao: 'Alteração de status' as const, refTipo: 'task' as const, refId: t0.id, projetoId: p1.id, autorId: admin.id, criadoEm: new Date(Date.now() - 1800000) }] : []),
    ...(t3 ? [{ tipoAcao: 'Atribuição' as const, refTipo: 'task' as const, refId: t3.id, projetoId: p1.id, autorId: admin.id, criadoEm: new Date(Date.now() - 600000) }] : []),
    { tipoAcao: 'Conclusão', refTipo: 'milestone', refId: m1_1.id, projetoId: p1.id, autorId: admin.id, criadoEm: new Date(Date.now() - 900000) },
    ...(t2 ? [{ tipoAcao: 'Comentário' as const, refTipo: 'task' as const, refId: t2.id, projetoId: p1.id, autorId: admin.id, criadoEm: new Date() }] : []),
  ];
  for (const e of logEntries) {
    await prisma.japActivityLog.create({
      data: e,
    });
  }
  console.log('✅ Feed de atividade criado.');

  // Notificações
  const notifData = [
    ...(t3 ? [{ userId: admin.id, tipo: 'atribuicao' as const, conteudo: 'Você foi atribuído à tarefa "Endpoint de perfil" no projeto Portal do Cliente v2.', referenciaId: t3.id, referenciaTipo: 'task' as const, projetoId: p1.id, lida: false }] : []),
    ...(t4 ? [{ userId: admin.id, tipo: 'atraso' as const, conteudo: 'A tarefa "Documentação OpenAPI" está com prazo vencido.', referenciaId: t4.id, referenciaTipo: 'task' as const, projetoId: p2.id, lida: false }] : []),
    { userId: admin.id, tipo: 'marco' as const, conteudo: 'O marco "Discovery e UX" foi concluído no projeto Portal do Cliente v2.', referenciaId: m1_1.id, referenciaTipo: 'milestone' as const, projetoId: p1.id, lida: true },
    ...(t5 ? [{ userId: admin.id, tipo: 'tarefa' as const, conteudo: 'Nova tarefa "Integração gateway" criada no projeto API de Pagamentos.', referenciaId: t5.id, referenciaTipo: 'task' as const, projetoId: p2.id, lida: false }] : []),
  ];
  for (const n of notifData) {
    await prisma.japNotification.create({
      data: n,
    });
  }
  if (teste && t3) {
    await prisma.japNotification.create({
      data: {
        userId: teste.id,
        tipo: 'atribuicao',
        conteudo: 'Você foi atribuído à tarefa "Endpoint de perfil" no projeto Portal do Cliente v2.',
        referenciaId: t3.id,
        referenciaTipo: 'task',
        projetoId: p1.id,
        lida: false,
      },
    });
  }
  console.log('✅ Notificações criadas.');

  console.log('🎉 Seed JapStation concluído. Faça login como admin@japura.com.br / admin123 para ver os dados.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
