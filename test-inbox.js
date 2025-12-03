// Teste simples para verificar se o inbox está funcionando
const http = require('http');

console.log('🧪 Testando se o inbox está funcionando...');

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
      console.log('📊 Total de submissões:', result.data?.length || 0);
      
      if (result.data && result.data.length > 0) {
        console.log('🔍 Primeira submissão:');
        console.log('  - ID:', result.data[0].id);
        console.log('  - Status:', result.data[0].status);
        console.log('  - isTableInsert:', result.data[0].isTableInsert);
        console.log('  - Tem dados:', Object.keys(result.data[0].submissionData || {}).length > 0);
        console.log('  - submittedBy:', result.data[0].submittedBy);
      } else {
        console.log('✅ Nenhuma submissão encontrada - filtro funcionando!');
      }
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
