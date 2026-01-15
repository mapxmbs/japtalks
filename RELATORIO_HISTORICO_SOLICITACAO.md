# Relatório de Análise: Histórico de Solicitação

**Data:** 2025-01-27  
**Objetivo:** Verificar se todas as ações do usuário dentro da solicitação estão sendo registradas no histórico

---

## 📋 Resumo Executivo

O sistema de histórico de solicitação (`PaymentStatusHistory`) **NÃO está capturando todas as ações** realizadas pelos usuários. Especificamente, as seguintes ações não estão gerando registros no histórico:

1. ❌ **Anexo de comprovantes** (em Pagamentos Realizados)
2. ❌ **Alteração do campo "Lançar Nota" (invoiceLaunched)**
3. ⚠️ **Algumas edições menores** podem não estar sendo registradas

---

## 🔍 Análise Detalhada

### 1. Sistema de Histórico Atual

O histórico é exibido através do componente `PaymentRequestHistoryModal` que mostra registros da tabela `PaymentStatusHistory`. Os registros são criados principalmente em:

- **Mudanças de status** da solicitação
- **Edições significativas** (valor, centro de custo, dados do fornecedor, etc.)

**Localização do código:**
- Frontend: `japfinance-app/src/components/requests/PaymentRequestHistoryModal.tsx`
- Backend: `backend/src/services/japfinance/paymentRequestService.ts` (método `updatePaymentRequest`)

---

### 2. Problemas Identificados

#### ❌ Problema 1: Anexo de Comprovantes NÃO gera histórico

**Onde acontece:**
- Página: `AccountsPaidPage.tsx` (Pagamentos Realizados)
- Função: `handleUploadReceipts()` (linha ~450)
- Endpoint: `POST /api/files/upload`

**Fluxo atual:**
1. Usuário seleciona arquivos e clica em "Anexar comprovantes"
2. Arquivos são enviados via `filesApi.upload()`
3. Backend processa em `FileService.uploadFile()` (`backend/src/services/fileService.ts`)
4. Arquivo é salvo no banco na tabela `files` com `paymentRequestId` ou `paymentScheduleId`
5. **NENHUM registro é criado em `PaymentStatusHistory`**

**Código relevante:**
```typescript
// backend/src/routes/files.ts (linha 58)
const result = await FileService.uploadFile(req.file, req.user.id, uploadOptions);

// backend/src/services/fileService.ts (linha 167)
const fileRecord = await prisma.file.create({
  data: {
    filename: uniqueFilename,
    originalName: file.originalname,
    // ... outros campos
    paymentRequestId: options?.paymentRequestId ?? null,
    paymentScheduleId: options?.paymentScheduleId ?? null,
  },
});
// ❌ NÃO há criação de PaymentStatusHistory aqui
```

**Impacto:** Quando um usuário anexa um comprovante, não há registro no histórico indicando:
- Quem anexou o arquivo
- Quando foi anexado
- Qual arquivo foi anexado

---

#### ❌ Problema 2: Alteração de "Lançar Nota" (invoiceLaunched) NÃO gera histórico

**Onde acontece:**
- Página: `AccountsPaidPage.tsx` (linha ~93)
- Função: `handleToggleInvoiceLaunched()`
- Endpoint: `PATCH /api/payment-requests/:id` (via `updatePaymentRequest`)

**Fluxo atual:**
1. Usuário marca/desmarca checkbox "Nota Fiscal Lançada"
2. Frontend chama `japFinanceApi.updateRequest()` com `{ invoiceLaunched: true/false }`
3. Backend processa em `updatePaymentRequest()` (`paymentRequestService.ts`, linha ~1760)
4. Campo `invoiceLaunched` é atualizado no banco
5. **NENHUM registro é criado em `PaymentStatusHistory`** quando apenas `invoiceLaunched` é alterado

**Código relevante:**
```typescript
// backend/src/services/japfinance/paymentRequestService.ts (linha ~2048)
const hasSignificantChanges = amountChanged || costCenterChanged || 
                              data.supplierName !== undefined || 
                              data.supplierCnpj !== undefined ||
                              data.documentNumber !== undefined ||
                              data.description !== undefined ||
                              (data as any).item !== undefined ||
                              (data as any).paymentMethod !== undefined ||
                              data.attachmentIds !== undefined;
// ❌ invoiceLaunched NÃO está incluído em hasSignificantChanges

// Linha ~2132
} else if (amountChanged || costCenterChanged || hasSignificantChanges) {
  // Registrar histórico mesmo sem mudança de status se valores importantes mudaram
  await tx.paymentStatusHistory.create({...});
}
// ❌ Se apenas invoiceLaunched mudou, não entra neste bloco
```

**Impacto:** Quando um usuário marca/desmarca "Nota Fiscal Lançada", não há registro no histórico indicando:
- Quem alterou o status
- Quando foi alterado
- Valor anterior e novo valor

---

#### ⚠️ Problema 3: Outras ações podem não estar sendo registradas

**Ações que podem não estar gerando histórico:**
- Edição de campos menores (quando não há mudança de status e não são considerados "significativos")
- Anexo de documentos em outras páginas (não apenas comprovantes)
- Exclusão de arquivos anexados

**Código relevante:**
```typescript
// backend/src/services/japfinance/paymentRequestService.ts (linha ~2114)
if (statusChanged) {
  // ✅ Cria histórico
} else if (amountChanged || costCenterChanged || hasSignificantChanges) {
  // ✅ Cria histórico
}
// ❌ Outras mudanças não criam histórico
```

---

## 📊 Ações que ESTÃO sendo registradas corretamente

✅ **Mudanças de status** - Todas as transições de status criam registros  
✅ **Edições de valor** - Alterações no `grossAmount` criam histórico  
✅ **Mudanças de centro de custo** - Alterações no `costCenter` criam histórico  
✅ **Edições significativas** - Mudanças em fornecedor, descrição, item, método de pagamento criam histórico  
✅ **Criação de solicitação** - Cria registro inicial no histórico  
✅ **Aprovações/Rejeições** - Budget e Compliance criam registros  

---

## 🎯 Recomendações

### 1. Adicionar histórico para anexo de comprovantes

**Local:** `backend/src/services/fileService.ts` (método `uploadFile`)

**Ação:** Após criar o registro do arquivo, verificar se `paymentRequestId` está presente e criar um registro em `PaymentStatusHistory`:

```typescript
// Após linha 179 (após criar fileRecord)
if (options?.paymentRequestId) {
  await prisma.paymentStatusHistory.create({
    data: {
      requestId: options.paymentRequestId,
      fromStatus: null, // ou buscar status atual
      toStatus: null, // ou buscar status atual
      changedBy: uploadedBy,
      notes: `Comprovante anexado: ${file.originalname} (${(file.size / 1024).toFixed(2)} KB)`
    }
  });
}
```

**Consideração:** Pode ser necessário buscar o status atual da solicitação antes de criar o histórico.

---

### 2. Adicionar histórico para alteração de invoiceLaunched

**Local:** `backend/src/services/japfinance/paymentRequestService.ts` (método `updatePaymentRequest`)

**Ação:** Adicionar verificação específica para `invoiceLaunched`:

```typescript
// Após linha 1867
const invoiceLaunchedChanged = data.invoiceLaunched !== undefined && 
                               data.invoiceLaunched !== existing.invoiceLaunched;

// Modificar a verificação de histórico (linha ~2132)
} else if (amountChanged || costCenterChanged || hasSignificantChanges || invoiceLaunchedChanged) {
  const notes = invoiceLaunchedChanged
    ? `Nota Fiscal ${data.invoiceLaunched ? 'marcada como lançada' : 'desmarcada'} no sistema contábil.`
    : `Solicitação editada: ...`;
  
  await tx.paymentStatusHistory.create({
    data: {
      requestId: id,
      fromStatus: existing.status,
      toStatus: existing.status,
      changedBy: userId,
      notes
    }
  });
}
```

---

### 3. Adicionar histórico para outras ações

**Ações adicionais a considerar:**
- Exclusão de arquivos anexados
- Edição de campos menores (quando não há mudança de status)
- Anexo de documentos em outras páginas

**Sugestão:** Criar uma função auxiliar para registrar histórico de forma consistente:

```typescript
async function createHistoryEntry(
  tx: any,
  requestId: string,
  userId: string,
  action: string,
  details?: string
) {
  const request = await tx.paymentRequest.findUnique({
    where: { id: requestId },
    select: { status: true }
  });
  
  if (request) {
    await tx.paymentStatusHistory.create({
      data: {
        requestId,
        fromStatus: request.status,
        toStatus: request.status,
        changedBy: userId,
        notes: details || action
      }
    });
  }
}
```

---

## 📝 Resumo das Correções Necessárias

| Ação | Status Atual | Correção Necessária | Prioridade |
|------|--------------|---------------------|------------|
| Anexo de comprovante | ❌ Não registra | Adicionar criação de `PaymentStatusHistory` em `FileService.uploadFile()` | 🔴 Alta |
| Alteração de "Lançar Nota" | ❌ Não registra | Incluir `invoiceLaunched` em verificação de mudanças significativas | 🔴 Alta |
| Exclusão de arquivo | ❓ Não verificado | Verificar e adicionar se necessário | 🟡 Média |
| Outras edições menores | ⚠️ Parcial | Revisar lógica de `hasSignificantChanges` | 🟡 Média |

---

## 🔧 Arquivos que Precisam ser Modificados

1. **`backend/src/services/fileService.ts`**
   - Método: `uploadFile()`
   - Adicionar criação de `PaymentStatusHistory` quando `paymentRequestId` estiver presente

2. **`backend/src/services/japfinance/paymentRequestService.ts`**
   - Método: `updatePaymentRequest()`
   - Incluir `invoiceLaunched` na verificação de mudanças significativas
   - Adicionar lógica específica para registrar alteração de `invoiceLaunched`

3. **`backend/src/routes/files.ts`** (opcional)
   - Endpoint: `DELETE /api/files/:id`
   - Considerar adicionar histórico quando arquivo de uma solicitação é deletado

---

## ✅ Conclusão

O sistema de histórico está **funcionando parcialmente**. As principais ações (mudanças de status, edições significativas) estão sendo registradas, mas **ações importantes do dia a dia estão faltando**:

- ❌ **Anexo de comprovantes** - Não registra quem anexou e quando
- ❌ **Alteração de "Lançar Nota"** - Não registra quem alterou e quando

Essas lacunas dificultam o rastreamento completo das ações realizadas em uma solicitação, especialmente em processos de auditoria e acompanhamento.

**Recomendação:** Implementar as correções sugeridas para garantir rastreabilidade completa de todas as ações realizadas nas solicitações de pagamento.
