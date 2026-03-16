/**
 * Aplica os perfis de cobrador e vínculos usuário→perfil no Supabase.
 * Rode: npx ts-node scripts/seed-cobrador-perfis-sql.ts
 */
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Aplicando perfis e vínculos no banco...');

  // 1) Criar os perfis (se não existirem)
  await prisma.$executeRawUnsafe(`
    INSERT INTO jap_receive_cobrador_perfil (id, codigo, nome, carteira, tipo_responsavel, ativo)
    VALUES
      (gen_random_uuid(), 'APRENDIZ',  'Aprendiz de Cobrança', 'PADRAO',     'PROFILE', true),
      (gen_random_uuid(), 'REBECCA',   'Rebecca',              'PADRAO',     'USER',    true),
      (gen_random_uuid(), 'ANDRE',     'André',                'PADRAO',     'USER',    true),
      (gen_random_uuid(), 'KAMILLA',   'Kamilla',              'CONVENIO',   'USER',    true),
      (gen_random_uuid(), 'JOANNE',    'Joanne',               '50_MAIORES', 'USER',    true)
    ON CONFLICT (codigo) DO NOTHING
  `);
  console.log('  Perfis inseridos ou já existentes.');

  // 2) Vincular usuários aos perfis.
  // APRENDIZ é um perfil compartilhado: ambos os usuários estão vinculados ao mesmo perfil,
  // garantindo que as alterações de um sejam visíveis para o outro via getPerfilScopeUserIds.
  const links: Array<{ codigo: string; userId: string }> = [
    { codigo: 'KAMILLA',  userId: '8a0efa56-ba00-4b12-b474-3662e57da950' },
    { codigo: 'REBECCA',  userId: '8e7db71d-1e57-4c31-8b9f-eab8dde17c20' },
    { codigo: 'ANDRE',    userId: '6b3f8a7d-8b30-4a04-bf90-5f8a82dd4798' },
    { codigo: 'JOANNE',   userId: '628c9649-39ed-467f-85c1-f8dc1c909849' },
    { codigo: 'APRENDIZ', userId: '0c8b5ad9-0a57-482f-bd7b-e4dbe587a9bd' }, // Aprendiz 1
    { codigo: 'APRENDIZ', userId: 'a17d8d7d-74f4-46e1-ae1c-818a3d8d32a6' }, // Aprendiz 2 — mesmo perfil compartilhado
  ];

  for (const { codigo, userId } of links) {
    const escapedCodigo = codigo.replace(/'/g, "''");
    await prisma.$executeRawUnsafe(`
      INSERT INTO jap_receive_cobrador_perfil_usuario (id, perfil_id, user_id, ativo)
      SELECT gen_random_uuid(), p.id, '${userId}'::uuid, true
      FROM jap_receive_cobrador_perfil p WHERE p.codigo = '${escapedCodigo}'
      ON CONFLICT (perfil_id, user_id) DO NOTHING
    `);
    console.log(`  ${codigo} -> ${userId}`);
  }

  console.log('Concluído.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
