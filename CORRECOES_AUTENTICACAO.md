# 🔧 Correções de Autenticação - Supabase

## ✅ Correções Aplicadas

### 1. **Middleware de Autenticação** (`backend/src/middleware/auth.ts`)

#### Mudanças Implementadas:

1. **Importação do Prisma e Logger**
   - Adicionado import do `prisma` para acesso ao banco de dados
   - Adicionado import do `logger` para logs estruturados

2. **Verificação de Usuário no Banco de Dados**
   - ✅ O middleware agora verifica se o usuário existe no banco de dados (Supabase)
   - ✅ Verifica se o usuário está ativo (`isActive`)
   - ✅ Usa dados do banco de dados em vez dos dados do token (mais confiável)

3. **Middleware Assíncrono**
   - Convertido para função `async` para permitir consultas ao banco
   - Tratamento adequado de erros de banco de dados

4. **Melhor Tratamento de Erros**
   - Códigos de erro específicos: `USER_NOT_FOUND`, `USER_INACTIVE`, `AUTH_DB_ERROR`
   - Logs detalhados para facilitar diagnóstico
   - Mensagens de erro mais claras

#### Código Antes:
```typescript
// Apenas validava o token JWT
// Não verificava se o usuário existia no banco
// Usava dados do token (poderia estar desatualizado)
```

#### Código Depois:
```typescript
// 1. Valida o token JWT
// 2. Extrai o ID do usuário do token
// 3. Busca o usuário no banco de dados (Supabase/Prisma)
// 4. Verifica se o usuário está ativo
// 5. Usa dados do banco (sempre atualizados)
```

### 2. **Fluxo de Autenticação Atualizado**

```
1. Cliente envia requisição com token no header Authorization
   ↓
2. Middleware extrai e valida o token JWT
   ↓
3. Middleware busca usuário no banco de dados (Prisma/Supabase)
   ↓
4. Middleware verifica se usuário está ativo
   ↓
5. Middleware anexa dados do usuário à requisição (req.user)
   ↓
6. Rota verifica permissões (requireRole)
   ↓
7. Rota processa a requisição
```

## 🔍 Verificações Importantes

### 1. Verificar Role do Usuário

Para criar formulários, o usuário precisa ter role `admin` ou `manager`.

**Verificar no Supabase SQL Editor:**
```sql
SELECT id, email, name, role, is_active 
FROM users 
WHERE email = 'seu-email@exemplo.com';
```

**Atualizar role se necessário:**
```sql
UPDATE users 
SET role = 'admin' 
WHERE email = 'seu-email@exemplo.com';
```

### 2. Verificar Token no Frontend

No console do navegador (F12):
```javascript
// Verificar token
const token = localStorage.getItem('japhub_token');
console.log('Token existe?', !!token);

// Decodificar token (sem verificar assinatura)
if (token) {
  const payload = JSON.parse(atob(token.split('.')[1]));
  console.log('Payload do token:', payload);
  console.log('Role no token:', payload.role);
  console.log('ID no token:', payload.id);
}
```

### 3. Verificar Logs do Backend

Ao tentar criar um formulário, verifique no terminal do backend:

**Sucesso:**
```
✅ [Auth Middleware] Usuário autenticado com sucesso: {
  id: 'xxx',
  email: 'user@example.com',
  role: 'admin',
  endpoint: '/api/forms'
}
```

**Erros comuns:**
- `❌ [Auth Middleware] Token não fornecido` - Token não está sendo enviado
- `❌ [Auth Middleware] Usuário não encontrado no banco` - Usuário não existe no banco
- `❌ [Auth Middleware] Usuário inativo` - Usuário está desativado
- `❌ [Auth Middleware] Token expirado` - Token expirou, precisa fazer login novamente

## 🚨 Problemas Comuns e Soluções

### Problema 1: "Token não fornecido"
**Causa:** Token não está sendo enviado no header `Authorization`

**Solução:**
1. Verifique se está logado: `localStorage.getItem('japhub_token')`
2. Se não estiver, faça login novamente
3. Verifique se o ApiClient está adicionando o header corretamente

### Problema 2: "Usuário não encontrado"
**Causa:** O ID do token não corresponde a um usuário no banco de dados

**Solução:**
1. Verifique se o usuário existe no banco
2. Faça login novamente para obter um token válido

### Problema 3: "Acesso negado. Permissão insuficiente"
**Causa:** Usuário não tem role `admin` ou `manager`

**Solução:**
1. Verifique a role do usuário no banco
2. Atualize a role se necessário (veja comando SQL acima)

### Problema 4: "Usuário inativo"
**Causa:** O usuário foi desativado no banco de dados

**Solução:**
```sql
UPDATE users 
SET is_active = true 
WHERE email = 'seu-email@exemplo.com';
```

## 📋 Checklist de Verificação

Antes de tentar criar um formulário, verifique:

- [ ] Token existe no localStorage? (`localStorage.getItem('japhub_token')`)
- [ ] Token não está expirado? (verificar logs do backend)
- [ ] Usuário existe no banco de dados? (verificar logs do backend)
- [ ] Usuário está ativo? (`is_active = true`)
- [ ] Usuário tem role `admin` ou `manager`?
- [ ] Header Authorization está sendo enviado? (ver logs do console)
- [ ] Backend está recebendo o header? (ver logs do backend)
- [ ] URL está correta? (`http://localhost:3001/api/forms`)

## 🔄 Próximos Passos

1. **Reinicie o backend** para aplicar as mudanças
2. **Teste a criação de formulários** novamente
3. **Verifique os logs** no console do navegador e no terminal do backend
4. **Se ainda houver problemas**, compartilhe os logs para diagnóstico

## 📝 Notas Técnicas

- O middleware agora é **assíncrono** para permitir consultas ao banco
- Express suporta middlewares assíncronos desde a versão 4.x
- O middleware sempre retorna uma resposta ou chama `next()`, então erros são tratados corretamente
- Os dados do usuário vêm do banco de dados, não do token (mais seguro e atualizado)

