# Frontend - Visao Geral (6 apps)

**Estado**: Producao | **Atualizacao**: Janeiro 2026

---

## Apps e Portas

| App | Porta | Stack | Funcao | Publico |
|-----|-------|-------|--------|---------|
| auth-app | 5175 | React + Vite + TS | Login unico e seletor | Todos |
| submission-app | 5174 | React + Vite + TS | Preencher formularios | Todos |
| dashboard-app | 5173 | React + Vite + TS | Criar/gerir/aprovar formularios | Aprovadores/Admins |
| japfinance-app | 5176 | React + Vite + TS | Contas a pagar (JAPPay) | Financeiro |
| sistema_admin | 3000 | React + CRA + TS | Gestao de usuarios/sistema | Super Admin |
| vehicle-app | - | React + TS | Veiculos (em desenvolvimento) | - |

---

## Execucao Local

```bash
# Subir TODOS os apps (recomendado)
npm run dev:all

# Ou apenas backend + admin
npm run dev
```

**IMPORTANTE**: `npm run dev` sobe apenas backend + sistema_admin. Para subir tudo, use `npm run dev:all`.

Inicie pelo Auth: http://localhost:5175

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

