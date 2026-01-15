# REQUISITOS PARA INTEGRAÇÃO COM ERP SISPRO

**Data:** Janeiro 2025  
**Objetivo:** Integrar o sistema JAPHub (módulo JAPFinance) com o ERP Sispro para sincronização automática de Notas Fiscais e Solicitações de Pagamento

---

## OBJETIVO DA INTEGRAÇÃO

Queremos que todas as informações de uma solicitação de pagamento criada no nosso sistema (JAPHub) fiquem automaticamente atreladas à Nota Fiscal correspondente no Sispro, garantindo rastreabilidade e sincronização de dados entre os sistemas.

Além disso, precisamos poder consultar todas as informações completas da Nota Fiscal no Sispro e ter a capacidade de atualizar essas informações quando necessário.

### Fluxo Desejado:
1. Usuário cria uma Solicitação de Pagamento no JAPHub
2. Solicitação passa por aprovações (Orçamento → Compliance → Programação)
3. Quando aprovada e agendada, os dados são enviados automaticamente para o Sispro
4. Sispro cria/vincula a Nota Fiscal com os dados da solicitação
5. Status de sincronização é atualizado no JAPHub
6. Podemos consultar todas as informações da NF no Sispro
7. Podemos atualizar informações da NF quando necessário

---

## 1. API REST - REQUISITOS TÉCNICOS

### 1.1. Endpoints Necessários

Precisamos dos seguintes endpoints na API do Sispro:

**POST /api/invoices ou /api/notas-fiscais**
- Objetivo: Criar/Registrar uma Nota Fiscal no Sispro com dados da solicitação de pagamento
- Método: POST
- Autenticação: Requerida (Bearer Token ou API Key)

**GET /api/invoices/{id} ou /api/notas-fiscais/{id}** ⭐ OBRIGATÓRIO
- Objetivo: Consultar TODAS as informações completas de uma Nota Fiscal
- Método: GET
- Autenticação: Requerida
- Deve retornar: Todos os dados da NF (veja seção 1.4)

**PUT/PATCH /api/invoices/{id} ou /api/notas-fiscais/{id}** ⭐ OBRIGATÓRIO
- Objetivo: Atualizar/Editar informações de uma Nota Fiscal existente
- Método: PUT ou PATCH
- Autenticação: Requerida
- Deve permitir: Atualização de campos editáveis (veja seção 1.5)

**GET /api/invoices?documentNumber={numero} ou /api/notas-fiscais?numero={numero}**
- Objetivo: Buscar Nota Fiscal por número do documento
- Método: GET
- Autenticação: Requerida

**GET /api/invoices?supplierCnpj={cnpj}&startDate={data}&endDate={data}**
- Objetivo: Listar Notas Fiscais com filtros (fornecedor, período, status, etc.)
- Método: GET
- Autenticação: Requerida
- Parâmetros opcionais: supplierCnpj, startDate, endDate, status, limit, offset

### 1.2. Formato de Dados (Payload) - ENVIO PARA SISPRO

#### Dados que ENVIAREMOS para o Sispro:

```json
{
  "documentNumber": "123456",
  "supplierName": "Fornecedor XYZ Ltda",
  "supplierCnpj": "12.345.678/0001-90",
  "grossAmount": 1000.00,
  "netAmount": 1000.00,
  "dueDate": "2025-02-15",
  "description": "Descrição da solicitação",
  "costCenter": "CC-001",
  "expenseType": "Serviços",
  "paymentMethod": "PIX",
  "items": [
    {
      "item": "Item 1",
      "itemCode": "COD-001",
      "itemCategory": "Categoria A",
      "amount": 500.00
    }
  ],
  "installments": [
    {
      "installmentNumber": 1,
      "amount": 500.00,
      "dueDate": "2025-02-15",
      "isDownPayment": false
    }
  ],
  "bankData": {
    "bankName": "Banco do Brasil",
    "agency": "1234",
    "account": "56789-0",
    "pixKey": "chave@pix.com",
    "beneficiaryName": "Fornecedor XYZ Ltda"
  },
  "metadata": {
    "paymentRequestId": "uuid-do-japhub",
    "requesterName": "João Silva",
    "requesterEmail": "joao@japura.com.br",
    "department": "Financeiro",
    "createdAt": "2025-01-15T10:30:00Z",
    "status": "SCHEDULED"
  }
}
```

#### Resposta Esperada do Sispro (ao criar):

```json
{
  "success": true,
  "invoiceId": "SISPRO-12345",
  "invoiceNumber": "NF-2025-001",
  "status": "CREATED",
  "message": "Nota Fiscal criada com sucesso",
  "createdAt": "2025-01-15T10:35:00Z"
}
```

### 1.3. Tratamento de Erros

Precisamos que a API retorne erros padronizados:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_CNPJ",
    "message": "CNPJ inválido",
    "field": "supplierCnpj",
    "details": "CNPJ deve ter 14 dígitos"
  }
}
```

**Códigos de erro esperados:**
- INVALID_DATA - Dados inválidos
- INVALID_CNPJ - CNPJ inválido
- DUPLICATE_INVOICE - NF já existe
- NOT_FOUND - Recurso não encontrado
- UNAUTHORIZED - Não autorizado
- FORBIDDEN - Sem permissão para atualizar
- SERVER_ERROR - Erro interno do servidor

### 1.4. ⭐ CONSULTA COMPLETA DA NOTA FISCAL (GET)

**Endpoint:** GET /api/invoices/{id}

**Resposta Esperada - TODAS as Informações da NF:**

```json
{
  "success": true,
  "data": {
    "invoiceId": "SISPRO-12345",
    "invoiceNumber": "NF-2025-001",
    "documentNumber": "123456",
    
    "customer": {
      "name": "Fornecedor XYZ Ltda",
      "cnpj": "12.345.678/0001-90",
      "cpf": null,
      "ie": "123.456.789.012",
      "email": "contato@fornecedor.com.br",
      "phone": "(11) 98765-4321",
      "address": {
        "street": "Rua Exemplo, 123",
        "number": "123",
        "complement": "Sala 45",
        "neighborhood": "Centro",
        "city": "São Paulo",
        "state": "SP",
        "zipCode": "01234-567"
      }
    },
    
    "company": {
      "name": "Japurá Pneus",
      "cnpj": "XX.XXX.XXX/XXXX-XX",
      "ie": "XXX.XXX.XXX.XXX"
    },
    
    "amounts": {
      "grossAmount": 1000.00,
      "netAmount": 1000.00,
      "discount": 0.00,
      "taxes": {
        "icms": 0.00,
        "ipi": 0.00,
        "pis": 0.00,
        "cofins": 0.00,
        "iss": 0.00
      },
      "totalTaxes": 0.00
    },
    
    "dates": {
      "createdAt": "2025-01-15T10:30:00Z",
      "issuedAt": "2025-01-15T10:30:00Z",
      "dueDate": "2025-02-15T00:00:00Z",
      "paidAt": null,
      "cancelledAt": null,
      "updatedAt": "2025-01-15T10:35:00Z"
    },
    
    "status": {
      "code": "APPROVED",
      "description": "Aprovada",
      "isPaid": false,
      "isCancelled": false,
      "isOverdue": false
    },
    
    "payment": {
      "method": "PIX",
      "status": "SCHEDULED",
      "bankData": {
        "bankName": "Banco do Brasil",
        "agency": "1234",
        "account": "56789-0",
        "pixKey": "chave@pix.com",
        "beneficiaryName": "Fornecedor XYZ Ltda"
      },
      "paidAmount": 0.00,
      "remainingAmount": 1000.00
    },
    
    "classification": {
      "costCenter": "CC-001",
      "costCenterName": "Centro de Custo 001",
      "expenseType": "Serviços",
      "department": "Financeiro",
      "category": "Categoria A"
    },
    
    "items": [
      {
        "id": "ITEM-001",
        "code": "COD-001",
        "description": "Item 1",
        "quantity": 1.00,
        "unitPrice": 500.00,
        "totalPrice": 500.00,
        "category": "Categoria A",
        "ncm": "1234.56.78",
        "cfop": "5102"
      }
    ],
    
    "installments": [
      {
        "installmentNumber": 1,
        "amount": 500.00,
        "dueDate": "2025-02-15T00:00:00Z",
        "paidAmount": 0.00,
        "status": "PENDING",
        "isDownPayment": false
      }
    ],
    
    "description": "Descrição da solicitação",
    "notes": "Observações adicionais da NF",
    "internalNotes": "Notas internas",
    
    "fiscal": {
      "series": "001",
      "model": "55",
      "accessKey": "35200123456789012345678901234567890123456789",
      "protocol": "123456789012345",
      "status": "AUTORIZADA"
    },
    
    "metadata": {
      "paymentRequestId": "uuid-do-japhub",
      "requesterName": "João Silva",
      "requesterEmail": "joao@japura.com.br",
      "createdBy": "Sistema JAPHub",
      "lastModifiedBy": "Sistema JAPHub",
      "syncStatus": "SYNCED",
      "lastSyncAt": "2025-01-15T10:35:00Z"
    },
    
    "attachments": [
      {
        "id": "ATT-001",
        "filename": "nf_original.pdf",
        "type": "PDF",
        "url": "https://sispro.com.br/files/nf_original.pdf",
        "uploadedAt": "2025-01-15T10:30:00Z"
      }
    ],
    
    "history": [
      {
        "action": "CREATED",
        "user": "Sistema JAPHub",
        "timestamp": "2025-01-15T10:30:00Z",
        "notes": "Nota Fiscal criada via integração"
      }
    ]
  }
}
```

### 1.5. ⭐ ATUALIZAÇÃO DE DADOS DA NOTA FISCAL (PUT/PATCH)

**Endpoint:** PUT /api/invoices/{id} ou PATCH /api/invoices/{id}

**Campos que PRECISAMOS poder atualizar:**

```json
{
  "customer": {
    "name": "Novo Nome do Fornecedor",
    "email": "novo@email.com",
    "phone": "(11) 98765-4321",
    "address": {
      "street": "Nova Rua, 456",
      "number": "456",
      "complement": "Apto 12",
      "neighborhood": "Novo Bairro",
      "city": "São Paulo",
      "state": "SP",
      "zipCode": "01234-567"
    }
  },
  
  "amounts": {
    "grossAmount": 1200.00,
    "netAmount": 1200.00,
    "discount": 0.00
  },
  
  "dates": {
    "dueDate": "2025-03-15T00:00:00Z",
    "issuedAt": "2025-01-20T00:00:00Z"
  },
  
  "status": {
    "code": "APPROVED"
  },
  
  "payment": {
    "method": "TED",
    "status": "PAID",
    "bankData": {
      "bankName": "Banco Itaú",
      "agency": "5678",
      "account": "98765-4",
      "pixKey": "nova-chave@pix.com",
      "beneficiaryName": "Fornecedor Atualizado"
    },
    "paidAmount": 1000.00,
    "paidAt": "2025-01-20T14:30:00Z"
  },
  
  "classification": {
    "costCenter": "CC-002",
    "expenseType": "Material",
    "department": "Compras"
  },
  
  "items": [
    {
      "id": "ITEM-001",
      "code": "COD-001",
      "description": "Item Atualizado",
      "quantity": 2.00,
      "unitPrice": 600.00,
      "totalPrice": 1200.00
    }
  ],
  
  "installments": [
    {
      "installmentNumber": 1,
      "amount": 600.00,
      "dueDate": "2025-02-15T00:00:00Z",
      "status": "PAID",
      "paidAmount": 600.00,
      "paidAt": "2025-01-20T14:30:00Z"
    }
  ],
  
  "description": "Nova descrição atualizada",
  "notes": "Novas observações",
  "internalNotes": "Notas internas atualizadas",
  
  "metadata": {
    "lastModifiedBy": "João Silva",
    "syncStatus": "SYNCED"
  }
}
```

**Resposta Esperada (ao atualizar):**

```json
{
  "success": true,
  "message": "Nota Fiscal atualizada com sucesso",
  "data": {
    "invoiceId": "SISPRO-12345",
    "updatedAt": "2025-01-20T14:30:00Z",
    "updatedFields": [
      "amounts.grossAmount",
      "payment.status",
      "dates.dueDate"
    ]
  }
}
```

**Importante:**
- Precisamos saber quais campos são editáveis e quais são somente leitura
- Precisamos saber se há validações específicas ao atualizar
- Precisamos saber se há campos que requerem aprovação para alterar

---

## 2. AUTENTICAÇÃO E SEGURANÇA

### 2.1. Método de Autenticação

Precisamos saber qual método a Sispro utiliza:

- [ ] Bearer Token (JWT) - Token de acesso com expiração
- [ ] API Key - Chave de API fixa
- [ ] OAuth 2.0 - Fluxo OAuth completo
- [ ] Basic Auth - Usuário e senha
- [ ] Outro: _______________

### 2.2. Credenciais Necessárias

Precisamos receber:
- [ ] URL Base da API (ex: https://api.sispro.com.br/v1)
- [ ] Credenciais de Teste (ambiente de homologação)
- [ ] Credenciais de Produção (quando estiver pronto)
- [ ] Token/Chave de API ou instruções para obter
- [ ] Documentação de autenticação completa
- [ ] Permissões necessárias para criar, ler e atualizar NFs

### 2.3. Ambientes

Precisamos de acesso a:
- [ ] Ambiente de Homologação/Teste - Para desenvolvimento e testes
- [ ] Ambiente de Produção - Para uso final
- [ ] URLs diferentes para cada ambiente

---

## 3. DOCUMENTAÇÃO TÉCNICA

### 3.1. Documentação da API

Solicitamos a documentação completa contendo:

- [ ] Swagger/OpenAPI (JSON/YAML) - Preferencial
- [ ] Postman Collection - Para testes
- [ ] Documentação em PDF/Markdown - Alternativa
- [ ] Exemplos de requisições (cURL, Postman, etc.)
- [ ] Exemplos de respostas (sucesso e erro)
- [ ] Limites de rate limiting (requisições por minuto/hora)
- [ ] Códigos de status HTTP utilizados
- [ ] Versionamento da API (v1, v2, etc.)
- [ ] **Lista completa de campos** retornados no GET
- [ ] **Lista de campos editáveis** no PUT/PATCH
- [ ] **Validações e regras de negócio** para cada campo

### 3.2. Mapeamento de Dados

Precisamos entender:

- [ ] Quais campos são obrigatórios vs opcionais
- [ ] Formato de datas esperado (ISO 8601, DD/MM/YYYY, etc.)
- [ ] Formato de valores monetários (decimal, separador, etc.)
- [ ] Validações de campos (tamanho, formato, etc.)
- [ ] Campos adicionais que o Sispro pode receber
- [ ] Campos que o Sispro retorna na resposta
- [ ] **Quais campos podem ser atualizados após criação**
- [ ] **Quais campos requerem aprovação para alterar**
- [ ] **Regras de negócio para atualização** (ex: não pode alterar NF já paga)

---

## 4. SINCRONIZAÇÃO BIDIRECIONAL (OPCIONAL, MAS DESEJÁVEL)

### 4.1. Webhooks do Sispro

Se possível, gostaríamos de receber notificações quando:

- [ ] Nota Fiscal é criada no Sispro
- [ ] Nota Fiscal é atualizada no Sispro
- [ ] Status da NF muda (aprovada, paga, cancelada, etc.)
- [ ] NF é vinculada a um pagamento no Sispro
- [ ] **Valores da NF são alterados**
- [ ] **Data de vencimento é alterada**
- [ ] **NF é cancelada**

**Formato do Webhook esperado:**
```
POST https://japhub.com.br/api/webhooks/sispro
Headers: 
  X-Sispro-Signature: {assinatura}
  X-Sispro-Event: invoice.updated
Body:
{
  "invoiceId": "SISPRO-12345",
  "invoiceNumber": "NF-2025-001",
  "status": "APPROVED",
  "documentNumber": "123456",
  "updatedFields": ["amounts.grossAmount", "dates.dueDate"],
  "updatedAt": "2025-01-15T10:40:00Z"
}
```

### 4.2. Consulta de Status

Se webhooks não estiverem disponíveis, precisamos de:

- [ ] Endpoint para consultar status de uma NF específica
- [ ] Endpoint para listar NFs com filtros (data, status, etc.)
- [ ] Frequência recomendada de consultas (para polling)

---

## 5. AMBIENTE DE TESTES

### 5.1. Acesso para Desenvolvimento

Precisamos de:

- [ ] Credenciais de teste (usuário/senha ou token)
- [ ] URL do ambiente de teste
- [ ] Dados de teste (fornecedores, centros de custo, etc.)
- [ ] Instruções para resetar dados de teste (se necessário)
- [ ] Limitações do ambiente de teste (se houver)
- [ ] **Permissão para criar, ler e atualizar NFs no ambiente de teste**

### 5.2. Suporte Técnico

Durante o desenvolvimento, precisaremos de:

- [ ] Contato técnico para dúvidas
- [ ] Canal de comunicação (email, Slack, Teams, etc.)
- [ ] Tempo de resposta esperado para suporte
- [ ] Horário de atendimento do suporte técnico

---

## 6. PRAZOS E CRONOGRAMA

### 6.1. Disponibilidade da API

- [ ] Quando a API estará disponível? (data estimada)
- [ ] A API já existe ou precisa ser desenvolvida?
- [ ] Prazo para desenvolvimento (se necessário)
- [ ] Cronograma de testes conjunto

### 6.2. Go-Live

- [ ] Data prevista para início da integração em produção
- [ ] Processo de migração de dados existentes (se necessário)
- [ ] Treinamento para equipe (se necessário)

---

## 7. DADOS DO NOSSO SISTEMA (JAPHub)

### 7.1. Informações que Temos Disponíveis

Para contextualizar, nosso sistema possui:

**Solicitação de Pagamento:**
- Número do documento (NF, contrato, recibo)
- Fornecedor (nome e CNPJ)
- Valores (bruto, líquido)
- Data de vencimento
- Centro de custo
- Tipo de despesa
- Método de pagamento (PIX, Boleto, TED, etc.)
- Descrição/observações
- Itens (quando solicitação em lote)
- Parcelas (quando pagamento parcelado)
- Dados bancários (banco, agência, conta, PIX)
- Status (aprovado, agendado, pago, etc.)

**Fluxo de Aprovação:**
- Validação orçamentária
- Aprovação de compliance
- Programação de pagamento
- Execução do pagamento

### 7.2. Tecnologias do JAPHub

- Backend: Node.js + Express + TypeScript
- Banco de Dados: PostgreSQL
- Autenticação: JWT
- Protocolo: HTTP/HTTPS
- Formato de Dados: JSON

---

## 8. CHECKLIST DE ENTREGA

Para iniciarmos o desenvolvimento, precisamos receber:

- [ ] Documentação completa da API (Swagger/OpenAPI)
- [ ] Credenciais de acesso (teste e produção)
- [ ] URLs dos ambientes (teste e produção)
- [ ] Exemplos de requisições e respostas
- [ ] Postman Collection (se disponível)
- [ ] Contato técnico para suporte
- [ ] Informações sobre rate limiting
- [ ] Informações sobre webhooks (se disponível)
- [ ] Cronograma de disponibilidade
- [ ] **Lista completa de campos retornados no GET**
- [ ] **Lista de campos editáveis no PUT/PATCH**
- [ ] **Regras de negócio para atualização de NFs**

---

## CONTATO

**Empresa:** Japurá Pneus  
**Sistema:** JAPHub - Módulo JAPFinance  
**Responsável Técnico:** [Seu Nome]  
**Email:** [Seu Email]  
**Telefone:** [Seu Telefone]

---

## OBSERVAÇÕES ADICIONAIS

- Preferimos integração via API REST (mais moderna e eficiente)
- Se API não estiver disponível, podemos considerar integração via arquivo (EDI, XML, CSV)
- Estamos abertos a discutir alternativas de integração
- Priorizamos sincronização em tempo real, mas podemos trabalhar com sincronização periódica se necessário
- **É ESSENCIAL poder consultar TODAS as informações da NF e atualizar quando necessário**
- **Precisamos de acesso completo aos dados: cliente, datas (criação, faturamento, vencimento), valores, status, itens, etc.**

---

**Última atualização:** Janeiro 2025
