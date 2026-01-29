# JAPHub - Status do Projeto

**Atualizacao**: Janeiro 2026 | **Estado**: Producao

---

## Resumo

- Plataforma modular com 6 apps + backend + shared
- Em producao e em desenvolvimento ativo
- Prioridade atual: estabilidade em producao

---

## Modulos

| App | Porta | Status |
|-----|-------|--------|
| auth-app | 5175 | Ativo |
| submission-app | 5174 | Ativo |
| dashboard-app | 5173 | Ativo |
| japfinance-app | 5176 | Ativo |
| sistema_admin | 3000 | Ativo |
| backend | 3001 | Ativo |
| shared | - | Ativo |

---

## Checks Rapidos (Smoke Test)

- [ ] Login em http://localhost:5175 funciona
- [ ] Dashboard http://localhost:5173 cria/publica formularios
- [ ] Submission http://localhost:5174 envia formulario publicado
- [ ] JAPFinance http://localhost:5176 carrega apos login
- [ ] Sistema Admin http://localhost:3000 lista/edita usuarios
- [ ] API http://localhost:3001/api/health responde 200

---

## Proximos Passos

1. Garantir estabilidade em producao (fluxos principais)
2. Manter docs curtas e atualizadas
3. Validar flows principais antes de PR/merge

---

## Referencias

- Onboarding: [01-getting-started.md](./01-getting-started.md)
- Visao: [02-project-overview.md](./02-project-overview.md)
- Arquitetura: [architecture/overview.md](./architecture/overview.md)
- Banco de Dados: [backend/database.md](./backend/database.md)
- Deploy: [deployment/producao.md](./deployment/producao.md)
