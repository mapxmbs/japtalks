/**
 * Seed dos perfis de cobrança (APRENDIZ compartilhado, REBECCA, ANDRE, KAMILLA, JOANNE)
 * e vínculo com os usuários por e-mail.
 * APRENDIZ é um perfil compartilhado: aprendiz@japura.com.br e aprendiz2@japura.com.br
 * estão vinculados ao mesmo perfil, garantindo visibilidade mútua das atribuições.
 * Rode: npx ts-node prisma/seed-cobrador-perfis.ts
 */
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const dbUrl = process.env['DIRECT_URL'] || process.env['DATABASE_URL'];
if (!dbUrl) {
  throw new Error('Defina DIRECT_URL ou DATABASE_URL no .env para rodar o seed-cobrador-perfis');
}

const prisma = new PrismaClient({
  datasources: {
    db: { url: dbUrl },
  },
});

// Perfil APRENDIZ é compartilhado: múltiplos usuários vinculados ao mesmo perfil.
// Ambos veem as mesmas atribuições via getPerfilScopeUserIds.
const PERFIS: Array<{
  codigo: 'APRENDIZ' | 'REBECCA' | 'ANDRE' | 'KAMILLA' | 'JOANNE';
  nome: string;
  carteira: string;
  emails: string[]; // suporta múltiplos usuários por perfil
}> = [
  { codigo: 'APRENDIZ', nome: 'Aprendiz de Cobrança', carteira: 'PADRAO',     emails: ['aprendiz@japura.com.br', 'aprendiz2@japura.com.br'] },
  { codigo: 'REBECCA',  nome: 'Rebeca Emily',          carteira: 'PADRAO',     emails: ['rebeca.cbr@japura.com.br'] },
  { codigo: 'ANDRE',    nome: 'Andre',                  carteira: 'PADRAO',     emails: ['andre@japura.com.br'] },
  { codigo: 'KAMILLA',  nome: 'Kamilla Batany',         carteira: 'CONVENIO',   emails: ['kamilla.crt@japura.com.br'] },
  { codigo: 'JOANNE',   nome: 'Joane Batista',          carteira: '50_MAIORES', emails: ['joane.cbr@japura.com.br'] },
];

async function main() {
  console.log('Perfis de cobrança: vinculando aos usuários por e-mail...');

  for (const p of PERFIS) {
    // Busca o primeiro usuário para registrar como responsável principal do perfil
    const primaryUser = await prisma.user.findUnique({ where: { email: p.emails[0] } });

    const perfil = await prisma.japReceiveCobradorPerfil.upsert({
      where: { codigo: p.codigo },
      create: {
        codigo: p.codigo,
        nome: p.nome,
        carteira: p.carteira,
        tipoResponsavel: p.emails.length > 1 ? 'PROFILE' : 'USER',
        userResponsavelId: primaryUser?.id ?? null,
        ativo: true,
      },
      update: {
        nome: p.nome,
        carteira: p.carteira,
        userResponsavelId: primaryUser?.id ?? null,
      },
    });

    // Vincula todos os usuários do perfil (suporta perfil compartilhado como APRENDIZ)
    for (const email of p.emails) {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        console.warn(`  Usuário não encontrado: ${email} — vínculo ignorado.`);
        continue;
      }
      await prisma.japReceiveCobradorPerfilUsuario.upsert({
        where: { perfilId_userId: { perfilId: perfil.id, userId: user.id } },
        create: { perfilId: perfil.id, userId: user.id, ativo: true },
        update: { ativo: true },
      });
      console.log(`  ${p.codigo} -> ${email} (${user.id})`);
    }
  }

  console.log('Concluído.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
