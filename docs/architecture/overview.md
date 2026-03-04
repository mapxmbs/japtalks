# Arquitetura (Modelo JotForm)

**Estado**: Producao | **Atualizacao**: Janeiro 2026

---

## Visao Geral

- 6 apps frontend + 1 backend + biblioteca compartilhada, com login unico no Auth-App
- Ecossistema modular para operacoes internas: formularios, financeiro, admin, auth

---

## Modulos

| App | Porta | Funcao | Publico |
|-----|-------|--------|---------|
| auth-app | 5175 | Login unico e seletor | Todos |
| submission-app | 5174 | Preencher formularios | Todos |
| dashboard-app | 5173 | Criar/gerir/aprovar formularios | Aprovadores/Admins |
| japfinance-app | 5176 | Contas a pagar (JAPPay) | Financeiro |
| sistema_admin | 3000 | Usuarios, permissoes, sistema | Super Admin |
| backend | 3001 | API REST | - |
| shared | - | Biblioteca compartilhada | - |

---

## Integracao entre Apps

- **Autenticacao**: login via Auth-App -> tokens JWT/Google OAuth -> apps consomem e validam
- **Navegacao**: Auth redireciona para modulos conforme permissao
- **Shared**: `@japhub/shared` prove componentes/utils; build em `shared/dist`
- **Backend**: unico ponto de dados e regras; aplica CORS, rate limit, Helmet, validacao

---

## Fluxos Principais

1. Login (Auth-App) -> Dashboard ou Submission (conforme perfil)
2. Dashboard cria/edita/publica formularios -> Backend armazena/serve -> Submission coleta respostas
3. JAPFinance consome auth e opera no escopo financeiro (Contas a Pagar)
4. Sistema Admin gerencia usuarios/permissoes/atribuicoes

---

## Seguranca (Alto Nivel)

- JWT + Google OAuth; validacao de dominio permitido
- CORS por ambiente; rate limiting; Helmet/security headers
- Separacao de perfis por app + checagem de permissoes no backend

---

## Deploy/Ambientes

- **Desenvolvimento local (Windows)**: `npm run dev:all` sobe todos os servicos
- **Producao**: ver [deployment/producao.md](../deployment/producao.md)

**IMPORTANTE**: `npm run dev` sobe apenas backend + sistema_admin. Para subir tudo, use `npm run dev:all`.

---

## Referencias

- Execucao/onboarding: [01-getting-started.md](../01-getting-started.md)
- Visao do projeto: [02-project-overview.md](../02-project-overview.md)
- Backend: [backend/overview.md](../backend/overview.md)
- Banco de Dados: [backend/database.md](../backend/database.md)
- Frontend: [frontend/overview.md](../frontend/overview.md)

