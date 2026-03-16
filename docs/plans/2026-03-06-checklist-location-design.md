# Design: Localização no Log do Checklist

**Data:** 2026-03-06

## Objetivo

Registrar a localização geográfica (início e fim) de cada execução de checklist, exibindo endereço legível e link para Google Maps no log de inspeções.

## Decisões de design

- Captura em **dois momentos**: início e conclusão do checklist
- Permissão de localização é **obrigatória** — checklist não pode ser realizado sem ela
- Reverse geocoding via **Nominatim (OpenStreetMap)** — gratuito, sem chave de API
- Geocoding executado no **backend** — dados persistidos, sem dependência do dispositivo do motorista
- Exibição: **endereço resolvido + link para Google Maps**

---

## Schema (Prisma)

Adicionar 6 campos opcionais ao modelo `VehicleInspection`:

```prisma
startLatitude   Decimal?  @map("start_latitude")  @db.Decimal(10, 7)
startLongitude  Decimal?  @map("start_longitude") @db.Decimal(10, 7)
startAddress    String?   @map("start_address")
endLatitude     Decimal?  @map("end_latitude")    @db.Decimal(10, 7)
endLongitude    Decimal?  @map("end_longitude")   @db.Decimal(10, 7)
endAddress      String?   @map("end_address")
```

Campos opcionais para não quebrar inspeções antigas.

---

## Frontend — ChecklistWizard

### Fluxo de permissão

1. Ao montar o wizard, exibir **tela de pré-permissão própria do app** (antes do dialog nativo)
   - Ícone de localização
   - Mensagem explicativa
   - Botão "Permitir localização"
2. Ao clicar, disparar `navigator.geolocation.getCurrentPosition()`
3. Se **negada**: tela de bloqueio — não permite avançar
4. Se **concedida**: armazena `startLocation: { lat, lng }` no estado

### Captura no início e fim

- `startLocation` capturado antes de iniciar o checklist
- `endLocation` capturado no momento do clique em "Finalizar"
- Ambas as coordenadas enviadas junto ao payload de cada endpoint respectivo

---

## Backend

### `POST /checklist/executions/draft`

- Recebe `startLatitude`, `startLongitude` no body
- Chama Nominatim: `https://nominatim.openstreetmap.org/reverse?lat=...&lon=...&format=json`
- Header obrigatório: `User-Agent: japfleet/1.0`
- Salva `startLatitude`, `startLongitude`, `startAddress` na inspeção

### `POST /checklist/executions/:id/complete`

- Recebe `endLatitude`, `endLongitude` no body
- Chama Nominatim para resolver endereço
- Salva `endLatitude`, `endLongitude`, `endAddress` na inspeção

### Resposta da API (`mapInspectionToExecution`)

Incluir no retorno:
```ts
startLocation?: { lat: number; lng: number; address: string }
endLocation?:   { lat: number; lng: number; address: string }
```

---

## Exibição no log

No `ChecklistHistoryTable` e na tela de detalhe:

- Seção "Localização" visível apenas se `startLocation` ou `endLocation` existir
- **Início:** `[endereço]` → link `https://www.google.com/maps?q=LAT,LNG`
- **Fim:** `[endereço]` → link `https://www.google.com/maps?q=LAT,LNG`
- Inspeções antigas sem localização: seção oculta

---

## Arquivos a modificar

| Camada | Arquivo |
|--------|---------|
| Schema | `backend/prisma/schema.prisma` |
| Migration | `backend/prisma/migrations/` |
| Backend service | `backend/src/services/vehicle/checklistService.ts` |
| Backend routes | `backend/src/routes/checklist.ts` |
| Frontend types | `vehicle-app/src/types/vehicle.ts` |
| Frontend wizard | `vehicle-app/src/components/checklist/ChecklistWizard.tsx` |
| Frontend log | `vehicle-app/src/components/checklist/ChecklistHistoryTable.tsx` |
