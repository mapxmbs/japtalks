# JapFleet (JAPLog) — Módulo de Gestão de Frota

**Status:** Em produção  
**Tecnologia:** React + TypeScript + Vite + Tailwind CSS  
**Última atualização:** Março de 2026

---

## O que é?

O **JapFleet** é o módulo de gestão de frota do **JAPLog** (plataforma logística do JAPHub). Oferece controle completo de veículos, manutenções, combustível, localização em tempo real, checklist de inspeção, rotas, pneus e relatórios.

---

## Acesso

- **URL (modo unificado):** http://localhost:5175/japfleet  
- **URL direta (dev):** http://localhost:5178  
- **Base path:** `/japfleet/` (Vite) para funcionar atrás do proxy na porta 5175.

---

## Funcionalidades

| Rota | Descrição |
|------|-----------|
| `/japfleet` | Resumo — KPIs, alertas recentes, mini-mapa, gráficos de combustível e manutenção |
| `/japfleet/fleet` | Frota — Cadastro de veículos, grid, filtros, foto, Veloe Go |
| `/japfleet/maintenance` | Manutenções — Preventiva, corretiva, inspeção; aprovação; garantias |
| `/japfleet/preventive` | Alertas — Regras preventivas, planos por veículo, catálogo de serviços |
| `/japfleet/fuel` | Combustível — Abastecimentos, análise de consumo, Veloe |
| `/japfleet/map` | Mapa — Localização em tempo real (Mapbox), toolbar (busca, filtros, enviar localização) |
| `/japfleet/checklist` | Checklist — Inspeção digital, templates configuráveis, criar OS a partir de falhas |
| `/japfleet/checklist/:id` | Detalhe da inspeção — Pontuação, falhas, fotos, imprimir |
| `/japfleet/routes` | Rotas — Gestão de rotas e entregas, geocoding, compartilhar rota pública |
| `/japfleet/tyres` | Pneus — Cadastro, instalação, rotação, baixa |
| `/japfleet/reports` | Relatórios — Custos, eficiência, exportação |
| `/japfleet/fuel-audit` | Auditoria de combustível |
| `/japfleet/permissions` | Permissões — Gestão de acessos por usuário (vehicle.*) |

Rotas públicas (sem login): `/enviar-localizacao`, `/rotas/publica/:token`.

---

## Estrutura principal

```
japfleet/
  src/
    App.tsx                 # Rotas e layout
    main.tsx
    pages/                  # Páginas (Resumo, Frota, Mapa, Checklist, etc.)
    components/
      layout/               # JapLogLayout, ModuleSidebar, Topbar, SloganFooter
      map/                  # MapView, MapToolbar, MapVehicleCard
      fleet/                # FleetGrid, FleetVehicleCard, FleetKpiCards
      resumo/               # KPIs, alertas, mini-mapa, gráficos
      vehicles/             # VehicleList, VehicleForm, MaintenanceForm, etc.
      routes/               # Rotas e entregas (RouteForm, RouteMapView, etc.)
      tyres/                # Pneus
      reports/              # Relatórios
      ui/                   # Card, Button, LoadingView, etc.
    hooks/                  # useVehiclesCache, useVehiclePermissions, useModuleSidebar
    context/                # PermissionContext
    services/               # vehicleApi.ts (chamadas à API)
    types/                  # vehicle.ts
  public/
  vite.config.ts            # base: '/japfleet/', port: 5178, proxy /api
```

---

## Backend

Todas as chamadas passam pela API do JAPHub (`/api/*`). Principais prefixos:

- `/api/vehicles` — Veículos, alertas, stats, location-link  
- `/api/maintenances` — Manutenções  
- `/api/fuel-entries` — Abastecimentos  
- `/api/vehicle-locations` — Localização (latest, driver, webhook tracker)  
- `/api/checklist`, `/api/checklist-templates`, `/api/checklist-assignments` — Checklist  
- `/api/routes` — Rotas e entregas  
- `/api/tyres` — Pneus  
- `/api/vehicle-permissions` — Permissões e impersonation  

---

## Permissões

Acesso controlado por flags por usuário (ex.: `canViewFleet`, `canAccessMap`, `canAccessChecklist`). Definições no backend (`vehicle.*`); frontend usa `useVehiclePermissions` e `ProtectedRoute`. Admin pode usar “Visualizar como” (somente leitura nas rotas de frota).

---

## Design

Segue o **design system JAPHub** (@japhub/ui): paleta grayscale (japhub-gray-*, japhub-black, japhub-white), acentos contextuais (success, error, info), componentes compartilhados e preset Tailwind.

---

## Documentação detalhada

- [01_JAPLOG_PLATAFORMA.md](../docs/documentacao/01_JAPLOG_PLATAFORMA.md) — Visão do JAPLog e módulos  
- [02_JAPFLEET_IMPLEMENTADO.md](../docs/documentacao/02_JAPFLEET_IMPLEMENTADO.md) — Funcionalidades implementadas e endpoints  
- [03_JAPFLEET_ROADMAP.md](../docs/documentacao/03_JAPFLEET_ROADMAP.md) — Roadmap  

---

**Mantido por:** Equipe JAPHub / Japurá Pneus
