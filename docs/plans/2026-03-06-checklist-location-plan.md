# Plano de Implementação: Localização no Log do Checklist

**Design:** docs/plans/2026-03-06-checklist-location-design.md

---

## Tarefa 1: Atualizar schema Prisma e gerar migration

**Arquivo:** `backend/prisma/schema.prisma`

Adicionar ao modelo `VehicleInspection` (após o campo `completedAt`):

```prisma
startLatitude   Decimal?  @map("start_latitude")  @db.Decimal(10, 7)
startLongitude  Decimal?  @map("start_longitude") @db.Decimal(10, 7)
startAddress    String?   @map("start_address")
endLatitude     Decimal?  @map("end_latitude")    @db.Decimal(10, 7)
endLongitude    Decimal?  @map("end_longitude")   @db.Decimal(10, 7)
endAddress      String?   @map("end_address")
```

Gerar migration SQL:
```bash
cd backend && npx prisma migrate dev --name add_location_to_inspections
```

Verificação: migration file criada em `backend/prisma/migrations/`

---

## Tarefa 2: Criar utilitário de geocoding no backend

**Arquivo novo:** `backend/src/utils/geocoding.ts`

```ts
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  // Chama Nominatim, retorna display_name ou null em caso de erro
}
```

Verificação: função exportada corretamente

---

## Tarefa 3: Atualizar checklistService — captura de localização

**Arquivo:** `backend/src/services/vehicle/checklistService.ts`

- Em `createDraft()`: aceitar `startLatitude?`, `startLongitude?`, chamar `reverseGeocode`, salvar `startAddress`
- Em `completeInspection()`: aceitar `endLatitude?`, `endLongitude?`, chamar `reverseGeocode`, salvar `endAddress`
- Em `mapInspectionToExecution()`: incluir `startLocation` e `endLocation` no retorno

Verificação: TypeScript compila sem erros

---

## Tarefa 4: Atualizar rotas do checklist — validação dos campos

**Arquivo:** `backend/src/routes/checklist.ts`

- `POST /executions/draft`: aceitar `startLatitude`, `startLongitude` no body
- `POST /executions/:id/complete`: aceitar `endLatitude`, `endLongitude` no body

Verificação: TypeScript compila

---

## Tarefa 5: Atualizar tipos do frontend

**Arquivo:** `vehicle-app/src/types/vehicle.ts`

Adicionar à interface `ChecklistExecution`:

```ts
startLocation?: { lat: number; lng: number; address: string }
endLocation?:   { lat: number; lng: number; address: string }
```

Verificação: sem erros de tipo

---

## Tarefa 6: Atualizar ChecklistWizard — captura de localização

**Arquivo:** `vehicle-app/src/components/checklist/ChecklistWizard.tsx`

- Adicionar estado `locationState: 'idle' | 'requesting' | 'granted' | 'denied'`
- Adicionar estado `startLocation` e `endLocation`
- Renderizar tela de pré-permissão quando `locationState === 'idle'`
- Ao clicar "Permitir localização": chamar `navigator.geolocation.getCurrentPosition()`
- Se negado: renderizar tela de bloqueio
- Ao finalizar: capturar `endLocation` antes de submeter
- Incluir coordenadas nos payloads de draft e complete

Verificação: fluxo funciona sem erros de TypeScript

---

## Tarefa 7: Atualizar ChecklistHistoryTable — exibir localização

**Arquivo:** `vehicle-app/src/components/checklist/ChecklistHistoryTable.tsx`

- Adicionar coluna/seção "Localização" na linha de detalhe
- Exibir `startLocation.address` com link `https://www.google.com/maps?q=lat,lng`
- Exibir `endLocation.address` com link Maps
- Ocultar seção se ambos forem undefined

Verificação: componente renderiza sem erros

---

## Tarefa 8: Commit final

```bash
git add -A
git commit -m "feat(checklist): adiciona localização obrigatória no log do checklist"
```
