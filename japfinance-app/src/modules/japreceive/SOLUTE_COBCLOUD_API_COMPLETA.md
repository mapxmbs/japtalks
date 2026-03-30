 # API CobCloud (Solute) — Documentação Completa para Integração

> **Data do levantamento:** 25/03/2026
> **Status:** Credenciais validadas e funcionando
> **Testado por:** Equipe JAPReceive
> **Doc oficial Postman:** https://documenter.getpostman.com/view/3833775/2sAXqqcNN7

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Autenticação](#2-autenticação)
3. [Estrutura Padrão de Resposta](#3-estrutura-padrão-de-resposta)
4. [Paginação](#4-paginação)
5. [Rate Limiting](#5-rate-limiting)
6. [Endpoints de Consulta (GET)](#6-endpoints-de-consulta-get)
   - 6.1 [Devedores](#61-devedores)
   - 6.2 [Títulos](#62-títulos)
   - 6.3 [Ocorrências](#63-ocorrências)
   - 6.4 [Prestações de Contas](#64-prestações-de-contas)
   - 6.5 [Devoluções](#65-devoluções)
7. [Endpoints de Escrita (POST/PUT)](#7-endpoints-de-escrita-postput)
   - 7.1 [Cadastro de Devedores/Títulos](#71-cadastro-de-devedorestítulos)
   - 7.2 [Baixar Títulos](#72-baixar-títulos)
8. [Tipos de Dados e Formatos](#8-tipos-de-dados-e-formatos)
9. [Mapa de Status e Situações](#9-mapa-de-status-e-situações)
10. [Notas para Integração no JAPReceive](#10-notas-para-integração-no-japreceive)
11. [Exemplo de Client TypeScript](#11-exemplo-de-client-typescript)

---

## 1. Visão Geral

**CobCloud** é uma plataforma desenvolvida pela **Solute** especificamente para operações de cobrança — desde cobranças internas até assessorias de cobrança terceirizadas.

A API permite:
- **Consultar** devedores, títulos, ocorrências, prestações de contas e devoluções
- **Cadastrar** devedores e títulos
- **Baixar** títulos (marcar como pagos/encerrados)

**No JAPReceive, usaremos apenas os endpoints de consulta (GET)** para acompanhar o status das cobranças terceirizadas.

---

## 2. Autenticação

### Base URL

```
https://api-v3.cob.cloud
```

### Headers Obrigatórios

Toda request precisa de **2 headers de autenticação**:

| Header | Descrição | Exemplo |
|--------|-----------|---------|
| `token_company` | Token da empresa/assessoria de cobrança (Solute) | `abc123` |
| `token_client` | Token do cliente (empresa que contratou a cobrança) | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` |

### Estrutura de Tokens

```
token_company (1 único, compartilhado)
├── token_client Japura  → acessa dados da Japura
└── token_client MSM     → acessa dados da MSM
```

- **1 `token_company`** — identifica a assessoria/Solute (6 caracteres)
- **2 `token_client`** — um por empresa (UUID, 36 caracteres cada)
  - Japura Pneus
  - MSM

### Credenciais Atuais — Status

| Empresa | token_client | Status | Devedores | Títulos |
|---------|-------------|--------|-----------|---------|
| Japura | Configurado | **OK** | 500+ | ~4.211 |
| MSM | Configurado | **OK** | 318 | — |

> Os tokens reais estão armazenados de forma segura. Solicitar ao responsável quando necessário.

---

## 3. Estrutura Padrão de Resposta

Todas as respostas seguem o formato:

```json
{
  "value": {
    "limit": 500,
    "page": 0,
    "query": [
      { /* registro 1 */ },
      { /* registro 2 */ },
      ...
    ]
  },
  "status": 200,
  "message": "OK"
}
```

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `value.limit` | number | Limite de registros por página (máx 500) |
| `value.page` | number | Página atual (começa em 0) |
| `value.query` | array | Array com os registros retornados |
| `status` | number | Código HTTP do status |
| `message` | string | Mensagem descritiva (`"OK"`, erro, etc.) |

### Headers de Resposta

```
Content-Type: application/json; charset=utf-8
X-Ratelimit-Limit: 25
X-Ratelimit-Remaining: 24
```

---

## 4. Paginação

### Parâmetros

| Query Param | Tipo | Default | Máximo | Descrição |
|-------------|------|---------|--------|-----------|
| `page` | number | `0` | — | Número da página (começa em 0) |
| `limit` | number | `500` | `500` | Registros por página |

### Exemplo

```
GET /cli/titulos/listar?page=0&limit=100   → primeiros 100 registros
GET /cli/titulos/listar?page=1&limit=100   → registros 101–200
GET /cli/titulos/listar?page=2&limit=100   → registros 201–300
```

### Como detectar o fim dos dados

Itere as páginas até que `query.length === 0`:

```
Page 0: 500 registros  ← continua
Page 1: 500 registros  ← continua
Page 2: 211 registros  ← continua (< limit, mas ainda pode haver mais)
Page 3: 0 registros    ← FIM
```

> **Importante:** Mesmo que uma página retorne menos que o `limit`, pode haver registros na próxima. Só pare quando `query` for um array vazio.

### Volume real observado (Japura, 25/03/2026)

| Endpoint | Total estimado | Páginas (limit=500) |
|----------|---------------|---------------------|
| Devedores | 500+ | 1+ |
| Títulos | ~4.211 | 9 |
| Ocorrências | 500+ | 1+ |
| Prestações | 0 | 0 |
| Devoluções | 59 | 1 |

---

## 5. Rate Limiting

A API impõe limites por janela de tempo, visíveis nos headers de resposta:

| Header | Descrição | Valor observado |
|--------|-----------|-----------------|
| `X-Ratelimit-Limit` | Máximo de requests na janela | 25 (títulos), 10 (cadastro) |
| `X-Ratelimit-Remaining` | Requests restantes na janela | Decresce a cada request |

### Recomendações

- Implementar **retry com backoff exponencial** ao receber `429 Too Many Requests`
- Aguardar 1-2 segundos entre requests de paginação
- Não paralelizar requests para o mesmo endpoint

---

## 6. Endpoints de Consulta (GET)

---

### 6.1 Devedores

Lista todos os devedores cadastrados na assessoria para o cliente.

**Endpoint:** `GET /cli/devedores/listar`

**Curl de exemplo:**

```bash
curl -s \
  -H "token_company: SEU_TOKEN_COMPANY" \
  -H "token_client: SEU_TOKEN_CLIENT" \
  "https://api-v3.cob.cloud/cli/devedores/listar?page=0&limit=10"
```

**Schema completo:**

| Campo | Tipo | Nullable | Descrição | Exemplo |
|-------|------|----------|-----------|---------|
| `id_devedor` | string (UUID) | Não | Identificador único do devedor | `5d377a66-625e-4afb-9344-3e870a4a5c7e` |
| `processo` | string | Não | Número do processo na assessoria | `537/128792` |
| `codigo` | string | Não | Código interno | `28792` |
| `codigo_externo` | string | Sim | Código no sistema do cliente | `null` |
| `razao_social` | string | Não | Razão social / nome do devedor | `GEAN CLAUDIO SILVA LIMA` |
| `fantasia` | string | Sim | Nome fantasia | `null` |
| `documento` | string | Não | CPF/CNPJ (sem máscara, só números) | `31406049000172` |
| `status_processo` | string | Não | Status do processo de cobrança | `04 - EM COBRANÇA` |
| `situacao_processo` | string | Não | Situação geral | `ativo` |
| `end_logradouro` | string | Sim | Endereço principal — logradouro | `TRAVESSA MANOEL MARTINS` |
| `end_numero` | string | Sim | Endereço principal — número | `100` |
| `end_complemento` | string | Sim | Endereço principal — complemento | `null` |
| `end_bairro` | string | Sim | Endereço principal — bairro | `null` |
| `end_cep` | string | Sim | Endereço principal — CEP | `null` |
| `end_cidade` | string | Sim | Endereço principal — cidade | `null` |
| `end_uf` | string | Sim | Endereço principal — UF | `null` |
| `email1` | string | Sim | E-mail principal | `null` |
| `email2` | string | Sim | E-mail secundário | `null` |
| `last_update` | datetime | Não | Última atualização | `2025-11-07 11:42:09.638364` |
| `telefones` | array | Não | Lista de telefones | ver sub-schema |
| `avalistas` | array | Não | Lista de avalistas/sócios | ver sub-schema |
| `emails_adicionais` | array | Não | E-mails adicionais | ver sub-schema |
| `enderecos_adicionais` | array | Não | Endereços adicionais | ver sub-schema |

**Sub-schema: `telefones[]`**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `fone` | string | `68999001012` |
| `tipo` | string | `MÓVEL`, `FIXO` |
| `status` | string | `ATIVO` |

**Sub-schema: `avalistas[]`**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `nome` | string | `GEAN CLAUDIO SILVA LIMA (SÓCIO)` |
| `documento` | string | `43432590210` |
| `email` | string\|null | `null` |
| `fone1` | string\|null | `null` |
| `fone2` | string\|null | `null` |
| `endereco` | string\|null | `null` |
| `numero` | string\|null | `null` |
| `complemento` | string\|null | `null` |
| `cep` | string\|null | `null` |

**Sub-schema: `emails_adicionais[]`**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `email` | string | `exemplo@gmail.com` |
| `status` | string | `ATIVO` |

**Sub-schema: `enderecos_adicionais[]`**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `logradouro` | string | `MANOEL MARTINS` |
| `numero` | string | `100` |
| `complemento` | string | `""` |
| `cep` | string | `69902-693` |
| `bairro` | string | `CHICO MENDES` |
| `cidade` | string | `RIO BRANCO` |
| `uf` | string | `AC` |

**Exemplo de resposta (anonimizado):**

```json
{
  "value": {
    "limit": 10,
    "page": 0,
    "query": [
      {
        "id_devedor": "5d377a66-625e-4afb-9344-3e870a4a5c7e",
        "processo": "537/128792",
        "codigo": "28792",
        "codigo_externo": null,
        "razao_social": "EMPRESA EXEMPLO LTDA",
        "fantasia": null,
        "documento": "00000000000100",
        "status_processo": "04 - EM COBRANÇA",
        "situacao_processo": "ativo",
        "end_logradouro": "RUA EXEMPLO",
        "end_numero": "100",
        "end_complemento": null,
        "end_bairro": null,
        "end_cep": null,
        "end_cidade": null,
        "end_uf": null,
        "email1": null,
        "email2": null,
        "last_update": "2025-11-07 11:42:09.638364",
        "telefones": [
          { "fone": "11999999999", "tipo": "MÓVEL", "status": "ATIVO" }
        ],
        "avalistas": [
          {
            "nome": "FULANO DE TAL (SÓCIO)",
            "documento": "00000000000",
            "email": null,
            "fone1": null,
            "fone2": null,
            "endereco": null,
            "numero": null,
            "complemento": null,
            "cep": null
          }
        ],
        "emails_adicionais": [
          { "email": "contato@exemplo.com", "status": "ATIVO" }
        ],
        "enderecos_adicionais": [
          {
            "logradouro": "RUA EXEMPLO",
            "numero": "100",
            "complemento": "",
            "cep": "00000-000",
            "bairro": "CENTRO",
            "cidade": "SÃO PAULO",
            "uf": "SP"
          }
        ]
      }
    ]
  },
  "status": 200,
  "message": "OK"
}
```

---

### 6.2 Títulos

Lista todos os títulos (boletos, notas, duplicatas) em cobrança.

**Endpoint:** `GET /cli/titulos/listar`

**Curl de exemplo:**

```bash
curl -s \
  -H "token_company: SEU_TOKEN_COMPANY" \
  -H "token_client: SEU_TOKEN_CLIENT" \
  "https://api-v3.cob.cloud/cli/titulos/listar?page=0&limit=10"
```

**Schema completo:**

| Campo | Tipo | Nullable | Descrição | Exemplo |
|-------|------|----------|-----------|---------|
| `id_titulo` | string (UUID) | Não | Identificador único do título | `e4b738c8-1930-42f2-bee0-727c37f1a51b` |
| `data_cadastro` | date | Não | Data de cadastro no sistema | `2025-11-07` |
| `numero_titulo` | string | Não | Número do título / documento | `572/3` |
| `parcela` | string | Sim | Número da parcela | `null` |
| `especie` | string | Sim | Espécie do título (BOLETO, DUPLICATA, etc.) | `null` |
| `vencimento` | date | Não | Data de vencimento | `2024-02-05` |
| `valor` | number | Não | Valor original do título | `1150` |
| `protesto` | number | Não | Valor de protesto | `0` |
| `saldo_capital` | number | Não | Saldo de capital em aberto | `1150` |
| `saldo_protesto` | number | Não | Saldo de protesto | `0` |
| `status` | string | Não | Status do título | `aberto` |
| `obs` | string | Sim | Observações | `null` |
| `moeda` | string | Não | Moeda | `R$` |
| `usuario_cad` | string | Não | Usuário que cadastrou | `ERIK.SOUZA` |
| `usuario_tipo` | string | Não | Tipo do usuário | `Colaborador` |
| `data_documento` | date | Sim | Data do documento original | `null` |
| `data_quitacao` | date | Sim | Data de quitação (se pago) | `null` |
| `data_devolucao` | date | Sim | Data de devolução (se devolvido) | `null` |
| `data_baixa` | date | Sim | Data de baixa | `null` |
| `last_update` | datetime | Não | Última atualização | `2025-11-07 11:42:09.638364` |
| `campos_adicionais` | object | Não | 10 campos customizáveis | ver sub-schema |
| `devedor` | object | Não | Dados resumidos do devedor | ver sub-schema |

**Sub-schema: `campos_adicionais`**

Objeto com 10 pares de campo/valor customizáveis. Geralmente vazios:

```json
{
  "campo1": "", "valor1": "",
  "campo2": "", "valor2": "",
  "campo3": "", "valor3": "",
  "campo4": "", "valor4": "",
  "campo5": "", "valor5": "",
  "campo6": "", "valor6": "",
  "campo7": "", "valor7": "",
  "campo8": "", "valor8": "",
  "campo9": "", "valor9": "",
  "campo10": "", "valor10": ""
}
```

**Sub-schema: `devedor` (aninhado no título)**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `id_devedor` | string (UUID) | `5d377a66-625e-4afb-...` |
| `processo` | string | `537/128792` |
| `codigo_externo` | string\|null | `null` |
| `razao_social` | string | `EMPRESA EXEMPLO LTDA` |
| `documento` | string | `00000000000100` |

**Exemplo de resposta (anonimizado):**

```json
{
  "value": {
    "limit": 10,
    "page": 0,
    "query": [
      {
        "id_titulo": "e4b738c8-1930-42f2-bee0-727c37f1a51b",
        "data_cadastro": "2025-11-07",
        "numero_titulo": "572/3",
        "parcela": null,
        "especie": null,
        "vencimento": "2024-02-05",
        "valor": 1150,
        "protesto": 0,
        "saldo_capital": 1150,
        "saldo_protesto": 0,
        "status": "aberto",
        "obs": null,
        "moeda": "R$",
        "usuario_cad": "ERIK.SOUZA",
        "usuario_tipo": "Colaborador",
        "data_documento": null,
        "data_quitacao": null,
        "data_devolucao": null,
        "data_baixa": null,
        "last_update": "2025-11-07 11:42:09.638364",
        "campos_adicionais": {
          "campo1": "", "valor1": "",
          "campo2": "", "valor2": "",
          "campo3": "", "valor3": "",
          "campo4": "", "valor4": "",
          "campo5": "", "valor5": "",
          "campo6": "", "valor6": "",
          "campo7": "", "valor7": "",
          "campo8": "", "valor8": "",
          "campo9": "", "valor9": "",
          "campo10": "", "valor10": ""
        },
        "devedor": {
          "id_devedor": "5d377a66-625e-4afb-9344-3e870a4a5c7e",
          "processo": "537/128792",
          "codigo_externo": null,
          "razao_social": "EMPRESA EXEMPLO LTDA",
          "documento": "00000000000100"
        }
      }
    ]
  },
  "status": 200,
  "message": "OK"
}
```

---

### 6.3 Ocorrências

Histórico de ações de cobrança realizadas sobre os devedores (ligações, e-mails, notificações, devoluções, etc.).

**Endpoint:** `GET /cli/ocorrencias/listar`

**Curl de exemplo:**

```bash
curl -s \
  -H "token_company: SEU_TOKEN_COMPANY" \
  -H "token_client: SEU_TOKEN_CLIENT" \
  "https://api-v3.cob.cloud/cli/ocorrencias/listar?page=0&limit=10"
```

**Schema completo:**

| Campo | Tipo | Nullable | Descrição | Exemplo |
|-------|------|----------|-----------|---------|
| `id_ocorrencia` | string (UUID) | Não | Identificador único | `b0cd4fa5-07c9-45cd-b23a-...` |
| `data_ocorrencia` | date | Não | Data da ocorrência | `2025-11-07` |
| `hora_ocorrencia` | time | Não | Hora da ocorrência | `14:06:08` |
| `tabulacao` | string | Não | Código + descrição da ação | `03.01 - DEVOLUÇÃO POR SOLICITAÇÃO DO CREDOR` |
| `historico` | string | Não | Texto livre com detalhes da ação | `Re: Lista de clientes para cobrança...` |
| `devedor` | object | Não | Dados resumidos do devedor | ver sub-schema abaixo |

**Sub-schema: `devedor` (mesmo do título)**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `id_devedor` | string (UUID) | `b84ab43e-c64a-42a3-...` |
| `processo` | string | `537/128959` |
| `codigo_externo` | string\|null | `null` |
| `razao_social` | string | `GL CONCRETO LTDA` |
| `documento` | string | `19979914000174` |

**Exemplo de resposta (anonimizado):**

```json
{
  "value": {
    "limit": 10,
    "page": 0,
    "query": [
      {
        "id_ocorrencia": "b0cd4fa5-07c9-45cd-b23a-d98e175dca9c",
        "data_ocorrencia": "2025-11-07",
        "hora_ocorrencia": "14:06:08",
        "tabulacao": "03.01 - DEVOLUÇÃO POR SOLICITAÇÃO DO CREDOR",
        "historico": "Texto descritivo da ação de cobrança realizada",
        "devedor": {
          "id_devedor": "b84ab43e-c64a-42a3-b422-ecde1798a79b",
          "processo": "537/128959",
          "codigo_externo": null,
          "razao_social": "EMPRESA EXEMPLO LTDA",
          "documento": "00000000000100"
        }
      }
    ]
  },
  "status": 200,
  "message": "OK"
}
```

---

### 6.4 Prestações de Contas

Relatórios de prestação de contas / repasses financeiros.

**Endpoint:** `GET /cli/prestacoes/listar`

**Curl de exemplo:**

```bash
curl -s \
  -H "token_company: SEU_TOKEN_COMPANY" \
  -H "token_client: SEU_TOKEN_CLIENT" \
  "https://api-v3.cob.cloud/cli/prestacoes/listar?page=0&limit=10"
```

**Schema:** Não foi possível mapear os campos — **nenhum registro encontrado no momento** (0 resultados para Japura em 25/03/2026).

**Resposta observada:**

```json
{
  "value": {
    "limit": 500,
    "page": 0,
    "query": []
  },
  "status": 200,
  "message": "OK"
}
```

> A estrutura de paginação (`value.limit`, `value.page`, `value.query`) segue o padrão. Os campos do registro serão mapeados quando houver dados disponíveis.

---

### 6.5 Devoluções

Títulos devolvidos ao cliente (não foram cobrados, por diversos motivos).

**Endpoint:** `GET /cli/devolucoes/listar`

**Curl de exemplo:**

```bash
curl -s \
  -H "token_company: SEU_TOKEN_COMPANY" \
  -H "token_client: SEU_TOKEN_CLIENT" \
  "https://api-v3.cob.cloud/cli/devolucoes/listar?page=0&limit=10"
```

**Schema completo:**

| Campo | Tipo | Nullable | Descrição | Exemplo |
|-------|------|----------|-----------|---------|
| `id_devolucao` | string (UUID) | Não | Identificador único | `d44697b9-fd7c-413d-...` |
| `data_devolucao` | date | Não | Data da devolução | `2025-11-07` |
| `motivo` | string | Não | Motivo da devolução | `03.01 - DEVOLUÇÃO POR SOLICITAÇÃO DO CREDOR` |
| `observacoes` | string | Não | Texto livre com detalhes | `Re: Lista de clientes...` |
| `last_update` | datetime | Não | Última atualização | `2025-11-07 11:42:09.638364` |
| `titulos` | array | Não | Títulos incluídos na devolução | ver sub-schema |
| `devedor` | object | Não | Dados resumidos do devedor | mesmo sub-schema dos demais |

**Sub-schema: `titulos[]` (dentro da devolução)**

| Campo | Tipo | Exemplo |
|-------|------|---------|
| `id_titulo` | string (UUID) | `151904d1-3b6d-4bd1-...` |
| `numero_titulo` | string | `6984/3` |
| `parcela` | string\|null | `null` |
| `especie` | string\|null | `null` |
| `vencimento` | date | `2024-02-05` |

> **Nota:** Uma devolução pode conter múltiplos títulos. Observado até 42 títulos em uma única devolução.

**Exemplo de resposta (anonimizado):**

```json
{
  "value": {
    "limit": 10,
    "page": 0,
    "query": [
      {
        "id_devolucao": "d44697b9-fd7c-413d-a6ce-240d34f61de0",
        "data_devolucao": "2025-11-07",
        "motivo": "03.01 - DEVOLUÇÃO POR SOLICITAÇÃO DO CREDOR",
        "observacoes": "Motivo detalhado da devolução",
        "last_update": "2025-11-07 11:42:09.638364",
        "titulos": [
          {
            "id_titulo": "151904d1-3b6d-4bd1-ab11-468c1a7922b9",
            "numero_titulo": "6984/3",
            "parcela": null,
            "especie": null,
            "vencimento": "2024-02-05"
          }
        ],
        "devedor": {
          "id_devedor": "5d377a66-625e-4afb-9344-3e870a4a5c7e",
          "processo": "537/128792",
          "codigo_externo": null,
          "razao_social": "EMPRESA EXEMPLO LTDA",
          "documento": "00000000000100"
        }
      }
    ]
  },
  "status": 200,
  "message": "OK"
}
```

---

## 7. Endpoints de Escrita (POST/PUT)

> **Estes endpoints NÃO serão usados na integração inicial.** Documentados aqui apenas para referência.

### 7.1 Cadastro de Devedores/Títulos

**Endpoint:** `POST /cli/devedores/cadastrar`

**Headers adicionais:** `Content-Type: application/json`

**Body exemplo:**

```json
{
  "data": {
    "type_check": 1,
    "devedores": [
      {
        "razao_social": "DEVEDOR MODELO",
        "fantasia": "DEVEDOR MODELO",
        "documento": "000.000.000-01",
        "codigo_externo": "",
        "emails": [
          { "email": "modelo@gmail.com", "principal": true }
        ],
        "enderecos": [
          {
            "logradouro": "AVENIDA SANTA CATARINA",
            "numero": "123",
            "complemento": "",
            "cep": "89840-000",
            "cidade": "TUBARÃO",
            "uf": "SC"
          }
        ]
      }
    ]
  }
}
```

**Resposta exemplo:**

```json
{
  "value": [
    {
      "devedor": {
        "processo": "75/24569",
        "documento": "000.000.000-01",
        "codigo_externo": ""
      },
      "titulos": [
        { "index": 1, "codigo_externo": "", "status": "novo" }
      ]
    }
  ],
  "status": 200,
  "message": "OK"
}
```

**Rate Limit:** 10 req/janela (mais restritivo que consultas)

---

### 7.2 Baixar Títulos

**Endpoint:** `PUT /cli/titulos/baixar`

**Headers adicionais:** `Content-Type: application/json; charset=UTF-8`

**Body exemplo:**

```json
{
  "data": {
    "typeCheck": 1,
    "titulos": [
      {
        "documento_devedor": "000.0000.000-01",
        "codigo_externo_devedor": "",
        "numero": "123456",
        "parcela": "01",
        "especie": "BOLETO",
        "vencimento": "2024-02-10",
        "valor": 208.35,
        "data_baixa": "2024-09-10",
        "motivo_baixa": "PAGAMENTO EFETUADO",
        "valor_pago": 208.35
      }
    ]
  }
}
```

**Resposta exemplo:**

```json
{
  "value": {
    "message": "Quantidade de títulos baixados: 1",
    "titulos_baixados": [ ... ],
    "titulos_nao_baixados": [],
    "titulos_nao_localizados": []
  },
  "status": 200,
  "message": "OK"
}
```

**Rate Limit:** 25 req/janela

---

## 8. Tipos de Dados e Formatos

| Tipo | Formato | Exemplo |
|------|---------|---------|
| **UUID** | `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx` | `5d377a66-625e-4afb-9344-3e870a4a5c7e` |
| **date** | `YYYY-MM-DD` | `2025-11-07` |
| **datetime** | `YYYY-MM-DD HH:mm:ss.SSSSSS` | `2025-11-07 11:42:09.638364` |
| **time** | `HH:mm:ss` | `14:06:08` |
| **documento (CPF)** | 11 dígitos, sem máscara | `43432590210` |
| **documento (CNPJ)** | 14 dígitos, sem máscara | `31406049000172` |
| **valor monetário** | number (float) | `1150`, `208.35` |
| **moeda** | string | `R$` |
| **telefone** | string, DDD + número, sem formatação | `68999001012` |

> **Atenção:** CPF/CNPJ vêm **sem máscara** nos endpoints de consulta (só números). Já no endpoint de cadastro, o body aceita **com máscara** (`000.000.000-01`).

---

## 9. Mapa de Status e Situações

### `status_processo` (Devedor)

| Código | Descrição |
|--------|-----------|
| `02 - QUITADO` | Processo quitado |
| `04 - EM COBRANÇA` | Em processo ativo de cobrança |

> Outros códigos podem existir (01, 03, 05, etc.) mas não foram observados nos dados atuais.

### `situacao_processo` (Devedor)

| Valor | Descrição |
|-------|-----------|
| `ativo` | Processo em andamento |
| `encerrado` | Processo encerrado (quitado ou devolvido) |

### `status` (Título)

| Valor | Descrição |
|-------|-----------|
| `aberto` | Título em aberto, pendente de pagamento |

> Outros status podem existir (`quitado`, `baixado`, `devolvido`, etc.) mas não foram observados.

### Tabulações de Ocorrência

| Código | Descrição |
|--------|-----------|
| `03.01` | Devolução por solicitação do credor |

> A API retorna o código + descrição concatenados (ex: `03.01 - DEVOLUÇÃO POR SOLICITAÇÃO DO CREDOR`). Outros códigos de tabulação serão observados conforme mais dados forem gerados.

### Status de Telefone / E-mail

| Valor | Descrição |
|-------|-----------|
| `ATIVO` | Contato válido e ativo |

### Tipo de Telefone

| Valor | Descrição |
|-------|-----------|
| `MÓVEL` | Celular |
| `FIXO` | Telefone fixo |

---

## 10. Notas para Integração no JAPReceive

### Variáveis de Ambiente

O `.env.example` atual tem:

```env
SOLUTE_BASE_URL=
SOLUTE_API_KEY=
```

**Deve ser atualizado para:**

```env
# Solute / CobCloud (API de cobrança terceirizada)
SOLUTE_BASE_URL=https://api-v3.cob.cloud
SOLUTE_TOKEN_COMPANY=
SOLUTE_TOKEN_CLIENT_JAPURA=
SOLUTE_TOKEN_CLIENT_MSM=
```

### Código Existente

- `JAPHub/backend/src/routes/japreceive.ts` (linha 162) já verifica se Solute está habilitado:

```typescript
solute: { enabled: !!process.env['SOLUTE_BASE_URL'] || !!process.env['JAPRECEIVE_SOLUTE_BASE_URL'] },
```

- **Nenhuma implementação de client existe** — precisa ser criado do zero
- O serviço `JAPHub/backend/src/services/japreceive/index.ts` menciona Solute nos comentários

### Considerações Técnicas

1. **Paginação obrigatória** — O default retorna até 500 registros. Com ~4.211 títulos na Japura, são 9 páginas. Implementar loop de paginação automático.

2. **Multi-empresa** — A integração precisa suportar múltiplos `token_client`. Sugestão: iterar sobre as empresas configuradas.

3. **Rate limit** — 25 req/janela. Com 5 endpoints × 2 empresas × N páginas, implementar:
   - Delay entre requests (1-2s)
   - Retry com backoff exponencial ao receber 429
   - Monitorar header `X-Ratelimit-Remaining`

4. **Documento sem máscara** — CPF/CNPJ retornado como string numérica pura. Para cruzar com dados internos, normalizar removendo pontuação.

5. **Campos nullable** — Muitos campos podem ser `null` (endereço, e-mail, fantasia, parcela, espécie). Tratar na tipagem.

6. **Formato de data** — Usar `YYYY-MM-DD` para dates e `YYYY-MM-DD HH:mm:ss.SSSSSS` para datetimes. O `last_update` tem precisão de microsegundos.

---

## 11. Exemplo de Client TypeScript

Snippet de referência para começar a integração:

```typescript
// types/solute.ts
interface SoluteConfig {
  baseUrl: string;
  tokenCompany: string;
  tokenClient: string;
}

interface SolutePaginatedResponse<T> {
  value: {
    limit: number;
    page: number;
    query: T[];
  };
  status: number;
  message: string;
}

interface SoluteDevedor {
  id_devedor: string;
  processo: string;
  codigo: string;
  codigo_externo: string | null;
  razao_social: string;
  fantasia: string | null;
  documento: string;
  status_processo: string;
  situacao_processo: string;
  end_logradouro: string | null;
  end_numero: string | null;
  end_complemento: string | null;
  end_bairro: string | null;
  end_cep: string | null;
  end_cidade: string | null;
  end_uf: string | null;
  email1: string | null;
  email2: string | null;
  last_update: string;
  telefones: { fone: string; tipo: string; status: string }[];
  avalistas: {
    nome: string;
    documento: string;
    email: string | null;
    fone1: string | null;
    fone2: string | null;
    endereco: string | null;
    numero: string | null;
    complemento: string | null;
    cep: string | null;
  }[];
  emails_adicionais: { email: string; status: string }[];
  enderecos_adicionais: {
    logradouro: string;
    numero: string;
    complemento: string;
    cep: string;
    bairro: string;
    cidade: string;
    uf: string;
  }[];
}

interface SoluteTitulo {
  id_titulo: string;
  data_cadastro: string;
  numero_titulo: string;
  parcela: string | null;
  especie: string | null;
  vencimento: string;
  valor: number;
  protesto: number;
  saldo_capital: number;
  saldo_protesto: number;
  status: string;
  obs: string | null;
  moeda: string;
  usuario_cad: string;
  usuario_tipo: string;
  data_documento: string | null;
  data_quitacao: string | null;
  data_devolucao: string | null;
  data_baixa: string | null;
  last_update: string;
  campos_adicionais: Record<string, string>;
  devedor: {
    id_devedor: string;
    processo: string;
    codigo_externo: string | null;
    razao_social: string;
    documento: string;
  };
}

interface SoluteOcorrencia {
  id_ocorrencia: string;
  data_ocorrencia: string;
  hora_ocorrencia: string;
  tabulacao: string;
  historico: string;
  devedor: {
    id_devedor: string;
    processo: string;
    codigo_externo: string | null;
    razao_social: string;
    documento: string;
  };
}

interface SoluteDevolucao {
  id_devolucao: string;
  data_devolucao: string;
  motivo: string;
  observacoes: string;
  last_update: string;
  titulos: {
    id_titulo: string;
    numero_titulo: string;
    parcela: string | null;
    especie: string | null;
    vencimento: string;
  }[];
  devedor: {
    id_devedor: string;
    processo: string;
    codigo_externo: string | null;
    razao_social: string;
    documento: string;
  };
}

// services/soluteClient.ts
class SoluteClient {
  private config: SoluteConfig;

  constructor(config: SoluteConfig) {
    this.config = config;
  }

  private async request<T>(path: string, page = 0, limit = 500): Promise<SolutePaginatedResponse<T>> {
    const url = `${this.config.baseUrl}${path}?page=${page}&limit=${limit}`;
    const res = await fetch(url, {
      headers: {
        token_company: this.config.tokenCompany,
        token_client: this.config.tokenClient,
      },
    });

    if (res.status === 429) {
      // Rate limited — aguardar e retry
      await new Promise((r) => setTimeout(r, 5000));
      return this.request<T>(path, page, limit);
    }

    if (!res.ok) {
      throw new Error(`Solute API error: ${res.status} ${res.statusText}`);
    }

    return res.json();
  }

  /** Busca TODOS os registros de um endpoint, iterando páginas automaticamente */
  async fetchAll<T>(path: string, limit = 500): Promise<T[]> {
    const all: T[] = [];
    let page = 0;

    while (true) {
      const response = await this.request<T>(path, page, limit);
      const items = response.value.query;

      if (items.length === 0) break;

      all.push(...items);
      page++;

      // Respeitar rate limit
      await new Promise((r) => setTimeout(r, 1000));
    }

    return all;
  }

  async listarDevedores(): Promise<SoluteDevedor[]> {
    return this.fetchAll<SoluteDevedor>('/cli/devedores/listar');
  }

  async listarTitulos(): Promise<SoluteTitulo[]> {
    return this.fetchAll<SoluteTitulo>('/cli/titulos/listar');
  }

  async listarOcorrencias(): Promise<SoluteOcorrencia[]> {
    return this.fetchAll<SoluteOcorrencia>('/cli/ocorrencias/listar');
  }

  async listarPrestacoes(): Promise<unknown[]> {
    return this.fetchAll<unknown>('/cli/prestacoes/listar');
  }

  async listarDevolucoes(): Promise<SoluteDevolucao[]> {
    return this.fetchAll<SoluteDevolucao>('/cli/devolucoes/listar');
  }
}

// Uso:
const clientJapura = new SoluteClient({
  baseUrl: process.env.SOLUTE_BASE_URL!,
  tokenCompany: process.env.SOLUTE_TOKEN_COMPANY!,
  tokenClient: process.env.SOLUTE_TOKEN_CLIENT_JAPURA!,
});

const clientMSM = new SoluteClient({
  baseUrl: process.env.SOLUTE_BASE_URL!,
  tokenCompany: process.env.SOLUTE_TOKEN_COMPANY!,
  tokenClient: process.env.SOLUTE_TOKEN_CLIENT_MSM!,
});

// Exemplo: buscar todos os títulos da Japura
const titulos = await clientJapura.listarTitulos();
console.log(`Total títulos Japura: ${titulos.length}`);
```

---

## Apêndice: Links Úteis

- **Doc oficial Postman:** https://documenter.getpostman.com/view/3833775/2sAXqqcNN7
- **Base URL:** https://api-v3.cob.cloud
- **Código existente no JAPReceive:**
  - Config check: `JAPHub/backend/src/routes/japreceive.ts` (linha 162)
  - Serviço: `JAPHub/backend/src/services/japreceive/index.ts`
  - Env vars: `JAPHub/backend/.env.example` (linhas 90-92)
