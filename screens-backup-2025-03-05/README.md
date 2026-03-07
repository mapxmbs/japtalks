# Backup das telas — 05/03/2025

Cópia da versão atual das três telas principais do JAPHub, para referência ou restauração.

## Conteúdo

| Arquivo | Tela | Origem |
|--------|------|--------|
| `AppSelector-tela-inicial.tsx` | Tela inicial do portal (seleção de módulos) | `auth-app/src/pages/AppSelector.tsx` |
| `Login-tela-login.tsx` | Tela de login do JAPHub | `auth-app/src/pages/Login.tsx` |
| `MainDashboard-tela-japform.tsx` | Tela principal do JAPForm (dashboard) | `dashboard-app/src/pages/MainDashboard.tsx` |

## Como restaurar

- **Tela inicial:** copiar `AppSelector-tela-inicial.tsx` para `auth-app/src/pages/AppSelector.tsx` (ajustar imports se necessário: `../config/icons`).
- **Login:** copiar `Login-tela-login.tsx` para `auth-app/src/pages/Login.tsx`.
- **JAPForm:** copiar `MainDashboard-tela-japform.tsx` para `dashboard-app/src/pages/MainDashboard.tsx`. Os componentes usados (Sidebar, HeroSection, NavigationCards, QuickStats, etc.) continuam em `dashboard-app/src/components/`.

## Observação

Os arquivos desta pasta são cópias de referência. Eles importam de caminhos relativos ao projeto original (ex.: `../config/icons`, `../contexts/AuthContext`). Para usar em outro lugar, ajuste os imports conforme a estrutura do projeto.
