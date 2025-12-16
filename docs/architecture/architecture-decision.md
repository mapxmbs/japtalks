# Decisão Arquitetural - Modelo JotForm (5 apps)

Data: 20/10/2025 (atualizado: Jan/2025)  
Status: ✅ Implementado

---

## Resumo
Ecossistema modular com login único e backend central. Formulários seguem o padrão público vs interno; demais módulos (financeiro e os próximos) usam o mesmo modelo modular, sem depender de um “app único”.

---

## Problema (antes)
- App admin gigante misturando público/interno.
- Funcionalidades duplicadas (FormBuilder, inbox).
- Dúvida sobre onde criar/gerenciar/aprovar ou administrar o sistema.

---

## Solução (agora)
- 5 apps separados por público/perfil:
  - Auth-App (login único, seletor) — 5175
  - Submission-App (público de formulários) — 5174
  - Dashboard-App (interno de formulários: criar/gerir/aprovar) — 5173
  - JAPFinance (financeiro) — 5176
  - Sistema Admin (super-admin) — 3000
- Backend único (3001) como fonte de verdade; apps só falam com o backend.

---

## Decisões chave
1) Público vs interno no módulo de formulários: app público (Submission) leve; app interno (Dashboard) robusto.  
2) FormBuilder no Dashboard-App, não no Admin.  
3) Admin do Sistema separado para usuários/permissões/config global.  
4) Módulos verticais (ex.: JAPFinance) seguem o mesmo modelo modular, usando o mesmo auth/backend.  
5) Auth centralizado com Google OAuth + JWT; permissões no backend.

---

## Integração
- Login em Auth → tokens JWT → apps consomem API backend.
- Sem comunicação direta entre apps; somente via backend.
- Shared lib para helpers/componentes (`shared/dist`).
- CORS e rate limit configurados por ambiente no backend.

---

## Benefícios
- Isolamento por público/uso; menos regressão cruzada.
- Deploy/domínios independentes por módulo.
- Escalável: novos módulos seguem “um app = um domínio”.

---

## Referências
- Arquitetura geral: `architecture/overview.md`
- Integração entre apps: `architecture/integracao-apps.md`
- Plano de apps: `architecture/plano-aplicacoes.md`

