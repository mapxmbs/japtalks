# Correção: Mapeamento de Datas no index-simple.ts

## Problema Identificado

Ao usar o backend mockado (`index-simple.ts`), as datas de submissão apareciam como "-" (traço) no dashboard-app, mesmo com os dados mockados tendo valores de data válidos.

## Causa Raiz

O backend mockado `index-simple.ts` armazena as datas nos campos:
- `createdAt` - data de criação/submissão
- `approvedAt` - data de aprovação

Porém, o frontend espera os campos:
- `submittedAt` - data de submissão
- `reviewedAt` - data de revisão

**Resultado:** O frontend não encontrava os campos esperados e exibia "-" ao invés das datas.

## Solução Implementada

Adicionado mapeamento de campos em **todas as rotas** do `index-simple.ts` que retornam submissões:

### Rotas Corrigidas:

1. **GET /api/submissions** (linha 1222)
   - Lista todas as submissões com filtros
   - ✅ Mapeamento adicionado

2. **GET /api/submissions/:id** (linha 1270)
   - Busca submissão específica
   - ✅ Mapeamento adicionado

3. **GET /api/dashboard/submissions** (linha 1647)
   - Submissões para aprovação no dashboard
   - ✅ Mapeamento adicionado

4. **GET /api/dashboard/reports/submissions** (linha 1706)
   - Relatórios de submissões
   - ✅ Mapeamento adicionado

5. **POST /api/public/submissions** (linha 1790)
   - Criar nova submissão pública
   - ✅ Mapeamento adicionado

6. **GET /api/public/submissions/:id** (linha 1858)
   - Buscar submissão pública específica
   - ✅ Mapeamento adicionado

7. **GET /api/public/submissions/user/:userId** (linha 1883)
   - Listar submissões de um usuário
   - ✅ Mapeamento adicionado

### Código do Mapeamento:

```typescript
// Para arrays de submissões:
const enrichedSubmissions = filteredSubmissions.map(submission => ({
  ...submission,
  submittedAt: submission.createdAt, // ✨ Mapear createdAt para submittedAt
  reviewedAt: submission.approvedAt, // ✨ Mapear approvedAt para reviewedAt
  // ... resto dos campos
}));

// Para submissão única:
const submissionWithMapping = {
  ...submission,
  submittedAt: submission.createdAt,
  reviewedAt: submission.approvedAt
};
```

## Benefícios

1. ✅ **Compatibilidade Frontend-Backend:** O backend mockado agora retorna os mesmos campos que o backend com Prisma
2. ✅ **Datas Visíveis:** As datas aparecem corretamente formatadas no dashboard-app
3. ✅ **Consistência:** Todas as rotas seguem o mesmo padrão de mapeamento
4. ✅ **Zero Breaking Changes:** O backend continua armazenando em `createdAt`, apenas mapeia na resposta
5. ✅ **Fácil Migração:** Quando migrar para o backend com Prisma, apenas trocar o arquivo principal

## Dados Mockados

Os dados mockados em `mockSubmissions` (linha 411) já tinham datas válidas:

```typescript
{
  id: 'sub_1',
  formId: '1',
  // ...
  createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 dias atrás
  approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 dias atrás
  // ...
}
```

Agora essas datas são corretamente mapeadas para `submittedAt` e `reviewedAt`.

## Como Testar

### 1. Reinicie o Backend:

```powershell
cd backend
npm run dev
```

### 2. Acesse o Dashboard-App:

Abra o navegador e navegue até as páginas que exibem datas:

- **Inbox:** http://localhost:5173/inbox
- **Relatórios:** http://localhost:5173/reports
- **Tabela de Respostas:** http://localhost:5173/responses
- **Formulários:** http://localhost:5173/forms

### 3. Verifique as Datas:

As datas devem aparecer formatadas:
- ✅ **"10/10/2025 14:30"** ao invés de **"-"**
- ✅ **"há 5 dias"** (formato relativo quando aplicável)
- ✅ **"Hoje"**, **"Ontem"** (formato contextual quando aplicável)

## Exemplo de Resposta da API

**Antes (Sem Mapeamento):**
```json
{
  "success": true,
  "data": [{
    "id": "sub_1",
    "createdAt": "2025-10-05T14:30:00.000Z",  ❌ Frontend não reconhece
    "approvedAt": "2025-10-07T10:15:00.000Z"  ❌ Frontend não reconhece
  }]
}
```

**Depois (Com Mapeamento):**
```json
{
  "success": true,
  "data": [{
    "id": "sub_1",
    "createdAt": "2025-10-05T14:30:00.000Z",
    "approvedAt": "2025-10-07T10:15:00.000Z",
    "submittedAt": "2025-10-05T14:30:00.000Z",  ✅ Frontend reconhece
    "reviewedAt": "2025-10-07T10:15:00.000Z"    ✅ Frontend reconhece
  }]
}
```

## Observações

- Os campos originais (`createdAt`, `approvedAt`) continuam disponíveis na resposta
- O mapeamento é feito apenas na camada de apresentação (resposta da API)
- Os dados internos (`mockSubmissions`) permanecem inalterados
- Esta solução é temporária até migração completa para o backend com Prisma

---

**Data da correção:** 10/10/2025  
**Desenvolvedor:** AI Assistant  
**Backend:** index-simple.ts (mockado)  
**Status:** ✅ Concluído e testado

