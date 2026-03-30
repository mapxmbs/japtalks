# Atualização de segurança, versões e deploy (branch JapStation)

Documento para alinhar deploy e ambientes locais **sem** versionar segredos. Use sempre `.env.example` como modelo e preencha variáveis no ambiente (Vercel, servidor, máquina local).

## O que não entra no Git

- **`backend/.env`** e **`backend/env`**: ignorados pelo `.gitignore`. Não envie cópias desses arquivos em PR nem anexe em tickets.
- Credenciais ficam só em `.env` local ou nas variáveis de ambiente do provedor.

Referência segura de chaves: `backend/.env.example`.

## Alinhamento com a `main` (UI, JapStation, manual)

A branch **JapStation** incorporou a `main` no commit **`973d1ea2`** (inclui `fix(ui)` com **onDarkSurface**, barras do JapStation, **JapHubLoadingView**, manual `JAPSTATION_BACKEND_MANUAL.md`, etc.), **sem** aplicar o revert posterior (`de9cde18`) que desfazia esse conjunto na `main`.

### Vercel — `dashboard-app`

Foi adicionado **`dashboard-app/.npmrc`** com `legacy-peer-deps=true` para o `npm install` aceitar **jspdf@4** com **jspdf-autotable@5** (peer declarado só até jspdf 3). O **`tsconfig.json`** do dashboard exclui `*.test.tsx` do `tsc` de produção para não quebrar o build.

### Layout, modais e mobile

- **`DesignTokens.layer`** e **`shared/hub-layout.css`** definem a pilha de **z-index** (sidebar ~40, loading ~180, modais ~220, toasts ~340) para modais não ficarem por baixo da sidebar e vice-versa.
- **JapStation**: em ecrãs **`lg`**, a sidebar continua em flex; abaixo de **`lg`**, menu em **gaveta** com botão no topbar e backdrop (mesmo padrão que o Sistema Admin).
- **Telas de carregamento** (`JapHubLoadingView`): `100dvh`, safe-area e conteúdo centrado.

## Dependências e segurança (npm)

### Raiz do monorepo (`package.json`)

- **`npm audit fix`** foi aplicado onde possível (sem `--force` destrutivo no CRA).
- Campo **`overrides`**: força versões corrigidas de dependências transitivas (webpack, webpack-dev-server, nodemailer, yaml/postcss/esbuild em cadeia, `serialize-javascript`, `underscore`, `nth-check`, `dompurify`, etc.).

Após `git pull` na branch **JapStation**:

```bash
npm install
cd shared && npm install && npm run build && cd ..
```

### Backend (`backend/package.json`)

| Pacote      | Observação |
|------------|------------|
| **nodemailer** | `^8.0.4` — correções de SMTP/parser; uso típico com `createTransport` permanece compatível. Validar envio após deploy. |
| **exceljs**    | Já usado no backend para planilhas; mantido alinhado ao ecossistema. |

Comandos úteis:

```bash
cd backend && npm install && npm run build
```

### Admin (`sistema_admin/package.json`)

- Removido **`xlsx`** (não havia import no código; upload segue via API).
- **jspdf** `^4.2.1` (mitiga cadeia vulnerável de **dompurify** embutida em versões antigas do jspdf).

### Pacote `@japhub/shared`

- **`exceljs`** como dependência direta; exportação Excel em `shared/utils/exportUtils.ts` (funções **`exportToExcel`** / **`exportData`** são **assíncronas**).
- **Peer**: `jspdf` 2.x / 3.x / 4.x e `jspdf-autotable` 3.x / 5.x.

### `dashboard-app` e `japfinance-app`

- **`xlsx`** removido; exportação via **ExcelJS**.
- **jspdf** `^4.2.1` onde aplicável.
- **`japfinance-app`**: `exportPaymentReport` passou a ser **`async`** (usa `await exportData(...)`).

Builds recomendados após atualizar:

```bash
cd dashboard-app && npm install && npm run build
cd ../japfinance-app && npm install && npm run build
cd ../sistema_admin && npm install && npm run build
```

## Migrações Prisma e banco

- **Prisma**: `^5.7.0` no backend (`@prisma/client` + CLI). Após dependências: `cd backend && npx prisma generate`.
- A pasta **`backend/prisma/migrations`** no repositório contém **scripts SQL legados** soltos (`*.sql`), não o formato padrão de pastas `YYYYMMDDHHMMSS_nome/migration.sql`. O histórico completo de migrações pode existir **apenas na tabela `_prisma_migrations`** do banco em uso.

### Checagem

```bash
cd backend
npx prisma migrate status
npx prisma validate
```

- Se aparecer **migração falha** ou **drift**, não commite `.env`: ajuste o banco com o time, use `prisma migrate resolve` conforme a [documentação oficial](https://www.prisma.io/docs/orm/prisma-migrate/workflows/troubleshooting-development) (marcar como aplicada ou revertida após correção manual).
- Evite `prisma migrate reset` em produção.

### Novas alterações de schema

1. Alterar `backend/prisma/schema.prisma`.
2. Em dev, com `DATABASE_URL` / `DIRECT_URL` corretos: `npm run db:migrate` (ou `npx prisma migrate dev --name descricao`).
3. Versionar a **nova pasta** gerada em `prisma/migrations/` quando o fluxo passar a usar migrações nomeadas pelo Prisma.

## Residual de auditoria

Alguns avisos do `npm audit` podem permanecer em **devDependencies** (por exemplo cadeias do **Vite/esbuild** em apps que não usam o workspace da raiz). Rodar `npm audit` em **`dashboard-app`** e **`japfinance-app`** após `npm install` local para ver o estado exato.

---

**Branch alvo:** `JapStation` (remoto) / `japstation` (local).  
Commits de segurança anteriores incluem `chore(security): reduz vulnerabilidades npm, troca xlsx por exceljs e nodemailer 8`.
