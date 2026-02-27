# JAPReceive – Campo Cobrança

Documentação e planejamento do **campo Cobrança** do módulo JAPReceive: estado atual, estrutura de código, permissões e integrações futuras.

---

## 1. O que é o campo Cobrança

O **Cobrança** é a área do JAPReceive voltada à **gestão ativa de cobrança**: filas de títulos, metas por cobrador, ligações, disparos de mensagens e registro de atividades. É um dos itens da sidebar única do módulo (junto com Dashboard, Títulos, Recebíveis, Conciliação, Baixas, Serasa, Jurídico e Auditoria).

- **Foco atual:** telas de administrador e de cobrador (metas, fila, regras, avisos, revisita, metas, notas).
- **Foco futuro:** integração com **GoTo** (ligação e chat), **Salesforce Marketing Cloud** (disparo automático de SMS, e-mail e mensagens) e **Sispro** (consulta de títulos no ERP).
- **Especificação executável (backend):** régua em 17 etapas, integrações, modelo de dados, jobs e governança estão em **`docs/REGUA_COBRANCA.md`** (v2 alinhado para backend).

---

## 2. Fluxo de acesso e telas

### 2.1 Entrada no módulo

1. Usuário acessa o JAPFinance e escolhe o módulo **JAPReceive** (ou navega para `/japreceive`).
2. A rota `/japreceive` exibe a **landing** com a sidebar de 9 itens e, na seção **Cobrança**, a tela de escolha entre dois perfis.

### 2.2 Tela de escolha (Cobrança)

- **Componente:** `CobrancaChoiceView.tsx`
- **Rota:** conteúdo exibido quando o usuário está em `/japreceive` e a seção ativa da sidebar é **Cobrança**.
- **Comportamento:** dois cards lado a lado:
  - **Administrador** – acesso ao painel de administração (regras, colaboradores, métricas).
  - **Usuário** – acesso ao painel do cobrador (minhas regras, fila, metas, revisita, notas).
- A habilitação de cada card depende das permissões no Sistema Admin (ver seção 4).

### 2.3 Painéis após a escolha

| Perfil      | Rota             | Componente principal      | Conteúdo resumido |
|------------|-------------------|---------------------------|-------------------|
| Administrador | `/japreceive/admin` | `AdminCollectionPanel.tsx` | Regras de Cobrança, colaboradores, EPT, avisos, dashboard, relatórios, régua. |
| Usuário (Cobrador) | `/japreceive/user` | `UserCollectionPanel.tsx` | Minhas Regras de Cobrança, meta mensal, fila do cobrador, dashboard, relatórios, revisita, metas, notas. |

Em ambas as telas há **seta “voltar”** ao lado do título, que retorna para a tela de escolha (`/japreceive`).

### 2.4 Sidebar única

- **Componente:** `JapReceiveSidebar.tsx` (constante `JAPRECEIVE_MENU_ITEMS`).
- Itens: Dashboard, Títulos, **Cobrança**, Recebíveis, Conciliação, Baixas, Serasa, Jurídico, Auditoria.
- Na seção **Cobrança** é exibido o conteúdo descrito acima; nos demais itens, por enquanto, é exibida a tela **Em Desenvolvimento** (`EmDesenvolvimentoView.tsx`).

---

## 3. Onde está no código (Cobrança)

| Arquivo | Responsabilidade |
|--------|-------------------|
| `pages/JapReceiveLandingPage.tsx` | Página em `/japreceive`; renderiza `CobrancaChoiceView` quando seção = Cobrança. |
| `pages/JapReceiveAdminPage.tsx`   | Página em `/japreceive/admin`; em Cobrança renderiza `AdminCollectionPanel`. |
| `pages/JapReceiveUserPage.tsx`    | Página em `/japreceive/user`; em Cobrança renderiza `UserCollectionPanel`. |
| `components/CobrancaChoiceView.tsx` | Dois cards (Administrador / Usuário); navega para `/japreceive/admin` ou `/japreceive/user`. |
| `components/AdminCollectionPanel.tsx` | Painel admin: regras, colaboradores, avisos, botão voltar para `/japreceive`. |
| `components/UserCollectionPanel.tsx`  | Painel cobrador: metas, fila, dashboard, revisita, metas, notas, botão voltar para `/japreceive`. |
| `components/JapReceiveSidebar.tsx`    | Sidebar com 9 itens; id da seção Cobrança = `collection`. |
| `components/CollectorQueue.tsx`       | Tela “Fila do Cobrador” (aberta a partir do painel usuário). |

Rotas em `japfinance-app/src/App.tsx`: `/japreceive`, `/japreceive/admin`, `/japreceive/user`, protegidas por `ModulePermissionGuard` e, no caso de admin/user, por `JapReceiveAdminGuard` e `JapReceiveUserGuard` (definidos em `JapReceiveRedirect.tsx`).

---

## 4. Permissões (Sistema Admin)

No **Sistema Admin**, no módulo **JAPFinance**, ao selecionar **JAPReceive** aparecem as **Permissões por Rota**. Uma delas é **Cobrança**, com tratamento especial:

- **Toggle Cobrança:** habilita ou não o acesso à área de Cobrança.
- **Sub-opções (quando Cobrança está ativo):**
  - **Administrador** – permissão para ver o painel de administração (`canAccessJapReceiveAdmin`).
  - **Usuário (Cobrador)** – sempre disponível quando Cobrança está ativo; quem não tem “Administrador” usa apenas o painel do cobrador.

No backend, os campos em `ModulePermission` (Prisma) incluem `canAccessJapReceive` (acesso à Cobrança) e `canAccessJapReceiveAdmin` (acesso ao painel admin). O frontend usa esses valores para habilitar os cards na `CobrancaChoiceView` e para os guards das rotas `/japreceive/admin` e `/japreceive/user`.

---

## 5. Planejamento futuro – Integrações

### 5.1 Visão geral

A ideia é que o **campo Cobrança** use três integrações externas:

| Sistema | Papel na Cobrança |
|--------|--------------------|
| **Sispro (ERP)** | Fonte dos **títulos**: APIs para puxar títulos/recebíveis do banco do Sispro (o que cobrar, vencimentos, clientes). |
| **GoTo (GoTo Connect)** | **Ligação e chat**: gestão de chamadas (click-to-call, registro) e canal de comunicação (SMS/chat) durante a cobrança. |
| **Salesforce Marketing Cloud** | **Disparo automático**: SMS, e-mails e mensagens em massa ou transacionais (lembretes, acordos, campanhas). |

Fluxo desejado: **Sispro** fornece os títulos → **JAPReceive (Cobrança)** orquestra filas e metas → **GoTo** para ligar e conversar → **Marketing Cloud** para disparos automáticos.

### 5.2 Sispro (ERP)

- **Objetivo:** obter títulos a receber (recebíveis) do banco de dados do Sispro.
- **Ação:** solicitar/desenhar APIs (ou mecanismo equivalente) ao Sispro para consulta de títulos (ex.: por cliente, vencimento, status).
- **No JAPReceive:** módulos **Títulos** e **Recebíveis** consumirão esses dados; a **Cobrança** usará essa base para montar a fila de cobrança e histórico.
- **Backend:** novos endpoints ou jobs em `backend/src/services/japreceive/` (ou módulo dedicado) que chamem o Sispro e persistam/atualizem o que for necessário no JAPHub.

### 5.3 GoTo (GoTo Connect)

- **APIs relevantes:**
  - **Ligação:** Devices and Calls API (fazer/receber chamadas), Voice Admin API (números), Call Events (relatórios). Uso: click-to-call na fila de cobrança, screen pop com dados do título/cliente, registro de chamadas.
  - **Mensagens:** Messaging API (SMS/MMS) para contato com o devedor durante a cobrança (conversas curtas, lembretes).
- **No JAPReceive:** botões/ações “Ligar” e “Enviar SMS” (ou “Chat”) nas telas de Cobrança (fila, detalhe do título), com chamadas ao backend que por sua vez chamam as APIs da GoTo.
- **Backend:** serviço de integração GoTo (OAuth, criação de chamadas, envio de SMS), exposto via rotas em `/api/japreceive` ou subcaminho dedicado.

### 5.4 Salesforce Marketing Cloud

- **Objetivo:** disparo automático de SMS, e-mails e mensagens (campanhas, lembretes de vencimento, pós-acordo).
- **Uso típico:** Journey Builder / Automation Studio + APIs REST para envio e eventos; sincronização de contatos (e-mail, celular) a partir do Sispro ou do JAPReceive.
- **No JAPReceive:** a Cobrança pode registrar “eventos” (ex.: título venceu, acordo firmado) que o backend envia ao Marketing Cloud; ou o backend dispara campanhas/emails transacionais via API.
- **Backend:** serviço de integração Marketing Cloud (autenticação Server-to-Server ou OAuth, chamadas REST), usado por jobs automáticos e/ou por ações disparadas a partir da Cobrança.

### 5.5 Ordem sugerida de implementação

1. **Sispro:** definir contrato das APIs de títulos; implementar consumo no backend e alimentar Títulos/Recebíveis (e fila de Cobrança).
2. **GoTo:** implementar integração de ligação (click-to-call, screen pop) e, em seguida, SMS/chat (Messaging API).
3. **Marketing Cloud:** conectar disparos automáticos (e-mail/SMS) a eventos e dados já existentes no JAPReceive (títulos, clientes, vencimentos).

---

## 6. Referências

- **Estrutura geral do JAPReceive:** `ESTRUTURA_INTEGRACOES.md` (mesma pasta).
- **Rotas e guards:** `japfinance-app/src/App.tsx`, `pages/JapReceiveRedirect.tsx`.
- **Permissões (backend):** `backend/prisma/schema.prisma` (model `ModulePermission`), `backend/src/routes/modulePermissions.ts`.
- **Permissões (Sistema Admin):** `sistema_admin/src/pages/Permissions.tsx` (bloco JAPReceive, Cobrança com sub-opções Admin/Usuário).

Documento criado para o módulo JAPReceive – campo Cobrança. Atualize este arquivo conforme as integrações forem implementadas.
