# Commits Git - Correção e Melhorias JapFleet

Execute os seguintes comandos na ordem para criar os commits organizados:

## Fase 1: Garantias

```bash
# Commit 1: Criação automática de garantias
git add backend/src/services/vehicle/maintenanceService.ts backend/src/validation/vehicleSchemas.ts backend/src/routes/maintenances.ts shared/utils/config.ts vehicle-app/src/services/vehicleApi.ts vehicle-app/src/components/vehicles/MaintenanceForm.tsx vehicle-app/src/components/fleet/VehicleDetailModal.tsx
git commit -m "fix: criação automática de garantias em manutenções | japfleet"

# Commit 2: Rotas de garantias
git add backend/src/routes/maintenances.ts shared/utils/config.ts vehicle-app/src/services/vehicleApi.ts
git commit -m "feat: rotas de gerenciamento de garantias | japfleet"

# Commit 3: Exibição de garantias
git add vehicle-app/src/components/fleet/VehicleDetailModal.tsx
git commit -m "feat: exibição de garantias no frontend | japfleet"
```

## Fase 2: Alertas

```bash
# Commit 4: Modelo VehicleAlert
git add backend/prisma/schema.prisma backend/prisma/migration_add_vehicle_alert.sql
git commit -m "feat: modelo VehicleAlert para confirmação | japfleet"

# Commit 5: Serviço de alertas
git add backend/src/services/vehicle/alertService.ts backend/src/services/vehicle/vehicleService.ts backend/src/routes/vehicles.ts
git commit -m "feat: serviço de alertas com resolução | japfleet"

# Commit 6: Frontend de alertas
git add vehicle-app/src/components/resumo/RecentAlerts.tsx vehicle-app/src/services/vehicleApi.ts vehicle-app/src/types/vehicle.ts shared/utils/config.ts
git commit -m "feat: confirmação de alertas no frontend | japfleet"
```

## Fase 3: Botões

```bash
# Commit 7: Correção de botões
git add vehicle-app/src/components/maintenance/MaintenanceTable.tsx vehicle-app/src/components/fuel/FuelHistoryTable.tsx
git commit -m "fix: handlers de botões não funcionais | japfleet"
```

## Fase 4: Testes

```bash
# Commit 8: Testes backend
git add backend/src/services/vehicle/__tests__/ backend/src/routes/__tests__/
git commit -m "test: suite de testes backend | japfleet"

# Commit 9: Testes frontend
git add vehicle-app/src/components/__tests__/ vehicle-app/src/test/ vehicle-app/vitest.config.ts vehicle-app/package.json
git commit -m "test: testes de integração e frontend | japfleet"
```

## Fase 5: Validação e Build

```bash
# Commit 10: Validações
git add backend/src/validation/vehicleSchemas.ts
git commit -m "refactor: validações Zod fortalecidas | japfleet"

# Commit 11: Scripts de build
git add backend/package.json vehicle-app/package.json
git commit -m "chore: scripts de build e validação | japfleet"
```
