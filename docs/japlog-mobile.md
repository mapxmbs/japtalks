# JapFleet Mobile – Rascunho de implementação

## Objetivo

App mobile para **check-in de veículos** e **registro de fotos de condições** (inspeção rotineira) do módulo JapFleet (JapLog).

## Escopo mínimo

1. **Check-in de veículos**
   - Usuário seleciona veículo (lista da API de veículos).
   - Confirma check-in (timestamp + localização opcional).
   - Backend: `POST /api/vehicle-check-ins/:vehicleId` (body: `lat`, `lng` opcionais).  
   - Backend: `GET /api/vehicle-check-ins/:vehicleId` (histórico de check-ins do veículo).

2. **Fotos de condição (inspeção)**
   - No check-in ou em tela separada: usuário tira/upload de fotos (ex.: frente, traseira, interior, odômetro).
   - Backend: modelo `VehicleInspection` (vehicleId, userId, inspectedAt, checkInId opcional, notes) e anexos via tabela `File` (campo `vehicleInspectionId`).
   - Fluxo sugerido: criar inspeção via API e depois enviar fotos para `/api/files/upload` com `vehicleInspectionId` (quando o backend suportar).

## APIs utilizadas

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/vehicles` | Listar veículos (para seleção no check-in). |
| GET | `/api/vehicle-check-ins/:vehicleId` | Listar check-ins do veículo. |
| POST | `/api/vehicle-check-ins/:vehicleId` | Registrar check-in (body: `{ lat?, lng? }`). |
| POST | `/api/vehicle-locations/:vehicleId` | Enviar localização (body: `{ lat, lng }` ou `{ points: [{ lat, lng, recordedAt? }] }`). |
| POST | `/api/files/upload` | Upload de arquivo (futuro: `vehicleInspectionId` no body para vincular à inspeção). |

Autenticação: header `Authorization: Bearer <token>` (mesmo JWT do login web).

## Stack recomendada

- **Expo (React Native)** no monorepo (ex.: `apps/japfleet-mobile` ou pasta `japfleet-mobile/`).
- Autenticação: mesmo backend (login com token no storage).
- Telas: lista de veículos, tela de check-in (botão “Fazer check-in”), tela de inspeção/fotos (câmera ou galeria, múltiplas fotos).

## Estrutura sugerida do app (Expo)

```
japfleet-mobile/
  App.tsx
  app/
    (tabs)/
      index.tsx        # Lista de veículos
      check-in.tsx     # Tela de check-in (veículo selecionado)
      inspection.tsx   # Câmera/fotos da inspeção
  services/
    api.ts            # Cliente HTTP (baseURL, token)
  hooks/
    useAuth.ts
```

## Próximos passos

1. Criar projeto Expo e configurar `baseURL` e fluxo de auth (token).
2. Implementar lista de veículos (GET /api/vehicles) e tela de check-in (POST /api/vehicle-check-ins/:vehicleId).
3. Implementar envio de localização (POST /api/vehicle-locations/:vehicleId) opcional no check-in.
4. Definir endpoint de criação de inspeção (ex.: POST /api/vehicle-inspections) e extensão do upload de arquivos com `vehicleInspectionId`.
5. Implementar tela de fotos (câmera/galeria) e upload vinculado à inspeção.

## Migrations pendentes

As tabelas `vehicle_check_ins` e `vehicle_inspections` (e o campo `vehicle_inspection_id` em `files`) precisam ser criadas no banco. Use as migrations do Prisma ou o SQL em `backend/prisma/migration_japlog_fuel_locations_preventive.sql` (e um arquivo equivalente para check_ins e inspections, se gerado separadamente).
