# 🏗️ Arquitetura (Modelo JotForm)

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Visão geral
- 5 apps frontend + 1 backend, com login único no Auth-App.
- Ecossistema modular para operações internas: formulários (Submission/Dashboard), financeiro (JAPFinance), admin, auth — pronto para novos apps. O padrão público vs interno aplica-se ao módulo de formulários; o modelo modular se estende aos próximos módulos.

---

## Módulos
| App | Porta | Função | Público |
| --- | --- | --- | --- |
| Auth-App | 5175 | Login único e seletor | Todos |
| Submission-App | 5174 | Preencher formulários | Todos |
| Dashboard-App | 5173 | Criar/gerir/aprovar formulários | Aprovadores/Admins |
| JAPFinance | 5176 | Contas a pagar | Financeiro |
| Sistema Admin | 3000 | Usuários, permissões, sistema | Super Admin |
| Backend | 3001 | API REST | - |

---

## Integração entre apps
- Autenticação: login via Auth-App → tokens JWT/Google OAuth → apps consomem e validam.
- Navegação: Auth redireciona para módulos conforme permissão.
- Shared: `@japhub/shared` provê componentes/utils; build em `shared/dist`.
- Backend: único ponto de dados e regras; aplica CORS, rate limit, Helmet, validação.

---

## Fluxos principais
1) Login (Auth-App) → Dashboard ou Submission (conforme perfil).  
2) Dashboard cria/edita publica formulários → Backend armazena/serve → Submission coleta respostas.  
3) JAPFinance consome auth e opera no escopo financeiro.  
4) Sistema Admin gerencia usuários/permissões/atribuições.

---

## Segurança (alto nível)
- JWT + Google OAuth; validação de domínio permitido.
- CORS por ambiente; rate limiting; Helmet/security headers.
- Separação de perfis por app + checagem de permissões no backend.

---

## Deploy/ambientes
- Desenvolvimento local (Windows): `npm run dev` sobe todos os serviços.
- Produção: ver `deployment/producao.md` (envs, ordem de start, health checks).

---

## Referências
- Execução/onboarding: `01-getting-started.md`
- Visão do projeto: `02-project-overview.md`
- Backend (rotas/segurança/DB): `backend/overview.md`
- Frontend (apps e fluxos): `frontend/overview.md`

