const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'japhub'
});

async function setupDatabase() {
  try {
    console.log('🔌 Conectando ao banco de dados...');
    await client.connect();
    
    console.log('📄 Lendo schema SQL...');
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('🚀 Executando schema...');
    await client.query(schema);
    
    console.log('✅ Banco de dados configurado com sucesso!');
    console.log('📊 Tabelas criadas:');
    console.log('   - users (usuários)');
    console.log('   - forms (formulários)');
    console.log('   - form_submissions (submissões)');
    console.log('   - permissions (permissões)');
    console.log('   - activity_logs (logs de atividade)');
    console.log('   - system_settings (configurações)');
    console.log('   - files (arquivos)');
    console.log('   - notifications (notificações)');
    console.log('   - approval_workflows (workflows de aprovação)');
    console.log('   - approval_steps (etapas de aprovação)');
    
    console.log('👤 Usuário administrador criado:');
    console.log('   Email: admin@japura.com.br');
    console.log('   Senha: admin123');
    
  } catch (error) {
    console.error('❌ Erro ao configurar banco de dados:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setupDatabase();
