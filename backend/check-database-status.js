const https = require('https');
require('dotenv').config();

async function checkDatabaseStatus() {
  console.log('🔍 VERIFICANDO STATUS DO BANCO DE DADOS');
  console.log('=======================================\n');

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  
  console.log('📋 URL:', supabaseUrl);
  console.log('🔑 Anon Key (primeiros 20 chars):', anonKey.substring(0, 20) + '...');

  // Testar endpoint de tabelas
  const tablesUrl = `${supabaseUrl}/rest/v1/`;
  
  console.log('\n📊 Testando endpoint de tabelas...');
  
  const options = {
    headers: {
      'apikey': anonKey,
      'Authorization': `Bearer ${anonKey}`,
      'Content-Type': 'application/json'
    }
  };

  try {
    const response = await makeRequest(tablesUrl, options);
    console.log('✅ Endpoint de tabelas respondeu!');
    console.log('📊 Status:', response.statusCode);
    console.log('📋 Data (primeiros 500 chars):', response.data.substring(0, 500));
  } catch (error) {
    console.log('❌ Erro no endpoint de tabelas:');
    console.log('Tipo:', error.constructor.name);
    console.log('Mensagem:', error.message);
  }

  // Testar endpoint de schema
  const schemaUrl = `${supabaseUrl}/rest/v1/rpc/get_schema`;
  
  console.log('\n🗂️ Testando endpoint de schema...');
  
  try {
    const response = await makeRequest(schemaUrl, options);
    console.log('✅ Endpoint de schema respondeu!');
    console.log('📊 Status:', response.statusCode);
    console.log('📋 Data (primeiros 500 chars):', response.data.substring(0, 500));
  } catch (error) {
    console.log('❌ Erro no endpoint de schema:');
    console.log('Tipo:', error.constructor.name);
    console.log('Mensagem:', error.message);
  }
}

function makeRequest(url, options) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: data
        });
      });
    });
    
    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

checkDatabaseStatus();
