# 🚀 Guia de Início Rápido (Enxuto)

Estado: Desenvolvimento + Produção | Última atualização: Jan/2025

---

## Visão geral
Plataforma modular com 5 apps frontend + backend (formulários público/interno, financeiro, admin, auth):
- Auth-App (login único) — 5175
- Submission-App (formulários públicos) — 5174
- Dashboard-App (criação/gestão/aprovação) — 5173
- JAPFinance (contas a pagar) — 5176
- Sistema Admin (admin do sistema) — 3000
- Backend API — 3001

Prioridade atual: manter produção estável.

---

## Pré-requisitos
- Node.js 18+
- npm
- Git
- Windows (ambiente atual)

---

## Instalação
```bash
git clone <url-do-repositorio>
cd JapHub-restored
npm run install:all
```

---

## Execução (padrão)
```bash
npm run dev
```
Isso sobe: backend (3001), auth (5175), dashboard (5173), submission (5174), japfinance (5176), sistema admin (3000).

---

## Acesso rápido
- Login (início): http://localhost:5175
- Dashboard: http://localhost:5173
- Submission: http://localhost:5174
- JAPFinance: http://localhost:5176
- Sistema Admin: http://localhost:3000
- API: http://localhost:3001

Credenciais de teste:
- Admin: `admin@japura.com.br` / `admin123`
- Usuário: `teste@japura.com.br` / `teste123`

---

## Variáveis de ambiente (essenciais)
Copie `env.example` para `.env` em cada app e no backend. Exemplo backend:
```
DATABASE_URL=postgresql://postgres:senha@localhost:5432/japhub
PORT=3001
NODE_ENV=development
JWT_SECRET=defina-um-segredo
GOOGLE_CLIENT_ID=seu-client-id
ALLOWED_DOMAINS=japura.com.br
FRONTEND_URL=http://localhost:3000
```

---

## Checks rápidos após subir
- Auth abre em 5175 e login funciona.
- Dashboard abre em 5173 e lista/cria formulários.
- Submission abre em 5174 e envia formulário.
- JAPFinance abre em 5176.
- API health: `http://localhost:3001/api/health`.

---

## Comandos úteis
```bash
npm run install:all   # instala tudo
npm run dev           # sobe todos os apps
cd shared && npm run build  # recompila lib compartilhada, se mudar shared
```

---

## Onde seguir
- Visão geral: `02-project-overview.md`
- Arquitetura (modelo JotForm, integrações): `architecture/overview.md`
- Deploy/produção: `deployment/producao.md`
- Contribuição/PR: `contributing/index.md`

---

## 🔍 **VERIFICAÇÃO DA INSTALAÇÃO**

### **1. Teste o Backend**

```bash
curl http://localhost:3001/api/health
```

**Resposta esperada:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "version": "1.0.0"
}
```

### **2. Teste o Banco de Dados**

```bash
# Verificar se as tabelas foram criadas
psql -U postgres -d japhub -c "\dt"
```

### **3. Teste as Aplicações Frontend**

- Acesse http://localhost:3000 e faça login
- Acesse http://localhost:5173 (Dashboard)
- Acesse http://localhost:5174 (Submission)

---

## 🛠️ **COMANDOS ÚTEIS**

### **Desenvolvimento**
```bash
# Instalar todas as dependências
npm run install:all

# Executar em desenvolvimento
npm run dev

# Build de produção
npm run build

# Executar testes
npm test
```

### **Banco de Dados**
```bash
# Gerar cliente Prisma
npx prisma generate

# Executar migrações
npx prisma migrate dev

# Visualizar banco
npx prisma studio

# Reset do banco
npx prisma migrate reset

# Seed do banco
npx prisma db seed
```

### **Aplicações Específicas**
```bash
# Dashboard App
cd dashboard-app
npm run dev    # Desenvolvimento
npm run build  # Build
npm run lint   # Linting

# Submission App
cd submission-app
npm run dev    # Desenvolvimento
npm run build  # Build
npm run lint   # Linting
```

---

## 🐛 **SOLUÇÃO DE PROBLEMAS**

### **Erro de Conexão com Banco**

1. Verifique se o PostgreSQL está rodando:
```bash
# Windows
net start postgresql-x64-14

# Linux/Mac
sudo systemctl start postgresql
```

2. Teste a conexão:
```bash
psql -U postgres -h localhost -p 5432 -d japhub
```

### **Erro de Porta em Uso**

```bash
# Verificar processos usando as portas
netstat -ano | findstr :3000  # Frontend principal
netstat -ano | findstr :3001  # Backend
netstat -ano | findstr :5173  # Dashboard app
netstat -ano | findstr :5174  # Submission app

# Matar processo (Windows)
taskkill /PID <PID> /F

# Matar processo (Linux/Mac)
kill -9 <PID>
```

### **Erro de Permissões**

```bash
# Limpar cache do npm
npm cache clean --force

# Reinstalar node_modules
rm -rf node_modules package-lock.json
npm install
```

### **Erro de CORS**

Certifique-se de que:
- O `FRONTEND_URL` no backend está correto
- As URLs das aplicações estão corretas nos arquivos .env
- Todos os serviços estão rodando

---

## 📚 **PRÓXIMOS PASSOS**

Após a instalação bem-sucedida:

1. **Leia a [Visão Geral do Projeto](./02-project-overview.md)** para entender a arquitetura
2. **Consulte a [Documentação da API](./api-reference/index.md)** para integração
3. **Explore as [Aplicações](./applications/)** para entender cada frontend
4. **Revise o [Guia de Contribuição](./contributing/index.md)** para desenvolvimento

---

## 📞 **SUPORTE**

Se encontrar problemas:

1. Verifique os logs do backend em `backend/logs/`
2. Abra o console do navegador para erros do frontend
3. Consulte a documentação completa em `/docs/`
4. Entre em contato com a equipe de desenvolvimento

---

**🎉 O JAPHub está pronto para produção com todas as funcionalidades principais implementadas!**
