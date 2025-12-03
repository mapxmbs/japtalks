const http = require('http');

function testEndpoint() {
  const postData = JSON.stringify({ token: 'test-invalid-token' });
  
  const options = {
    hostname: 'localhost',
    port: 3001,
    path: '/api/auth/google/verify',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    }
  };

  console.log('🧪 Testando endpoint POST com token inválido...');
  const req = http.request(options, (res) => {
    console.log(`📊 Status: ${res.statusCode}`);
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('📝 Response:', data);
      console.log('\n✅ Teste concluído!');
      console.log('💡 O erro 400 é esperado para tokens inválidos.');
      console.log('🚀 Para testar com token real, use o frontend em http://localhost:3000/login-google');
    });
  });

  req.on('error', (error) => {
    console.error('❌ Error:', error.message);
  });

  req.write(postData);
  req.end();
}

// Aguardar um pouco para o servidor inicializar
setTimeout(testEndpoint, 2000);
