# 🎨 Frontend - Visão Geral (5 apps)

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Apps e portas
| App | Porta | Stack | Função | Público |
| --- | --- | --- | --- | --- |
| Auth-App | 5175 | React + Vite + TS | Login único e seletor | Todos |
| Submission-App | 5174 | React + Vite + TS | Preencher formulários | Todos |
| Dashboard-App | 5173 | React + Vite + TS | Criar/gerir/aprovar formulários | Aprovadores/Admins |
| JAPFinance | 5176 | React + Vite + TS | Contas a pagar | Financeiro |
| Sistema Admin | 3000 | React + CRA + TS | Gestão de usuários/sistema | Super Admin |

---

## Execução local (padrão)
```bash
npm run dev
```
Sobe todos os apps (veja portas acima). Inicie pelo Auth: http://localhost:5175.

---

## Fluxos principais
- Auth → redireciona conforme permissão.
- Dashboard → cria/edita/publica formulários, aprova fluxos.
- Submission → preenche/enviar formulários publicados.
- Sistema Admin → gerencia usuários/roles e configurações.
- JAPFinance → operações de contas a pagar (usa auth e backend).

---

## Shared
- Pacote `@japhub/shared` (build em `shared/dist`).
- Se editar shared: `cd shared && npm run build`, depois reinstalar dependências do app se necessário.

---

## Variáveis de ambiente (exemplo Vite)
```
VITE_API_URL=http://localhost:3001
VITE_AUTH_URL=http://localhost:5175
```
Defina por app conforme necessidade; veja `env.example` de cada app.

---

## Checks rápidos
- Login funciona no Auth (5175).
- Dashboard (5173) cria/lista/publica formulários.
- Submission (5174) envia submissões.
- JAPFinance (5176) carrega após login.
- Sistema Admin (3000) lista/edita usuários.

---

## Referências
- Onboarding: `01-getting-started.md`
- Arquitetura: `architecture/overview.md`
- Backend: `backend/overview.md`
- Deploy: `deployment/producao.md`

