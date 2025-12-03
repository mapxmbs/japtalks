export const validateSecurityEnv = () => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Validações críticas
  if (!process.env['JWT_SECRET']) {
    errors.push('JWT_SECRET não configurado');
  } else if (process.env['JWT_SECRET'].length < 32) {
    warnings.push('JWT_SECRET deveria ter no mínimo 32 caracteres');
  }
  
  if (!process.env['JWT_REFRESH_SECRET']) {
    errors.push('JWT_REFRESH_SECRET não configurado');
  } else if (process.env['JWT_REFRESH_SECRET'] === process.env['JWT_SECRET']) {
    errors.push('JWT_REFRESH_SECRET deve ser diferente de JWT_SECRET');
  }
  
  // Validações para produção
  if (process.env['NODE_ENV'] === 'production') {
    if (!process.env['CORS_ORIGINS']) {
      errors.push('CORS_ORIGINS não configurado para produção');
    }
    
    if (process.env['JWT_SECRET'] === 'japhub-secret-key') {
      errors.push('JWT_SECRET está usando valor padrão em PRODUÇÃO!');
    }
    
    if (!process.env['DATABASE_URL']) {
      warnings.push('DATABASE_URL não configurado - usando dados em memória');
    }
  }
  
  // Exibir resultados
  if (errors.length > 0) {
    console.error('🚨 ERROS CRÍTICOS DE SEGURANÇA:');
    errors.forEach(err => console.error(`  ❌ ${err}`));
    
    if (process.env['NODE_ENV'] === 'production') {
      console.error('🛑 NÃO É SEGURO INICIAR EM PRODUÇÃO!');
      process.exit(1);
    }
  }
  
  if (warnings.length > 0) {
    console.warn('⚠️ AVISOS DE SEGURANÇA:');
    warnings.forEach(warn => console.warn(`  ⚠️ ${warn}`));
  }
  
  if (errors.length === 0 && warnings.length === 0) {
    console.log('✅ Validação de segurança OK');
  }
};

