# Indice de Documentacao

**Atualização:** Março de 2026

---

## Navegação Rápida

| Tópico | Link | Descrição |
|--------|------|-----------|
| **Documento único (tudo)** | [PLATAFORMA_COMPLETA.md](./PLATAFORMA_COMPLETA.md) | Estrutura, funcionalidades, backend, design, deploy em um só arquivo |
| Início Rápido | [01-getting-started.md](./01-getting-started.md) | Setup e primeiro acesso |
| Visão Geral | [02-project-overview.md](./02-project-overview.md) | Arquitetura, módulos, proxy, permissões |
| Instalação Dev | [03-instalacao-desenvolvimento.md](./03-instalacao-desenvolvimento.md) | Setup Windows/Supabase |
| Arquitetura | [architecture/overview.md](./architecture/overview.md) | Diagrama, fluxos, proxy |
| Backend | [backend/overview.md](./backend/overview.md) | API completa e rotas |
| Banco de Dados | [backend/database.md](./backend/database.md) | Schema, migrations, índices |
| Frontend | [frontend/overview.md](./frontend/overview.md) | Apps (auth, JAPForm, JAPFinance, JAPLog) |
| JAPLog / JapFleet | [documentacao/01_JAPLOG_PLATAFORMA.md](./documentacao/01_JAPLOG_PLATAFORMA.md) · [02_JAPFLEET_IMPLEMENTADO.md](./documentacao/02_JAPFLEET_IMPLEMENTADO.md) | Frota, mapa, checklist, rotas |
| JapStation (app) | [../japstation-app/docs/JAPSTATION.md](../japstation-app/docs/JAPSTATION.md) | Projetos, configurações, permissões UI |
| JapStation (backend) | [../backend/JAPSTATION_BACKEND_MANUAL.md](../backend/JAPSTATION_BACKEND_MANUAL.md) | API `/api/japstation`, `/team/access*`, Prisma, auth do módulo |
| Design system (loading + cross-app) | [../DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md) §14 | Tokens, checklist, `JapHubLoadingView` |
| Deploy | [deployment/producao.md](./deployment/producao.md) | Vercel/Railway |
| Troubleshooting | [user-guide/troubleshooting.md](./user-guide/troubleshooting.md) | Problemas comuns |

---

## Como Usar Esta Documentacao

1. **Novo no projeto?** Comece por [01-getting-started.md](./01-getting-started.md)
2. **Entender modulos/portas?** Veja [architecture/overview.md](./architecture/overview.md)
3. **Backend/seguranca/DB?** Veja [backend/overview.md](./backend/overview.md) e [backend/database.md](./backend/database.md)
4. **Frontend (apps)?** Veja [frontend/overview.md](./frontend/overview.md)
5. **Deploy?** Veja [deployment/producao.md](./deployment/producao.md)
6. **Problemas?** Veja [user-guide/troubleshooting.md](./user-guide/troubleshooting.md)

---

## Documentacao no Backend

Alem do `docs/`, o backend tem documentacao especifica:
- `backend/INDICE_APLICACAO.md` - Indices do banco de dados
- `backend/scripts/generate-migration-sql.ps1` - Gerador de SQL de migracao

---

## Estrutura

```
docs/
  00-index.md          # Este arquivo
  01-getting-started.md
  02-project-overview.md
  03-instalacao-desenvolvimento.md
  architecture/
    overview.md
  backend/
    overview.md
    database.md
    security.md
  frontend/
    overview.md
  documentacao/
    01_JAPLOG_PLATAFORMA.md
    02_JAPFLEET_IMPLEMENTADO.md
    03_JAPFLEET_ROADMAP.md
  deployment/
    producao.md
  user-guide/
    troubleshooting.md
```

---

## Política de Atualização

- Manter docs curtos e atuais
- Sem historicos longos (usar CHANGELOG.md para isso)
- Seguir Conventional Commits em mudancas de docs (`docs: ...`)
