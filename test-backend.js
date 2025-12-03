// Script para testar se o backend está funcionando
const http = require('http');

console.log('🧪 Testando backend...');

const options = {
  hostname: 'localhost',
  port: 3001,
  path: '/api/submissions',
  method: 'GET'
};

const req = http.request(options, (res) => {
  console.log(`✅ Backend respondendo - Status: ${res.statusCode}`);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      console.log('📊 Submissões encontradas:', result.data?.length || 0);
      console.log('🔍 Primeira submissão:', result.data?.[0] ? {
        id: result.data[0].id,
        status: result.data[0].status,
        isTableInsert: result.data[0].isTableInsert,
        hasData: Object.keys(result.data[0].submissionData || {}).length > 0
      } : 'Nenhuma');
    } catch (error) {
      console.error('❌ Erro ao parsear resposta:', error.message);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Erro ao conectar com backend:', error.message);
  console.log('💡 Certifique-se de que o backend está rodando na porta 3001');
});

req.end();
