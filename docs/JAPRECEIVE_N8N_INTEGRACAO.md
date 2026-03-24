# Integração n8n com a API JAPReceive

Este guia explica como conectar o **n8n** à API do módulo **JAPReceive (Cobrança)** do JAPHub.

---

## 1. Visão geral

- **Base URL da API:** `http://localhost:3001/api` (ou a URL do seu backend em produção).
- **Autenticação:** a maior parte dos endpoints do JAPReceive exige **JWT (Bearer token)**.
- **Fluxos possíveis:**
  - **n8n → JAPReceive:** o n8n chama a API (ler títulos, importar SISPRO, listar cobradores, etc.).
  - **JAPReceive → n8n:** o backend pode chamar webhooks do n8n (GoTo, Marketing Cloud, etc.) via variáveis de ambiente.

---

## 2. Autenticação (obter o token)

Todos os endpoints em `/api/japreceive/*` passam pelo middleware de autenticação. É necessário enviar o header:

```http
Authorization: Bearer <seu_token_jwt>
```

### 2.1 Obter o token via login

**Endpoint:** `POST /api/auth/login`  
**Body (JSON):**

```json
{
  "email": "seu_usuario@exemplo.com",
  "password": "sua_senha"
}
```

**Resposta de sucesso (200):**

```json
{
  "success": true,
  "user": { "id": "...", "name": "...", "email": "..." },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

Use o valor de `token` no header `Authorization: Bearer <token>` nas próximas chamadas.

### 2.2 No n8n: como usar o token

**Opção A – Token fixo (usuário de serviço)**  
1. Faça login uma vez (pelo front ou Postman) com um usuário que tenha acesso ao JAPReceive.  
2. Copie o `token` da resposta.  
3. No n8n, em cada nó **HTTP Request** que chamar a API, defina:
   - **Header:** `Authorization` = `Bearer <token_colado>`  
   Ou use **Credentials** do n8n (tipo “Header Auth”) com o valor `Bearer <token>`.

**Opção B – Obter token dentro do workflow**  
1. Primeiro nó: **HTTP Request**  
   - Method: `POST`  
   - URL: `http://localhost:3001/api/auth/login`  
   - Body (JSON): `{ "email": "{{ $env.API_EMAIL }}", "password": "{{ $env.API_PASSWORD }}" }`  
2. Nós seguintes: usar `{{ $json.token }}` no header `Authorization: Bearer {{ $json.token }}` (ou salvar em variável e reutilizar).

O usuário usado no login precisa ter **acesso ao módulo JAPReceive** (permissão no JAPHub).

---

## 3. Endpoints úteis para o n8n

Abaixo, **URL** é sempre relativa à base (ex.: `http://localhost:3001/api`). Em todos, use **Authorization: Bearer &lt;token&gt;** exceto onde indicado.

### 3.1 Health e config (teste de conectividade)

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| GET | `/japreceive/health` | Sim | Health check do módulo |
| GET | `/japreceive/config` | Sim | Configuração (features, integrações) |

### 3.2 Títulos (régua de cobrança)

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| GET | `/japreceive/teste/titulos` | Sim | Lista títulos para N8N (dados reais). Query: `limit`, `status`, `diasMin`, `diasMax` |

**Exemplo de URL com query:**  
`http://localhost:3001/api/japreceive/teste/titulos?limit=50&diasMin=0&diasMax=90`

**Resposta:** `{ "success": true, "data": [ ... ], "total": 123 }`

### 3.3 Enviar títulos para o JAPReceive (importação em lote)

Para **enviar títulos** do n8n (ou de outro sistema) para o JAPReceive, use:

**Endpoint:** `POST /api/japreceive/integrations/sispro/titulos/batch`  
**Header:** `Authorization: Bearer <seu_token>`  
**Content-Type:** `application/json`

**Body (JSON):**

```json
{
  "origem": "n8n",
  "titulos": [
    {
      "externalId": "TIT-001",
      "numeroTitulo": "12345",
      "parcela": "1/3",
      "valor": 1500.00,
      "saldo": 1500.00,
      "dataVencimento": "2025-03-15",
      "statusFinanceiro": "ABERTO",
      "diasAtraso": 5,
      "cliente": {
        "externalId": "CLI-001",
        "nome": "Cliente Exemplo Ltda",
        "cpfCnpj": "12.345.678/0001-90",
        "contatos": [
          {
            "email": "contato@cliente.com",
            "telefone": "11999998888",
            "whatsapp": "11999998888",
            "consentWhatsapp": true,
            "consentEmail": true
          }
        ]
      }
    }
  ]
}
```

**Campos obrigatórios por título:**

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `externalId` | string | Sim | ID único do título no sistema de origem (ERP/SISPRO). Usado para atualizar se já existir. |
| `numeroTitulo` | string | Sim | Número do título. |
| `valor` | number | Sim | Valor do título. |
| `dataVencimento` | string | Sim | Data de vencimento (ex.: `"2025-03-15"` ou ISO). |
| `statusFinanceiro` | string | Sim | Ex.: `ABERTO`, `PAGO`, `NEGATIVADO`. |
| `cliente.nome` | string | Sim | Nome do cliente. |
| `cliente.externalId` | string | Não | ID do cliente no sistema de origem. |
| `cliente.cpfCnpj` | string | Não | CPF/CNPJ. |
| `cliente.contatos` | array | Não | Lista de contatos (email, telefone, whatsapp, consentimentos). |

**Campos opcionais por título:** `parcela`, `filial`, `estabelecimento`, **`nomeEmpresa`** (nome da empresa; ex.: mapear do Supabase `nome_empresa` para exibir "Empresa" no modal de cobrança em vez do código de estabelecimento), `tipoDocumento` (ex.: DUP, NF, BOLETO), `numeroDocumento` (para exibição; se omitido usa `numeroTitulo`), `saldo` (default = valor), `diasAtraso`. Os campos `estabelecimento`, `nomeEmpresa`, `tipoDocumento` e `numeroDocumento` são gravados no banco.

**Resposta de sucesso (200):**

```json
{
  "success": true,
  "processed": 1
}
```

O backend cria ou atualiza **cliente**, **contatos** e **título** na base do JAPReceive e associa o título à régua de cobrança.

---

### 3.4 Integração SISPRO – Baixas

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| POST | `/japreceive/integrations/sispro/titulos/baixas` | Sim | Registrar baixas (payload específico SISPRO) |

Body: `{ "baixas": [ { "externalId": "...", "dataBaixa": "2025-03-01", "statusFinanceiro": "PAGO", "valorPago": 1500 } ] }`.

### 3.5 Cobradores e metas (admin)

Exigem usuário com permissão de **admin do JAPReceive** (ou admin global).

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| GET | `/japreceive/cobradores` | Sim (admin) | Lista cobradores |
| GET | `/japreceive/cobradores/resumo` | Sim (admin) | Resumo (meta, arrecadado, notas, foco do dia, etc.) |
| GET | `/japreceive/cobradores/:id/detalhe` | Sim (admin) | Detalhe de um cobrador |
| PATCH | `/japreceive/cobradores/:id/meta` | Sim (admin) | Atualizar meta, notas, foco do dia, agenda, ações |

### 3.6 Avisos e notas

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| GET | `/japreceive/avisos` | Sim | Listar avisos do mural |
| POST | `/japreceive/avisos` | Sim (admin) | Criar aviso (body: `title`, `content`) |
| GET | `/japreceive/notas` | Sim | Listar notas do cobrador logado |
| POST | `/japreceive/notas` | Sim | Criar nota (body: `data`, `horario`, `descricao`, `status`) |

### 3.7 Régua e tarefas

| Método | URL | Auth | Descrição |
|--------|-----|------|-----------|
| GET | `/japreceive/regua/etapas` | Sim | Listar etapas da régua |
| GET | `/japreceive/regua/tarefas` | Sim | Tarefas do cobrador logado |
| GET | `/japreceive/ligacoes-reativas` | Sim | Ligações reativas (cliente ligou) |

---

## 4. Exemplo de workflow no n8n

### 4.1 Listar títulos (GET) com token fixo

1. **Nó 1 – HTTP Request**
   - Method: `GET`
   - URL: `http://localhost:3001/api/japreceive/teste/titulos`
   - Query Parameters (opcional): `limit` = 50, `diasMin` = 0, `diasMax` = 60
   - **Authentication:** None (ou “Predefined Credential” se criou)
   - **Headers:**
     - Name: `Authorization`  
     - Value: `Bearer SEU_TOKEN_AQUI`

2. Saída: `$json.data` = array de títulos; `$json.total` = total.

### 4.2 Obter token e depois listar títulos

1. **Nó 1 – HTTP Request (Login)**
   - Method: `POST`
   - URL: `http://localhost:3001/api/auth/login`
   - Body Content Type: JSON
   - Body: `{ "email": "usuario@exemplo.com", "password": "senha" }`

2. **Nó 2 – HTTP Request (Títulos)**
   - Method: `GET`
   - URL: `http://localhost:3001/api/japreceive/teste/titulos?limit=50`
   - Headers:  
     - `Authorization` = `Bearer {{ $node["HTTP Request"].json.token }}`  
     (ajuste o nome do nó se for diferente de "HTTP Request")

Assim o n8n obtém o token e usa na chamada ao JAPReceive.

---

### 4.3 Enviar títulos para o JAPReceive (importação em lote)

Para **enviar títulos** do n8n para o JAPReceive:

1. **Obter o token** (igual ao fluxo acima): um nó **HTTP Request** com `POST` em `https://SUA_URL/api/auth/login` e body `{ "email": "...", "password": "..." }`.

2. **Nó HTTP Request – Importar títulos**
   - **Method:** `POST`
   - **URL:** `https://SUA_URL/api/japreceive/integrations/sispro/titulos/batch`  
     (troque `SUA_URL` pela sua URL ngrok ou produção)
   - **Authentication:** None
   - **Headers:**  
     - `Authorization` = `Bearer {{ $node["NomeDoNoLogin"].json.token }}`  
     - `Content-Type` = `application/json`
   - **Body Content Type:** JSON
   - **Body:** um JSON no formato abaixo (pode montar a partir de um nó anterior, ex. Google Sheets ou outro ERP):

```json
{
  "origem": "n8n",
  "titulos": [
    {
      "externalId": "TIT-001",
      "numeroTitulo": "12345",
      "valor": 1500.00,
      "dataVencimento": "2025-03-15",
      "statusFinanceiro": "ABERTO",
      "diasAtraso": 0,
      "cliente": {
        "nome": "Cliente Exemplo Ltda",
        "cpfCnpj": "12.345.678/0001-90",
        "contatos": [
          {
            "email": "contato@cliente.com",
            "whatsapp": "11999998888",
            "consentWhatsapp": true
          }
        ]
      }
    }
  ]
}
```

3. **Executar o workflow.** A resposta será `{ "success": true, "processed": N }`. Os títulos aparecem no JAPReceive (régua de cobrança) e podem ser atribuídos aos cobradores.

**Dica:** se os títulos vêm de uma planilha ou de outro sistema, use um nó **Code** ou **Set** no n8n para montar o array `titulos` no formato acima e passe esse objeto no body do HTTP Request.

---

### 4.4 Passo a passo: fluxo completo quando a query já existe

Quando você **já tem um nó no n8n que executa a query** (MySQL, Postgres, etc.) e cada linha traz os campos do SISPRO (ex.: `externalIdTitulo`, `DT_VCTO_CONSIDERADO`, `QT_DIA_VENCIDO_CALC`, `CD_PESSOA`, `NM_DENOMINACAO`, `VALOR`, `TELEFONE`, `EMAIL`, etc.), siga estes passos:

#### Visão do fluxo

```
[Query SISPRO] → [Code: montar payload] → [Login] → [POST batch]
```

#### Passo 1 – Nó da query (já existente)

- Mantenha seu nó que executa a query (ex.: **MySQL** ou **PostgreSQL**).
- Cada **item** de saída = uma linha com os campos da query (ex.: `externalIdTitulo`, `DT_VCTO_CONSIDERADO`, `CD_PESSOA`, `NM_FANTASIA`, `VALOR`, `TELEFONE`, `EMAIL`, etc.).
- Conecte a saída deste nó ao próximo (Code).

#### Passo 2 – Nó Code (transformar no formato da API)

- Adicione um nó **Code**.
- **Mode:** Run Once for All Items (para juntar todas as linhas em um único payload).
- Cole o código abaixo e **ajuste os nomes das colunas** se na sua query forem diferentes (ex.: `VL_TITULO` em vez de `VALOR`).

```javascript
const items = $input.all();
const titulos = items.map((item, index) => {
  const j = item.json;

  const telefone = j.TELEFONE || [j.AN_FON_1, j.AN_FON_2, j.AN_FON_3].filter(Boolean).join('') || undefined;
  const externalId = j.externalIdTitulo || `${j.CD_PESSOA}-${(j.DT_VCTO_CONSIDERADO || '').slice(0, 10)}-${index}`;
  const valor = Number(j.VALOR ?? j.VL_TITULO ?? 0);
  const statusFinanceiro = (j.STATUS_FINANCEIRO || j.STATUS || 'ABERTO').toString().toUpperCase();

  return {
    externalId,
    numeroTitulo: String(j.NUMERO_TITULO ?? j.NR_DOC ?? externalId),
    numeroDocumento: j.CD_DOCUM_NR_TIT != null ? String(j.CD_DOCUM_NR_TIT) : (j.NUMERO_TITULO ?? j.NR_DOC ?? externalId),
    tipoDocumento: j.CD_DOCUM_TIT ?? j.TIPO_DOCUMENTO ?? undefined,
    estabelecimento: j.CD_ESTAB ?? j.ESTABELECIMENTO ?? j.SC_ESTAB ?? undefined,
    parcela: j.PARCELA || j.NR_PARCELA,
    valor,
    saldo: j.SALDO != null ? Number(j.SALDO) : valor,
    dataVencimento: (j.DT_VCTO_CONSIDERADO || '').slice(0, 10),
    statusFinanceiro,
    diasAtraso: j.QT_DIA_VENCIDO_CALC != null ? Number(j.QT_DIA_VENCIDO_CALC) : undefined,
    cliente: {
      externalId: j.CD_PESSOA,
      nome: (j.NM_FANTASIA || j.NM_DENOMINACAO || '').trim(),
      cpfCnpj: j.AN_CGC_CPF,
      contatos: [{
        email: j.EMAIL || undefined,
        telefone: telefone || undefined,
        whatsapp: (j.CELULAR || telefone) || undefined,
        consentWhatsapp: true,
        consentEmail: true,
      }].filter(c => c.email || c.telefone || c.whatsapp),
    },
  };
});

const payload = { origem: 'n8n', titulos };
return [{ json: { ...payload, bodyJson: JSON.stringify(payload) } }];
```

- A saída será **um único item** com `origem`, `titulos` e **`bodyJson`** (string JSON) para usar no body do POST.
- **Importante:** use sempre **`nome`** no cliente (não `name`); a API espera `cliente.nome`.

#### Passo 3 – Nó HTTP Request (Login)

- Adicione um nó **HTTP Request**.
- **Method:** `POST`
- **URL:** `http://localhost:3001/api/auth/login` (ou a URL do seu backend).
- **Body Content Type:** JSON
- **Body:**
  ```json
  { "email": "seu_usuario@exemplo.com", "password": "sua_senha" }
  ```
- Use um usuário que tenha **acesso ao módulo JAPReceive**.
- Não é obrigatório conectar a entrada deste nó ao Code; o Login pode ser o primeiro nó do fluxo (Schedule/Trigger → Login → depois usar token no POST). Se preferir, coloque o **Schedule/Trigger** no início, depois Login, depois Query, depois Code, depois POST batch.

#### Passo 4 – Nó HTTP Request (POST batch)

- Adicione outro **HTTP Request**.
- **Method:** `POST`
- **URL:** `http://localhost:3001/api/japreceive/integrations/sispro/titulos/batch` (ou sua URL ngrok)
- **Headers:**
  - `Authorization` = `Bearer {{ $node["NomeDoNoLogin"].json.token }}`  
    (substitua `NomeDoNoLogin` pelo nome do nó de login)
  - `Content-Type` = `application/json`
- **Send Body:** Yes
- **Body Content Type:** Raw (para evitar erro "JSON parameter needs to be valid JSON")
- **Body:**  
  `{{ $node["NomeDoNoCode"].json.bodyJson }}`  
  (substitua `NomeDoNoCode` pelo nome do nó Code; use a propriedade **bodyJson** que é o JSON em string)

Assim o body enviado é o JSON válido em string, e o header `Content-Type: application/json` garante que a API interprete corretamente.

#### Ordem recomendada dos nós

1. **Trigger** (Schedule ou Manual).
2. **HTTP Request (Login)** – obtém o token.
3. **Sua Query** – busca os títulos no SISPRO/banco.
4. **Code** – transforma os items no formato `{ origem, titulos }`.
5. **HTTP Request (POST batch)** – envia para a API usando o token do passo 2 e o body do passo 4.

No nó 5, use **Send Input Data** = Yes (ou equivalente) para que o n8n envie o JSON do nó Code no body; e no header de Authorization use a referência ao nó de Login para pegar `token`.

#### Resposta esperada

- **200:** `{ "success": true, "processed": N }` — N títulos criados/atualizados no JAPReceive.
- **4xx:** payload inválido ou token expirado; verifique o body e o login.

#### Mapeamento rápido (query → API)

| Coluna na sua query    | Campo no payload       | Coluna no banco          |
|------------------------|------------------------|--------------------------|
| `externalIdTitulo`     | `externalId`           | `external_id`            |
| `CD_DOCUM_TIT`         | `tipoDocumento`        | `tipo_documento`         |
| `CD_ESTAB`             | `estabelecimento`      | `estabelecimento`        |
| `CD_DOCUM_NR_TIT`      | `numeroDocumento`      | `numero_documento`       |
| `DT_VCTO_CONSIDERADO`  | `dataVencimento`       | `vencimento`             |
| `QT_DIA_VENCIDO_CALC`  | `diasAtraso`           | `dias_atraso`            |
| `VALOR` / `VL_TITULO`  | `valor`                | `valor`                  |
| `CD_PESSOA`            | `cliente.externalId`   | (cliente)                |
| `NM_FANTASIA` / `NM_DENOMINACAO` | `cliente.nome` | (cliente)                |
| `AN_CGC_CPF`           | `cliente.cpfCnpj`      | (cliente)                |
| `TELEFONE` / `EMAIL`   | `cliente.contatos[0]`  | (contato)                |

Se a sua query usar outros nomes (ex.: `TIPO_DOC`, `ESTAB`), ajuste no Code: `tipoDocumento: j.CD_DOCUM_TIT ?? j.TIPO_DOC ?? undefined` e assim por diante.

---

## 5. JAPReceive chamando o n8n (webhooks) e GoTo direto

O backend já está preparado para **chamar** URLs do n8n em alguns fluxos (ex.: GoTo, Marketing Cloud). Isso é configurado por **variáveis de ambiente**, não pela API REST.

Exemplos (no `.env` do backend) – **modo legado via webhook n8n**:

- **GoTo (click-to-call / envio de mensagem) via n8n:**
  - `GOTO_CLICK_TO_CALL_WEBHOOK_URL` = URL do webhook n8n que inicia a chamada
  - `GOTO_SEND_MESSAGE_WEBHOOK_URL` = URL do webhook n8n que envia mensagem
  - `GOTO_ACCESS_TOKEN` = (opcional) token que o backend envia ao n8n para autenticação

- **Marketing Cloud (envio):**
  - Webhook configurado no serviço de dispatch (ver código em `marketingCloudDispatchService.ts`) para onde o backend envia o payload; o n8n pode ser essa URL.

No n8n você cria um **Webhook** (trigger) que recebe POST nesses endereços e processa o body conforme o contrato usado pelo backend (ver implementação em `gotoService.ts` e rotas em `japreceiveWebhooks.ts`).

### 5.1 GoTo Connect – Integração direta (sem n8n)

Além do modo webhook, o JAPReceive suporta integração **direta** com a API do GoTo Connect (click-to-call + mensagens) usando OAuth 2.0.

Resumo:

- Rotas de setup OAuth:
  - `GET /api/japreceive/goto/authorize` – redireciona para o consentimento do GoTo.
  - `GET /api/japreceive/goto/callback` – recebe o `code` e troca por tokens.
- Serviço `backend/src/services/japreceive/gotoAuthService.ts` gerencia `access_token`/`refresh_token` em memória e faz refresh automático.
- Serviço `backend/src/services/japreceive/gotoService.ts` faz:
  - `POST https://api.goto.com/calls/v2/calls` com body `{ "dialString": "+55...", "from": { "lineId": "<UUID>" } }` (202 Accepted → `initiatorId`).
  - `POST https://api.goto.com/messaging/v1/messages` (enviar WhatsApp/SMS).
- Frontend chama:
  - `POST /api/japreceive/actions/call` (botão **Ligar**).
  - `POST /api/japreceive/actions/send-message` (botão **WhatsApp**).
- **Diagnóstico 403 no Call Events Report:** `GET /api/japreceive/admin/goto/diagnostico` (Bearer, admin JAP) — testa `users/v1/users`, `admin/rest/v1/me` (contas do token) e `report-summaries`. Ajuda a ver **accountKey errado** vs **falta de super admin** na conta GoTo.
- **Histórico bruto de ligações (estilo “Histórico e integridade” — De/Para, Entrada/Saída, duração, MOS quando houver):**
  - Admin (toda a conta, agregado do relatório): `GET /api/japreceive/admin/goto/call-events?limit=200`
  - Só um cobrador (precisa `lineId` no mapa): `GET /api/japreceive/admin/goto/call-events?cobradorId=<uuid-user-jap>&limit=100`
  - **Usuário logado (só a própria linha):** `GET /api/japreceive/me/goto-historico?limit=100`
  - Todas exigem Bearer + acesso JAPReceive; admin nas rotas `/admin/...`. Para qualidade/detalhes completos: `GOTO_REPORT_FETCH_FULL=true` e opcional `GOTO_REPORT_ENRICH_MAX` (ver `.env.example`).

Variáveis relevantes para o modo direto:

- `GOTO_CLIENT_ID`
- `GOTO_CLIENT_SECRET`
- `GOTO_ACCOUNT_KEY`
- `GOTO_ACCESS_TOKEN`
- `GOTO_REFRESH_TOKEN`
- `GOTO_REDIRECT_URI` (ex.: `http://localhost:3001/api/japreceive/goto/callback`)
- `GOTO_LINE_ID` – UUID da linha (`GET /users/v1/users` → `lines[].id`); obrigatório para discar pela API.
- `GOTO_CALLER_NUMBER` – legado / referência; discagem usa `GOTO_LINE_ID`.
- `GOTO_MESSAGING_FROM` – número de envio (WhatsApp/SMS) no GoTo.
- `GOTO_SCOPE` – escopos OAuth (separados por espaço). Para **Call Events Report** (`report-summaries`), a doc GoTo pede **`cr.v1.read`** e **`call-events.v1.notifications.manage`**; sem o segundo costuma retornar **403 UNAUTHORIZED**. Atualize o client em [developer.goto.com](https://developer.goto.com), ajuste `GOTO_SCOPE` e **refaça** `/api/japreceive/goto/authorize` com usuário **Admin** da conta GoTo.

---

## 6. Resumo rápido

| O que você quer | Onde |
|-----------------|------|
| n8n **chamar** a API JAPReceive | Usar **HTTP Request** com URL `BASE_URL/api/japreceive/...` e header `Authorization: Bearer <token>`. Token via `POST /api/auth/login`. |
| Backend **chamar** o n8n | Configurar no backend as envs de webhook (ex.: `GOTO_*_WEBHOOK_URL`) e criar no n8n um trigger **Webhook** na URL correspondente. |
| Testar se a API está no ar | `GET /api/japreceive/health` com Bearer token. |
| Listar títulos para automação | `GET /api/japreceive/teste/titulos` com query `limit`, `diasMin`, `diasMax`, `status`. |
| **Enviar títulos** para o JAPReceive | `POST /api/japreceive/integrations/sispro/titulos/batch` com body `{ "origem": "n8n", "titulos": [ ... ] }` no formato da seção 3.3. |
| Registrar baixas SISPRO | `POST /api/japreceive/integrations/sispro/titulos/baixas` com body `{ "baixas": [ ... ] }`. |
