const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const UPLOAD_PATH = process.env.UPLOAD_PATH || './uploads';

async function checkFileIntegrity() {
  try {
    console.log('🔍 Verificando integridade dos arquivos...\n');
    console.log(`📁 Diretório de upload: ${path.resolve(UPLOAD_PATH)}\n`);

    // Buscar todos os arquivos no banco
    const files = await prisma.file.findMany({
      select: {
        id: true,
        filename: true,
        originalName: true,
        path: true,
        size: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    console.log(`📊 Total de arquivos no banco: ${files.length}\n`);

    let foundCount = 0;
    let missingCount = 0;
    const missingFiles = [];

    for (const file of files) {
      const exists = fs.existsSync(file.path);
      
      // Tentar caminho alternativo
      const filename = path.basename(file.path);
      const alternativePath = path.join(UPLOAD_PATH, filename);
      const existsAlternative = fs.existsSync(alternativePath);

      if (exists) {
        foundCount++;
        console.log(`✅ ${file.originalName} (${file.filename})`);
      } else if (existsAlternative) {
        foundCount++;
        console.log(`⚠️  ${file.originalName} (${file.filename}) - encontrado em caminho alternativo`);
        console.log(`   Original: ${file.path}`);
        console.log(`   Alternativo: ${alternativePath}`);
      } else {
        missingCount++;
        missingFiles.push(file);
        console.log(`❌ ${file.originalName} (${file.filename})`);
        console.log(`   Caminho: ${file.path}`);
        console.log(`   ID: ${file.id}`);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📈 RESUMO:');
    console.log('='.repeat(60));
    console.log(`✅ Arquivos encontrados: ${foundCount}`);
    console.log(`❌ Arquivos faltando: ${missingCount}`);
    console.log(`📊 Total: ${files.length}`);

    if (missingCount > 0) {
      console.log('\n' + '='.repeat(60));
      console.log('⚠️  ARQUIVOS FALTANDO:');
      console.log('='.repeat(60));
      
      for (const file of missingFiles) {
        console.log(`\n- ${file.originalName}`);
        console.log(`  ID: ${file.id}`);
        console.log(`  Caminho esperado: ${file.path}`);
        console.log(`  Tamanho: ${file.size} bytes`);
        console.log(`  Criado em: ${file.createdAt}`);
      }

      console.log('\n' + '='.repeat(60));
      console.log('💡 SOLUÇÕES POSSÍVEIS:');
      console.log('='.repeat(60));
      console.log('1. Restaurar arquivos do backup');
      console.log('2. Deletar registros órfãos do banco:');
      console.log('   node scripts/clean-orphan-files.js');
      console.log('3. Fazer upload dos arquivos novamente');
    }

    // Verificar arquivos no diretório que não estão no banco
    console.log('\n' + '='.repeat(60));
    console.log('🔍 Verificando arquivos órfãos no sistema...');
    console.log('='.repeat(60));

    if (fs.existsSync(UPLOAD_PATH)) {
      const filesInDir = fs.readdirSync(UPLOAD_PATH);
      const filesInDb = files.map(f => path.basename(f.path));
      const orphanFiles = filesInDir.filter(f => !filesInDb.includes(f));

      if (orphanFiles.length > 0) {
        console.log(`\n⚠️  Encontrados ${orphanFiles.length} arquivos sem registro no banco:`);
        orphanFiles.forEach(f => console.log(`   - ${f}`));
      } else {
        console.log('\n✅ Nenhum arquivo órfão encontrado');
      }
    }

  } catch (error) {
    console.error('\n❌ Erro ao verificar integridade:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

checkFileIntegrity();

