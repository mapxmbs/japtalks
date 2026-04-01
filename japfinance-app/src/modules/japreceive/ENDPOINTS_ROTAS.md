# JAPReceive – Endpoints e Rotas (verificação)

Base URL do módulo: **`/api/japreceive`** (backend).  
Mount no Express: `app.use('/api/japreceive', japreceiveRoutes)` (`backend/src/index.ts`).

Todas as rotas exigem: `authenticateToken` + `requireJapReceiveAccess` (exceto webhooks em outro router).

---

## Tabela: Backend ↔ Frontend

| Método | Rota (backend) | Método na API (frontend) | Onde é usado |
|--------|----------------|---------------------------|--------------|
| GET | `/health` | — | só backend / monitoramento (não há wrapper no `japreceiveApi`) |
| GET | `/config` | `getConfig()` | `useJapReceiveConfig` |
| GET | `/dashboard/stats` | `getDashboardStats()` | `AdminDashboard`, `AdminCollectionDashboard` |
| GET | `/cobradores` | — | só backend (lista simples; UI usa `getCobradoresResumo`) |
| GET | `/cobradores/resumo` | `getCobradoresResumo()` | `AdminCollectionPanel`, `CollaboratorsPanel`, dashboards |
| GET | `/cobradores/me/detalhe` | `getCobradorMeDetalhe()` | `UserCollectionPanel`, `MetasPanel`, `UserDashboard` |
| GET | `/cobradores/:id/detalhe` | `getCobradorDetalhe(id)` | `UserCollectionPanel` (view as), `CollaboratorDetail` |
| GET | `/cobradores/:id/notas` | `getCobradorNotas(id)` | `CollaboratorDetail` |
| PATCH | `/cobradores/:id/meta` | `patchCobradorMeta(id, payload)` | `AdminCollectionPanel`, `CollaboratorDetail` |
| GET | `/regua/tarefas` | `getTarefas()` | `UserDashboard` |
| GET | `/regua/etapas` | — | só backend (etapas da régua; UI ainda não consome) |
| GET | `/ligacoes-reativas` | `getLigacoesReativas()` | `CollectorQueue` |
| GET | `/cobrancas-semanais` | `getCobrancasSemanais()` | `CollectorQueue`, `CollectionRulerPanel` |
| GET | `/revisitas` | `getRevisitas()` | `CollectorQueue`, `CollectionRulerPanel` |
| GET | `/historicos` | `getHistoricos()` | `AdminDashboard`, `AdminCollectionDashboard` |
| POST | `/cobrancas/historico` | `postHistoricoCobranca()` | `CollectorQueue`, `CollectionRulerPanel` |
| POST | `/titulos/atribuir` | `postAtribuirTitulos()` | `CollectionRulerPanel` |
| POST | `/actions/call` | `postCall(tituloId)` | `CollectorQueue`, `CollectionRulerPanel` |
| POST | `/actions/call-webrtc` | — | só backend (WebRTC; sem cliente no app) |
| POST | `/actions/send-message` | `postSendMessage(tituloId, options?)` | `CollectorQueue`, `CollectionRulerPanel` |
| GET/POST/PATCH/DELETE | `/avisos` | `getAvisos`, `postAviso`, `patchAviso`, `deleteAviso` | `NoticeBoard` |
| GET/POST/PATCH | `/notas` | `getNotas`, `postNota`, `patchNota` | `NotasPanel` |
| GET | `/serasa/titulos` | `getSerasaTitulos()` | `SerasaPanel` |
| POST | `/serasa/incluir` | `postSerasaIncluir(tituloId)` | `SerasaPanel` (ações manuais/admin) |
| POST | `/serasa/excluir` | `postSerasaExcluir(tituloId, motivoExclusaoId?)` | `SerasaPanel` (retirada) |
| GET | `/serasa/consulta/:documento` | `getSerasaConsulta(documento, tipoPessoa?, codigoProduto?)` | `SerasaPanel` (detalhes) |
| GET | `/serasa/naturezas` | `getSerasaNaturezas()` | fluxos de inclusão |
| GET | `/serasa/motivos-exclusao` | `getSerasaMotivosExclusao()` | fluxos de exclusão |
| GET | `/titulos` … | `getTitulos`, `getTipoDocumentoOptions` | `TitulosPanel` |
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

Rotas Serasa também validam permissão de seção (`canAccessJapReceiveSerasa`), além de admin global.

---

## Frontend – Arquivos

- **Cliente HTTP:** `japfinance-app/src/services/japreceive/japreceiveApi.ts`
- **Tipos:** `japfinance-app/src/services/japreceive/types.ts`
- **Hook de config:** `japfinance-app/src/modules/japreceive/hooks/useJapReceiveConfig.ts`

---

## Rotas do app (React Router)

- `/japreceive` – landing + seções (`?section=…`)
- `/japreceive/admin`, `/japreceive/user`, `/japreceive/user/me` → redirecionam para `/japreceive`
- `/japreceive/user/:userId` – admin “ver como” cobrador (`JapReceiveViewAsGuard`)

Guard ativo no código: `JapReceiveViewAsGuard` (`pages/JapReceiveRedirect.tsx`).
