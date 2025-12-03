import bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

export const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
};

// Migração: hash de senhas existentes
export const migratePasswordsToHash = async (users: any[]) => {
  for (const user of users) {
    if (!user.passwordHash || user.passwordHash.length < 50) {
      user.passwordHash = await hashPassword(user.passwordHash || 'senha123');
    }
  }
};


