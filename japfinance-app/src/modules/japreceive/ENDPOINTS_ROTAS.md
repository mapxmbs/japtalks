# JAPReceive – Endpoints e Rotas (verificação)

Base URL do módulo: **`/api/japreceive`** (backend).  
Mount no Express: `app.use('/api/japreceive', japreceiveRoutes)` (`backend/src/index.ts`).

Todas as rotas exigem: `authenticateToken` + `requireJapReceiveAccess` (exceto webhooks em outro router).

---

## Tabela: Backend ↔ Frontend

| Método | Rota (backend) | Método na API (frontend) | Onde é usado |
|--------|----------------|---------------------------|--------------|
| GET | `/health` | `getHealth()` | — (monitoramento) |
| GET | `/config` | `getConfig()` | `useJapReceiveConfig` |
| GET | `/dashboard/stats` | `getDashboardStats()` | `AdminDashboard` |
| GET | `/cobradores` | `getCobradores()` | `JapReceiveUserSelectorPage` |
| GET | `/cobradores/resumo` | `getCobradoresResumo()` | `AdminCollectionPanel`, `CollaboratorsPanel` |
| GET | `/cobradores/me/detalhe` | `getCobradorMeDetalhe()` | `UserCollectionPanel`, `MetasPanel`, `UserDashboard` |
| GET | `/cobradores/:id/detalhe` | `getCobradorDetalhe(id)` | `UserCollectionPanel` (view as), `CollaboratorDetail` |
| PATCH | `/cobradores/:id/meta` | `patchCobradorMeta(id, payload)` | `CollaboratorDetail` (editar meta/notas) |
| GET | `/regua/tarefas` | `getTarefas()` | `CollectorQueue`, `UserDashboard` |
| GET | `/regua/etapas` | `getReguaEtapas()` | — (disponível para `CollectionRulerPanel` quando precisar) |
| GET | `/ligacoes-reativas` | `getLigacoesReativas()` | `CollectorQueue` |
| POST | `/actions/call` | `postCall(tituloId)` | — (click-to-call; usar na fila quando implementar botão ligar) |
| POST | `/actions/send-message` | `postSendMessage(tituloId, options?)` | — (envio manual; usar quando implementar botão enviar) |
| POST | `/integrations/sispro/titulos/batch` | — | n8n / integração externa |
| POST | `/integrations/sispro/titulos/baixas` | — | n8n / integração externa |
| GET | `/teste/titulos` | — | Teste/N8N (query params: limit, status, diasMin, diasMax) |

---

## Rotas que exigem admin (canAccessJapReceiveAdmin)

- `GET /cobradores` (lista de cobradores)
- `GET /cobradores/resumo`
- `GET /cobradores/:id/detalhe` (quando `id !== 'me'`)
- `PATCH /cobradores/:id/meta`

As demais rotas listadas acima exigem apenas acesso ao módulo (`requireJapReceiveAccess`).

---

## Frontend – Arquivos

- **Cliente HTTP:** `japfinance-app/src/services/japreceive/japreceiveApi.ts`
- **Tipos:** `japfinance-app/src/services/japreceive/types.ts`
- **Hook de config:** `japfinance-app/src/modules/japreceive/hooks/useJapReceiveConfig.ts`

---

## Rotas do app (React Router)

- `/japreceive` – landing (escolha Admin / Usuário)
- `/japreceive/admin` – painel admin (Cobrança → `AdminCollectionPanel`, etc.)
- `/japreceive/user` – entrada área usuário (redireciona ou selector)
- `/japreceive/user/me` – “Minhas Regras”, dashboard, metas, fila
- `/japreceive/user/:userId` – admin vendo cobrador (view as)

Guards: `JapReceiveAdminGuard`, `JapReceiveUserGuard`, `JapReceiveViewAsGuard` (`JapReceiveRedirect.tsx`).
