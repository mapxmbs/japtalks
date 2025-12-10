// generate-hash.ts
import bcrypt from 'bcryptjs';

const password = 'admin123'; // Sua senha
bcrypt.hash(password, 10).then(hash => {
  console.log('Hash para usar no SQL:');
  console.log(hash);
});