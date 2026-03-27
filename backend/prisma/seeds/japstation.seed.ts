import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  JapProjectStatus,
  JapProjectSaude,
  JapMilestoneStatus,
  JapTaskStatus,
  JapPrioridade,
  JapMemberRole,
} from '@prisma/client';

const DEFAULT_PASSWORD = 'japstation123';

export async function seedJapStation(prisma: PrismaClient): Promise<void> {
  console.log('🌱 Seed JapStation: iniciando...');

  // 1. Admin já existe (admin@japura.com.br). Criar 1 Gerente e 2 Membros com especialidades diferentes.
  const admin = await prisma.user.findUnique({ where: { email: 'admin@japura.com.br' } });
  if (!admin) {
    console.warn('⚠️ Seed JapStation: admin@japura.com.br não encontrado. Criando usuários JapStation.');
  }

  const gerente = await prisma.user.upsert({
    where: { email: 'gerente.japstation@japura.com.br' },
    update: {},
    create: {
      email: 'gerente.japstation@japura.com.br',
      name: 'Gerente JapStation',
      role: 'manager',
      department: 'Inovação',
      passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 10),
      isActive: true,
    },
  });

  const membro1 = await prisma.user.upsert({
    where: { email: 'dev.japstation@japura.com.br' },
    update: {},
    create: {
      email: 'dev.japstation@japura.com.br',
      name: 'Dev Backend JapStation',
      role: 'user',
      department: 'TI',
      passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 10),
      isActive: true,
    },
  });

  const membro2 = await prisma.user.upsert({
    where: { email: 'qa.japstation@japura.com.br' },
    update: {},
    create: {
      email: 'qa.japstation@japura.com.br',
      name: 'QA JapStation',
      role: 'user',
      department: 'TI',
      passwordHash: await bcrypt.hash(DEFAULT_PASSWORD, 10),
      isActive: true,
    },
  });

  console.log('✅ Usuários JapStation:', gerente.email, membro1.email, membro2.email);

  const pmId = admin?.id ?? gerente.id;

  // 2. Projeto "JapStation MVP"
  const project = await prisma.japProject.upsert({
    where: { codigoInterno: 'JAPSTATION-MVP-001' },
    update: {},
    create: {
      codigoInterno: 'JAPSTATION-MVP-001',
      nome: 'JapStation MVP',
      descricaoCurta: 'MVP do módulo de gestão de projetos de inovação',
      status: JapProjectStatus.DESENVOLVIMENTO,
      saude: JapProjectSaude.NO_TRILHO,
      prioridade: JapPrioridade.ALTA,
      tags: ['mvp', 'inovação', 'gestão'],
      criteriosSucesso: ['Entregar backlog mínimo', 'Time usando o módulo'],
      pmId,
    },
  });

  console.log('✅ Projeto criado:', project.nome);

  // 3. Membros do projeto (Admin ou Gerente como GERENTE, outros como MEMBRO)
  await prisma.japProjectMember.upsert({
    where: {
      projetoId_userId: { projetoId: project.id, userId: pmId },
    },
    update: { role: JapMemberRole.GERENTE },
    create: {
      projetoId: project.id,
      userId: pmId,
      role: JapMemberRole.GERENTE,
    },
  });
  await prisma.japProjectMember.upsert({
    where: {
      projetoId_userId: { projetoId: project.id, userId: gerente.id },
    },
    update: {},
    create: {
      projetoId: project.id,
      userId: gerente.id,
      role: JapMemberRole.MEMBRO,
    },
  });
  await prisma.japProjectMember.upsert({
    where: {
      projetoId_userId: { projetoId: project.id, userId: membro1.id },
    },
    update: {},
    create: {
      projetoId: project.id,
      userId: membro1.id,
      role: JapMemberRole.MEMBRO,
    },
  });
  await prisma.japProjectMember.upsert({
    where: {
      projetoId_userId: { projetoId: project.id, userId: membro2.id },
    },
    update: {},
    create: {
      projetoId: project.id,
      userId: membro2.id,
      role: JapMemberRole.MEMBRO,
    },
  });

  // 4. Milestones: Configuração (CONCLUIDO), Core (EM_ANDAMENTO), Relatórios (BLOQUEADO)
  const existingMilestones = await prisma.japMilestone.findMany({
    where: { projetoId: project.id },
    orderBy: { ordem: 'asc' },
  });
  let ms1: { id: string };
  let ms2: { id: string };
  let ms3: { id: string };
  if (existingMilestones.length >= 3) {
    [ms1, ms2, ms3] = existingMilestones as [typeof existingMilestones[0], typeof existingMilestones[1], typeof existingMilestones[2]];
  } else {
    ms1 = await prisma.japMilestone.create({
      data: {
        nome: 'Configuração',
        projetoId: project.id,
        ordem: 1,
        status: JapMilestoneStatus.CONCLUIDO,
      },
    });
    ms2 = await prisma.japMilestone.create({
      data: {
        nome: 'Core',
        projetoId: project.id,
        ordem: 2,
        status: JapMilestoneStatus.EM_ANDAMENTO,
      },
    });
    ms3 = await prisma.japMilestone.create({
      data: {
        nome: 'Relatórios',
        projetoId: project.id,
        ordem: 3,
        status: JapMilestoneStatus.BLOQUEADO,
      },
    });
  }
  console.log('✅ Milestones criados: Configuração, Core, Relatórios');

  // 5. Seis tarefas distribuídas nos milestones com status variados
  const t1 = await prisma.japTask.create({
    data: {
      titulo: 'Configurar ambiente e banco',
      projetoId: project.id,
      milestoneId: ms1.id,
      responsavelId: membro1.id,
      status: JapTaskStatus.CONCLUIDA,
      prioridade: JapPrioridade.ALTA,
    },
  });
  const t2 = await prisma.japTask.create({
    data: {
      titulo: 'Definir modelo de permissões',
      projetoId: project.id,
      milestoneId: milestoneConfig.id,
      responsavelId: gerente.id,
      status: JapTaskStatus.CONCLUIDA,
      prioridade: JapPrioridade.MEDIA,
    },
  });
  const t3 = await prisma.japTask.create({
    data: {
      titulo: 'CRUD de projetos',
      projetoId: project.id,
      milestoneId: ms2.id,
      responsavelId: membro1.id,
      status: JapTaskStatus.EM_ANDAMENTO,
      prioridade: JapPrioridade.ALTA,
    },
  });
  const t4 = await prisma.japTask.create({
    data: {
      titulo: 'CRUD de tarefas e marcos',
      projetoId: project.id,
      milestoneId: ms2.id,
      responsavelId: membro1.id,
      status: JapTaskStatus.NAO_INICIADA,
      prioridade: JapPrioridade.ALTA,
    },
  });
  const t5 = await prisma.japTask.create({
    data: {
      titulo: 'Dashboard de relatórios',
      projetoId: project.id,
      milestoneId: ms3.id,
      responsavelId: membro2.id,
      status: JapTaskStatus.BLOQUEADA,
      prioridade: JapPrioridade.MEDIA,
    },
  });
  const t6 = await prisma.japTask.create({
    data: {
      titulo: 'Exportação de dados',
      projetoId: project.id,
      milestoneId: ms3.id,
      responsavelId: membro2.id,
      status: JapTaskStatus.NAO_INICIADA,
      prioridade: JapPrioridade.BAIXA,
    },
  });

  console.log('✅ 6 tarefas criadas');

  // 6. Duas dependências entre tarefas: t4 depende de t3; t6 depende de t5
  await prisma.japTaskDependency.upsert({
    where: {
      taskId_dependeDeId: { taskId: t4.id, dependeDeId: t3.id },
    },
    update: {},
    create: {
      taskId: t4.id,
      dependeDeId: t3.id,
    },
  });
  await prisma.japTaskDependency.upsert({
    where: {
      taskId_dependeDeId: { taskId: t6.id, dependeDeId: t5.id },
    },
    update: {},
    create: {
      taskId: t6.id,
      dependeDeId: t5.id,
    },
  });

  console.log('✅ 2 dependências entre tarefas criadas');
  console.log('🎉 Seed JapStation concluído.');
}
