const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const UPLOAD_PATH = process.env.UPLOAD_PATH || './uploads';

async function cleanOrphanFiles() {
  try {
    console.log('🧹 Limpando arquivos órfãos...\n');

    // Buscar arquivos que não existem fisicamente
    const files = await prisma.file.findMany({
      select: {
        id: true,
        filename: true,
        originalName: true,
        path: true,
      },
    });

    const filesToDelete = [];

    for (const file of files) {
      const exists = fs.existsSync(file.path);
      const filename = path.basename(file.path);
      const alternativePath = path.join(UPLOAD_PATH, filename);
      const existsAlternative = fs.existsSync(alternativePath);

      if (!exists && !existsAlternative) {
        filesToDelete.push(file);
      }
    }

    if (filesToDelete.length === 0) {
      console.log('✅ Nenhum arquivo órfão encontrado!');
      return;
    }

    console.log(`⚠️  Encontrados ${filesToDelete.length} registros órfãos:\n`);
    
    for (const file of filesToDelete) {
      console.log(`- ${file.originalName} (${file.id})`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('⚠️  ATENÇÃO: Esta ação não pode ser desfeita!');
    console.log('='.repeat(60));
    console.log('\nPara confirmar, execute novamente com o flag --confirm:');
    console.log('node scripts/clean-orphan-files.js --confirm\n');

    // Verificar se o usuário confirmou
    const confirmed = process.argv.includes('--confirm');

    if (confirmed) {
      console.log('🗑️  Deletando registros órfãos...\n');
      
      for (const file of filesToDelete) {
        await prisma.file.delete({
          where: { id: file.id },
        });
        console.log(`✅ Deletado: ${file.originalName}`);
      }

      console.log(`\n✅ ${filesToDelete.length} registros órfãos foram deletados!`);
    }

  } catch (error) {
    console.error('\n❌ Erro ao limpar arquivos órfãos:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanOrphanFiles();

