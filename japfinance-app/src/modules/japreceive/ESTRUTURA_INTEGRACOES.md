# JAPReceive – Estrutura e documentação do módulo

**Documento de referência:** use este arquivo para entender como o JAPReceive funciona e onde alterar ao adicionar telas, endpoints ou integrações. Mantenha-o atualizado quando mudar a estrutura.

---

## 0. Arquitetura do projeto: Monorepo monolito modular

O JAPHub usa **monorepo monolito modular**: um único repositório, **um único backend** que atende a todos os apps, módulos e submódulos. Tudo é interligado nesse backend.

- **Um backend** (`backend/`): uma aplicação Node/Express que expõe todas as APIs sob `/api/*` (japfinance, jappay, japreceive, cost-centers, auth, forms, etc.).
- **Vários frontends/apps** (japfinance-app, dashboard-app, sistema_admin, submission-app, etc.): cada um consome o **mesmo backend**; não há um backend por app.
- **JAPReceive** é um **módulo** dentro desse monolito: no backend tem suas rotas em `/api/japreceive` e serviços em `backend/src/services/japreceive/`; no frontend aparece como parte do **japfinance-app** (submódulo com rotas `/japreceive/*`). Autenticação, permissões e deploy são compartilhados com o resto do sistema.

Implicações para o JAPReceive:
- As chamadas do frontend (japreceiveApi) vão, por padrão, para o **mesmo backend** do monorepo (mesma origem ou `VITE_API_BASE_URL`). A variável `VITE_JAPRECEIVE_API_URL` só faria sentido se no futuro houver um serviço JAPReceive externo; no modelo atual, não é necessária.
- Ao adicionar integrações (APIs externas), a lógica fica no **mesmo backend** (em `services/japreceive/`), não em um serviço separado.

---

## 1. Isolamento e impacto no resto do código

- **O JAPReceive é isolado:** todas as alterações de estrutura (rotas backend, API client, hooks, serviços) afetam **apenas** o módulo JAPReceive.
- **Não quebra o que já existe:** as telas já implementadas (Dashboard admin/usuário, Cobrança, Metas, Notas, Revisita, etc.) continuam funcionando; a estrutura de integração apenas **adiciona** camada de API e config, sem remover ou substituir código existente.
- **Onde o JAPReceive toca o resto do app (mínimo necessário):**
  - **App.tsx:** rotas `/japreceive`, `/japreceive/admin`, `/japreceive/user`.
  - **useModuleSidebar.ts:** entrada do módulo e rotas no menu.
  - **ModulePermissionGuard.tsx:** checagem de permissão para rotas que começam com `/japreceive`.
  - **Sistema Admin (Permissions.tsx):** toggle "JAPReceive" usa `canAccessJapReceive` do módulo japfinance.
  - **Backend:** uma rota montada em `/api/japreceive` e middleware `requireJapReceiveAccess`; nenhuma alteração em rotas de japfinance, jappay ou outros módulos.

Qualquer outra funcionalidade do JAPHub (JAPFinance, JAPPay, Centros de Custo, Forms, etc.) permanece inalterada.

---

## 2. Estrutura completa do JAPReceive

### 2.1 Frontend (japfinance-app)

```
japfinance-app/src/
├── App.tsx                                    # Rotas /japreceive, /japreceive/admin, /japreceive/user
├── env.d.ts                                   # VITE_JAPRECEIVE_API_URL (opcional)
├── hooks/
│   └── useModuleSidebar.ts                    # Entrada "JAPReceive" no menu e rotas admin/user
├── components/
│   ├── auth/ModulePermissionGuard.tsx        # Guard para rotas /japreceive (canAccessJapReceive)
│   └── layout/                               # Ícones e títulos para /japreceive/* (FinanceLayout, etc.)
├── services/
│   └── japreceive/
│       ├── japreceiveApi.ts                   # Client HTTP: getHealth(), getConfig(); adicionar novos métodos aqui
│       ├── types.ts                           # Tipos das respostas da API (health, config, futuros DTOs)
│       ├── integrations.config.ts            # IDs e feature flags de integrações (sem segredos)
│       └── index.ts                           # Re-export do client e tipos
└── modules/
    └── japreceive/
        ├── ESTRUTURA_INTEGRACOES.md           # ESTE ARQUIVO – documentação fixa do módulo
        ├── index.ts                           # Export das páginas e do hook useJapReceiveConfig
        ├── hooks/
        │   └── useJapReceiveConfig.ts         # Carrega config do backend (features, integrações)
        ├── pages/
        │   ├── JapReceiveAdminPage.tsx        # Página admin (sidebar + conteúdo)
        │   ├── JapReceiveUserPage.tsx         # Página usuário (sidebar + conteúdo)
        │   └── JapReceiveRedirect.tsx         # Redireciona /japreceive para admin ou user conforme role
        └── components/
            ├── JapReceiveSidebar.tsx          # Sidebar do módulo (admin vs user)
            ├── AdminDashboard.tsx             # Dashboard administração (usa useJapReceiveConfig)
            ├── AdminCollectionPanel.tsx       # Painel de cobrança admin
            ├── UserDashboard.tsx              # Dashboard usuário
            ├── UserCollectionPanel.tsx        # Painel cobrança usuário
            ├── MetasPanel.tsx, NotasPanel.tsx, RevisitaPanel.tsx, CollectorQueue.tsx, etc.
            └── ...                            # Demais componentes do JAPReceive
```

### 2.2 Backend (monolito único do JAPHub)

O mesmo backend atende todos os módulos; abaixo só o que diz respeito ao JAPReceive.

```
backend/src/
├── index.ts                                   # app.use('/api/japreceive', japreceiveRoutes)
├── middleware/
│   └── modulePermission.ts                    # requireJapReceiveAccess (canAccessJapReceive)
├── routes/
│   └── japreceive.ts                         # Rotas GET /health, GET /config; adicionar novos endpoints aqui
└── services/
    └── japreceive/
        ├── index.ts                           # Ponto de entrada dos serviços do JAPReceive
        ├── INTEGRACOES.md                     # Guia de como adicionar integrações no backend
        └── (futuro: metasService.ts, cobrancaExternaService.ts, etc.)
```

### 2.3 Permissões

- **Campo no banco:** `module_permissions.can_access_jap_receive` (módulo `japfinance`).
- **Quem tem acesso:** admin sempre; usuário só se tiver `canAccessJapReceive === true` (independente de Centros de Custo).
- **Frontend:** rotas `/japreceive/*` usam `ModulePermissionGuard` com verificação de `canAccessJapReceive`.
- **Backend:** todas as rotas em `/api/japreceive` passam por `authenticateToken` e `requireJapReceiveAccess`.

---

## 3. API do JAPReceive (backend e frontend)

| Backend (rota)            | Frontend (japreceiveApi) | Descrição                          |
|---------------------------|---------------------------|------------------------------------|
| `GET /api/japreceive/health` | `getHealth()`             | Status do módulo e integrações     |
| `GET /api/japreceive/config`  | `getConfig()`             | Features e integrações ativas      |

Novos endpoints: criar em `backend/src/routes/japreceive.ts`, depois adicionar método e tipos em `services/japreceive/japreceiveApi.ts` e `services/japreceive/types.ts`.

---

## 4. Como adicionar novas funcionalidades ou integrações

1. **Nova tela ou seção no frontend:** criar componente em `modules/japreceive/components/`, registrar na sidebar e na página admin/user conforme o caso. Se depender de config do backend, usar `useJapReceiveConfig()` e `config.features.*`.
2. **Novo endpoint:** em `backend/src/routes/japreceive.ts` criar a rota; se houver lógica de negócio ou chamada a API externa, criar serviço em `backend/src/services/japreceive/` e usar variáveis de ambiente para credenciais.
3. **Novo método no frontend:** em `japreceiveApi.ts` adicionar a chamada; em `types.ts` adicionar os tipos da resposta.
4. **Integração com API externa:** implementar no backend em `services/japreceive/` (ver `INTEGRACOES.md` na pasta do backend); expor via rota em `japreceive.ts`; no frontend consumir via `japreceiveApi` e, se necessário, `integrations.config.ts` ou `GET /config`.

---

## 5. Como manter esta documentação atualizada

- **Sempre que você ou uma IA alterar a estrutura do JAPReceive:** atualize este arquivo.
  - Novas rotas (front ou back): inclua na seção 2 (estrutura) e na tabela da seção 3 se for endpoint.
  - Novos arquivos/pastas em `modules/japreceive` ou `services/japreceive`: liste na árvore correspondente.
  - Nova permissão ou regra de acesso: atualize a seção 2.3.
  - Se a arquitetura do projeto mudar (ex.: deixar de ser um único backend monolito): atualize a seção 0.
- **Convenção:** este documento é a **fonte única de verdade** para a estrutura do JAPReceive no japfinance-app; qualquer dúvida sobre “onde isso fica” ou “isso quebra algo?” deve ser respondida por este arquivo.

---

*Última atualização: referente à estrutura inicial com rotas /health e /config, hooks useJapReceiveConfig e documentação de integrações.*
