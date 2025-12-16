# 🤝 Contribuição (Fluxo Enxuto)

Estado: Dev + Produção | Última atualização: Jan/2025

---

## Branches e commits
- Branches: `feature/`, `bugfix/`, `hotfix/`.
- Commits: Conventional Commits (`feat: ...`, `fix: ...`, `docs: ...`, `chore: ...`, `test: ...`).

Exemplos:
```bash
git checkout -b feature/nova-funcionalidade
git commit -m "feat: adiciona fluxo X"
git commit -m "fix: corrige validação Y"
```

---

## Fluxo para abrir PR
1) Criar branch (`feature/` ou `bugfix/`).  
2) Rodar local: `npm run dev`.  
3) Testar fluxos críticos: login (5175), dashboard (5173) cria/publica, submission (5174) envia, japfinance (5176) abre, admin (3000) lista usuários.  
4) Commitar (pequeno e descritivo).  
5) Push e abrir PR no GitHub com:
   - O que mudou.
   - Como testar (passos e URLs).
   - Riscos conhecidos/pendências, se houver.

---

## Smoke tests rápidos antes do PR
- Auth: login ok.
- Dashboard: criar/publicar formulário.
- Submission: enviar formulário publicado.
- JAPFinance: carrega e navega após login.
- API health: `http://localhost:3001/api/health`.

---

## Ambiente local
```bash
npm run install:all   # instala tudo
npm run dev           # sobe todos os apps
# se alterar shared:
cd shared && npm run build
```

---

## Comunicação e issues
- Bugs ou features: abrir issue no GitHub com passos, impacto e, se possível, screenshots.
- Dúvidas: comentar na issue ou PR.

---

## Referências
- Onboarding: `01-getting-started.md`
- Visão geral: `02-project-overview.md`
- Deploy: `deployment/producao.md`
