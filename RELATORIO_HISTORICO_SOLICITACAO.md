# Relatório de Análise: Histórico de Solicitação

**Data:** 2025-01-27  
**Atualizado:** As correções abaixo foram **implementadas**. Este documento permanece como referência da análise e do desenho do histórico.  
**Objetivo:** Verificar se todas as ações do usuário dentro da solicitação estão sendo registradas no histórico

---

## 📋 Resumo Executivo

**Status atual:** As lacunas identificadas em 2025-01-27 **já foram corrigidas**. O sistema de histórico (`PaymentStatusHistory`) agora registra:

1. ✅ **Anexo de comprovantes** – implementado em `fileService.ts` (após upload com `paymentRequestId`)
2. ✅ **Alteração de "Lançar Nota" (invoiceLaunched)** – implementado em `paymentRequestService.ts` (`invoiceLaunchedChanged` + nota no histórico)
3. ✅ **Exclusão de comprovante** – implementado em `fileService.ts` (ao deletar arquivo associado à solicitação)

O restante do documento descreve a **análise original** e as **recomendações que já foram aplicadas**.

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

#### ~~❌~~ ✅ Problema 1: Anexo de Comprovantes (CORRIGIDO)

**Onde acontece:**
- Página: `AccountsPaidPage.tsx` (Pagamentos Realizados)
- Função: `handleUploadReceipts()` (linha ~450)
- Endpoint: `POST /api/files/upload`

**Fluxo atual:**
1. Usuário seleciona arquivos e clica em "Anexar comprovantes"
2. Arquivos são enviados via `filesApi.upload()`
3. Backend processa em `FileService.uploadFile()` (`backend/src/services/fileService.ts`)
4. Arquivo é salvo no banco na tabela `files` com `paymentRequestId` ou `paymentScheduleId`
5. **Registro é criado em `PaymentStatusHistory`** (implementado em `fileService.ts` ~linhas 188-224)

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
// ✅ Agora há criação de PaymentStatusHistory quando options.paymentRequestId existe
```

**Impacto (resolvido):** O histórico agora registra quem anexou, quando e o nome/tamanho do arquivo.

---

#### ~~❌~~ ✅ Problema 2: Alteração de "Lançar Nota" (invoiceLaunched) (CORRIGIDO)

**Onde acontece:**
- Página: `AccountsPaidPage.tsx` (linha ~93)
- Função: `handleToggleInvoiceLaunched()`
- Endpoint: `PATCH /api/payment-requests/:id` (via `updatePaymentRequest`)

**Fluxo atual:**
1. Usuário marca/desmarca checkbox "Nota Fiscal Lançada"
2. Frontend chama `japFinanceApi.updateRequest()` com `{ invoiceLaunched: true/false }`
3. Backend processa em `updatePaymentRequest()` (`paymentRequestService.ts`, linha ~1760)
4. Campo `invoiceLaunched` é atualizado no banco
5. **Registro é criado** quando `invoiceLaunched` é alterado (`invoiceLaunchedChanged` em `paymentRequestService.ts` ~linhas 2425, 2752-2761)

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
// ✅ invoiceLaunched está incluído via invoiceLaunchedChanged

// Linha ~2132
} else if (amountChanged || costCenterChanged || hasSignificantChanges) {
  // Registrar histórico mesmo sem mudança de status se valores importantes mudaram
  await tx.paymentStatusHistory.create({...});
}
// ✅ Se apenas invoiceLaunched mudou, entra no bloco (invoiceLaunchedChanged)
```

**Impacto (resolvido):** O histórico registra quem alterou, quando e a nota "Nota Fiscal marcada/desmarcada como lançada".

---

#### ⚠️ Problema 3: Outras ações (parcialmente coberto)

**Situação atual:**
- **Exclusão de arquivos anexados** – ✅ Implementada em `fileService.ts` (delete registra "Comprovante removido")
- Edição de campos menores (fora da lista de "significativos") – continua sem registro específico
- Anexo em outras páginas – mesmo fluxo de upload; se tiver `paymentRequestId`, gera histórico

**Código relevante:**
```typescript
// backend/src/services/japfinance/paymentRequestService.ts (linha ~2114)
if (statusChanged) {
  // ✅ Cria histórico
} else if (amountChanged || costCenterChanged || hasSignificantChanges) {
  // ✅ Cria histórico
}
// Outras mudanças (fora da lista) não criam histórico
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

## 📝 Resumo das Correções (status atual)

| Ação | Status | Onde foi implementado |
|------|--------|------------------------|
| Anexo de comprovante | ✅ Implementado | `fileService.ts` ~linhas 188-224 |
| Alteração de "Lançar Nota" | ✅ Implementado | `paymentRequestService.ts` ~2425, 2752-2761 |
| Exclusão de arquivo | ✅ Implementado | `fileService.ts` ~404-431 |
| Outras edições menores | ⚠️ Parcial | Continua só para mudanças "significativas" |

---

## 🔧 Arquivos onde as correções foram aplicadas

1. **`backend/src/services/fileService.ts`**
   - `uploadFile()`: cria `PaymentStatusHistory` quando `paymentRequestId` está presente
   - Delete de arquivo: cria histórico "Comprovante removido" quando associado à solicitação

2. **`backend/src/services/japfinance/paymentRequestService.ts`**
   - `updatePaymentRequest()`: `invoiceLaunchedChanged` incluído na condição e nota específica no histórico

---

## ✅ Conclusão

O sistema de histórico está **com as lacunas principais corrigidas**. São registradas:

- ✅ Mudanças de status e edições significativas
- ✅ Anexo de comprovantes (quem, quando, arquivo)
- ✅ Alteração de "Lançar Nota" (invoiceLaunched)
- ✅ Exclusão de comprovante

Este relatório permanece como **referência da análise e do desenho** do histórico de solicitação. As recomendações da seção "Recomendações" já foram aplicadas no código.
