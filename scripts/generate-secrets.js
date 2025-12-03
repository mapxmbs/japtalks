/**
 * Script para gerar chaves secretas para produção
 * Uso: node scripts/generate-secrets.js
 */

const crypto = require('crypto');

console.log('🔑 Gerando chaves secretas para produção...\n');

// Gerar JWT_SECRET
const jwtSecret = crypto.randomBytes(64).toString('base64');
console.log('JWT_SECRET:');
console.log(jwtSecret);
console.log('');

// Gerar JWT_REFRESH_SECRET
const jwtRefreshSecret = crypto.randomBytes(64).toString('base64');
console.log('JWT_REFRESH_SECRET:');
console.log(jwtRefreshSecret);
console.log('');

console.log('✅ Chaves geradas com sucesso!');
console.log('📝 Copie essas chaves para o arquivo backend/.env.production');
console.log('⚠️  IMPORTANTE: Mantenha essas chaves seguras e NÃO as compartilhe!');

