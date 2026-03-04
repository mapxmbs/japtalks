# Indice de Documentacao

**Atualizacao**: Janeiro 2026

---

## Navegacao Rapida

| Topico | Link | Descricao |
|--------|------|-----------|
| Inicio Rapido | [01-getting-started.md](./01-getting-started.md) | Setup e primeiro acesso |
| Visao Geral | [02-project-overview.md](./02-project-overview.md) | Arquitetura e modulos |
| Instalacao Dev | [03-instalacao-desenvolvimento.md](./03-instalacao-desenvolvimento.md) | Setup Windows/Supabase |
| Arquitetura | [architecture/overview.md](./architecture/overview.md) | Diagrama e fluxos |
| Backend | [backend/overview.md](./backend/overview.md) | API e servicos |
| Banco de Dados | [backend/database.md](./backend/database.md) | Schema, migrations, indices |
| Frontend | [frontend/overview.md](./frontend/overview.md) | Apps e componentes |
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
    database.md        # Padrao interno de DB/migrations
    security.md
  frontend/
    overview.md
  deployment/
    producao.md
  user-guide/
    troubleshooting.md
```

---

## Politica de Atualizacao

- Manter docs curtos e atuais
- Sem historicos longos (usar CHANGELOG.md para isso)
- Seguir Conventional Commits em mudancas de docs (`docs: ...`)
