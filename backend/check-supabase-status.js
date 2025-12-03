const https = require('https');
require('dotenv').config();

async function checkSupabaseStatus() {
  console.log('🔍 VERIFICANDO STATUS DO PROJETO SUPABASE');
  console.log('==========================================\n');

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !anonKey) {
    console.log('❌ SUPABASE_URL ou SUPABASE_ANON_KEY não encontrados');
    return;
  }

  console.log('📋 URL:', supabaseUrl);
  console.log('🔑 Anon Key (primeiros 20 chars):', anonKey.substring(0, 20) + '...');

  // Testar endpoint de health
  const healthUrl = `${supabaseUrl}/rest/v1/`;
  
  console.log('\n🔌 Testando endpoint de health...');
  
  const options = {
    headers: {
      'apikey': anonKey,
      'Authorization': `Bearer ${anonKey}`,
      'Content-Type': 'application/json'
    }
  };

  try {
    const response = await makeRequest(healthUrl, options);
    console.log('✅ Endpoint de health respondeu!');
    console.log('📊 Status:', response.statusCode);
    console.log('📋 Headers:', JSON.stringify(response.headers, null, 2));
  } catch (error) {
    console.log('❌ Erro no endpoint de health:');
    console.log('Tipo:', error.constructor.name);
    console.log('Mensagem:', error.message);
  }

  // Testar endpoint de auth
  const authUrl = `${supabaseUrl}/auth/v1/settings`;
  
  console.log('\n🔐 Testando endpoint de auth...');
  
  try {
    const response = await makeRequest(authUrl, options);
    console.log('✅ Endpoint de auth respondeu!');
    console.log('📊 Status:', response.statusCode);
    console.log('📋 Headers:', JSON.stringify(response.headers, null, 2));
  } catch (error) {
    console.log('❌ Erro no endpoint de auth:');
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

checkSupabaseStatus();
