import { hashPassword } from './passwordHash';
import { mockUsers } from '../routes/users';

export const runSecurityMigration = async () => {
  console.log('🔐 Iniciando migração de segurança...');
  
  let migratedCount = 0;
  
  for (const user of mockUsers) {
    // Verificar se senha já está hasheada (bcrypt hash tem 60 chars)
    if (!user.password || user.password.length < 50) {
      const originalPassword = user.password || 'senha123';
      user.password = await hashPassword(originalPassword);
      migratedCount++;
      console.log(`✅ Senha migrada para usuário: ${user.email}`);
    }
  }
  
  console.log(`🎉 Migração concluída! ${migratedCount} senhas migradas.`);
};

// Executar ao iniciar o servidor
export const initSecurity = async () => {
  if (process.env['RUN_SECURITY_MIGRATION'] === 'true') {
    await runSecurityMigration();
  }
};

