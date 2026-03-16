# Design: Seção de Checklist — JapFleet

**Data:** 2026-02-24

## Decisões de design

| Questão | Decisão |
|---|---|
| Itens do checklist | **Misto** — lista predefinida + usuário pode adicionar itens custom |
| Onde configurar | **Ambos** — aba de configuração dedicada + inline durante a inspeção |
| Como iniciar inspeção | **Misto** — histórico de inspeções + botão "Iniciar nova inspeção" livre |

---

## Arquitetura geral

Rota: `/japfleet/checklist`

A página tem **dois modos** via abas:
- **Histórico** (padrão): tabela de inspeções anteriores + botão "Iniciar nova inspeção"
- **Configurações**: template manager (seções e itens)

---

## Página principal — Aba Histórico

- Tabela: veículo (placa/modelo), data, motorista, score (%), status (`Aprovado` / `Com falhas`), botão "Ver detalhes"
- Botão primário **"Iniciar nova inspeção"** → modal para escolher veículo → lança wizard

## Página principal — Aba Configurações

- Lista de seções com seus itens
- Botão "Nova seção" para criar seção customizada
- Dentro de cada seção: botão "Adicionar item" com campo de nome
- Itens predefinidos com badge "Padrão" (não deletáveis), itens custom com botão de exclusão

---

## Wizard de inspeção (4 passos)

Abre em modal fullscreen. Barra de progresso no topo: **Exterior → Mecânica → Geral → Revisão**.
Header: placa + modelo + data/hora.
Sidebar direita: score da última inspeção + lista de falhas anteriores naquele veículo (fixa em todos os passos).

### Passo 1 — Exterior
- Grid 2×2 de fotos obrigatórias: Frente, Lado Esquerdo, Lado Direito, Traseiro
- Itens: Faróis, Espelhos, Pneus, Lataria
- FALHOU expande sub-painel: campo de descrição + upload de foto opcional

### Passo 2 — Mecânica
- Fotos: Motor, Compartimento de fluidos
- Itens: Níveis de Fluido, Suspensão, Sistema Elétrico, Freios

### Passo 3 — Geral
- Fotos: Painel, Hodômetro, Extintor, Documentos
- Itens: Interior da cabine, Kit de Emergência, Documentação em dia

### Comportamento comum (passos 1–3)
- "Próximo" só ativa se fotos obrigatórias preenchidas
- `+ Adicionar item personalizado` no final de cada seção → campo inline → salva apenas nessa execução (não altera template global)

### Passo 4 — Revisão
- Lista das falhas encontradas com link para editar
- Textarea "Observações Finais"
- Donut chart com score (aprovados / total)
- Breakdown por seção (ex: Exterior: 5/6, Mecânica: 4/4…)
- Timer da inspeção
- Botão **"Finalizar e Enviar Checklist"**

---

## Modelo de dados

```typescript
// Template (configuração)
interface ChecklistSection {
  id: string
  name: string
  order: number
  isDefault: boolean  // seções padrão não podem ser deletadas
  items: ChecklistTemplateItem[]
}

interface ChecklistTemplateItem {
  id: string
  sectionId: string
  name: string
  requiresPhoto: boolean  // fotos obrigatórias (grade 2×2)
  isDefault: boolean
}

// Execução (inspeção preenchida)
interface ChecklistExecution {
  id: string
  vehicleId: string
  vehicle?: { plate: string; brand: string; model: string }
  driverName?: string
  startedAt: string
  finishedAt?: string
  score: number          // 0-100
  status: 'in_progress' | 'completed'
  items: ChecklistItemResult[]
  notes?: string
}

interface ChecklistItemResult {
  id: string
  executionId: string
  templateItemId?: string  // null = item inline custom
  sectionId: string
  name: string
  passed: boolean | null   // null = não preenchido ainda
  description?: string
  photoUrl?: string
}
```

---

## Endpoints backend esperados

| Método | Rota | Descrição |
|---|---|---|
| GET | `/checklist/sections` | Template atual (seções + itens) |
| POST | `/checklist/sections` | Criar seção |
| POST | `/checklist/sections/:id/items` | Adicionar item ao template |
| DELETE | `/checklist/items/:id` | Remover item custom do template |
| GET | `/checklist/executions` | Histórico (`?vehicleId=&limit=`) |
| POST | `/checklist/executions` | Iniciar nova inspeção |
| PATCH | `/checklist/executions/:id` | Salvar progresso / finalizar |
| GET | `/checklist/executions/:id` | Detalhes de uma inspeção |

---

## Arquivos a criar/modificar

```
CRIAR:
vehicle-app/src/pages/JapFleetChecklistPage.tsx
vehicle-app/src/components/checklist/ChecklistHistoryTable.tsx
vehicle-app/src/components/checklist/ChecklistWizard.tsx
vehicle-app/src/components/checklist/ChecklistStepExterior.tsx
vehicle-app/src/components/checklist/ChecklistStepMecanica.tsx
vehicle-app/src/components/checklist/ChecklistStepGeral.tsx
vehicle-app/src/components/checklist/ChecklistStepRevisao.tsx
vehicle-app/src/components/checklist/ChecklistItemRow.tsx
vehicle-app/src/components/checklist/ChecklistPhotoGrid.tsx
vehicle-app/src/components/checklist/ChecklistSidebar.tsx
vehicle-app/src/components/checklist/ChecklistConfig.tsx

MODIFICAR:
vehicle-app/src/types/vehicle.ts
vehicle-app/src/services/vehicleApi.ts
vehicle-app/src/components/layout/ModuleSidebarContent.tsx
```
