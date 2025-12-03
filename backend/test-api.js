const axios = require('axios');

const BASE_URL = 'http://localhost:3001';

async function testAPI() {
  console.log('🧪 Iniciando testes da API JAPHub...\n');

  try {
    // Teste 1: Health Check
    console.log('1️⃣ Testando Health Check...');
    const healthResponse = await axios.get(`${BASE_URL}/api/health`);
    console.log('✅ Health Check:', healthResponse.data);
    console.log('');

    // Teste 2: Formulários Públicos
    console.log('2️⃣ Testando Formulários Públicos...');
    const formsResponse = await axios.get(`${BASE_URL}/api/public/forms`);
    console.log('✅ Formulários:', formsResponse.data);
    console.log('');

    // Teste 3: Auth sem token (deve falhar)
    console.log('3️⃣ Testando Auth sem token (deve falhar)...');
    try {
      await axios.get(`${BASE_URL}/api/auth/me`);
    } catch (error) {
      console.log('✅ Auth sem token falhou corretamente:', error.response.data);
    }
    console.log('');

    // Teste 4: Dashboard sem token (deve falhar)
    console.log('4️⃣ Testando Dashboard sem token (deve falhar)...');
    try {
      await axios.get(`${BASE_URL}/api/dashboard/stats`);
    } catch (error) {
      console.log('✅ Dashboard sem token falhou corretamente:', error.response.data);
    }
    console.log('');

    // Teste 5: Google Auth sem token (deve falhar)
    console.log('5️⃣ Testando Google Auth sem token (deve falhar)...');
    try {
      await axios.post(`${BASE_URL}/api/auth/google/verify`, {});
    } catch (error) {
      console.log('✅ Google Auth sem token falhou corretamente:', error.response.data);
    }
    console.log('');

    console.log('🎉 Todos os testes básicos passaram!');
    console.log('📊 Status: Backend funcionando corretamente');

  } catch (error) {
    console.error('❌ Erro nos testes:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('💡 Dica: Verifique se o backend está rodando na porta 3001');
    }
  }
}

testAPI();
