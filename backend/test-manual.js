const { Client } = require('pg');
require('dotenv').config();

async function testManualConnection() {
  console.log('🔍 TESTE MANUAL DE CONEXÃO POSTGRESQL');
  console.log('=====================================\n');

  // Testando com URL original (pooler)
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.log('❌ DATABASE_URL não encontrada no .env');
    return;
  }
  console.log('📋 URL (mascarada):', connectionString.replace(/:[^@]+@/, ':***@'));

  const client = new Client({
    connectionString: connectionString,
    ssl: {
      require: true,
      rejectUnauthorized: false
    }
  });

  try {
    console.log('\n🔌 Tentando conectar...');
    await client.connect();
    console.log('✅ CONEXÃO ESTABELECIDA COM SUCESSO!');

    console.log('\n📊 Testando query simples...');
    const result = await client.query('SELECT NOW() as current_time, version() as postgres_version');
    console.log('✅ Query executada com sucesso!');
    console.log('⏰ Hora atual:', result.rows[0].current_time);
    console.log('🐘 PostgreSQL version:', result.rows[0].postgres_version);

    console.log('\n📋 Testando tabelas existentes...');
    const tables = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('📊 Tabelas encontradas:', tables.rows.length);
    tables.rows.forEach(row => {
      console.log('  -', row.table_name);
    });

  } catch (error) {
    console.log('❌ ERRO NA CONEXÃO:');
    console.log('Tipo:', error.constructor.name);
    console.log('Código:', error.code);
    console.log('Mensagem:', error.message);
    console.log('Detalhes:', error.detail);
  } finally {
    await client.end();
    console.log('\n🔌 Conexão encerrada.');
  }
}

testManualConnection();
