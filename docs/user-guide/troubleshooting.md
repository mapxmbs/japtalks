# 🚨 Troubleshooting rápido

Última atualização: Jan/2025

---

## Portas em uso
Sintomas: erro EADDRINUSE, app não sobe.  
Solução (Windows):
```powershell
Get-Process -Name "node" | Stop-Process -Force
netstat -ano | findstr :3000
netstat -ano | findstr :3001
netstat -ano | findstr :5173
netstat -ano | findstr :5174
netstat -ano | findstr :5175
netstat -ano | findstr :5176
```
Relançar: `npm run dev`.

---

## Dependências quebradas / "module not found"
```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm run install:all
```

---

## CORS / API inacessível
Checar .env do backend:
```
ALLOWED_DOMAINS=japura.com.br
CORS_ORIGINS=http://localhost:5175,http://localhost:5173,http://localhost:5174,http://localhost:5176,http://localhost:3000
```
Checar `VITE_API_URL`/URLs nos apps. Reiniciar backend.

---

## JWT inválido / 401
- Confirmar `JWT_SECRET` no backend.
- Limpar storage do navegador (logout).
- Login novamente via Auth (5175).

---

## Banco não conecta (dev)
```powershell
Get-Service postgresql*   # verificar serviço
psql -h localhost -U postgres -d japhub   # testar
```
Ver `DATABASE_URL` no backend.

---

## Build/Shared desatualizado
Se alterar `shared/`:
```bash
cd shared && npm run build
```
Depois reinstale deps do app se necessário.

---

## Checks rápidos
- `http://localhost:3001/api/health` → 200.
- Login em 5175 funciona.
- Dashboard 5173 cria/publica; Submission 5174 envia; JAPFinance 5176 abre; Admin 3000 lista usuários.

---

## Onde pedir ajuda
- Abra issue no GitHub com: passos, erro/log, qual app/porta, o que esperava acontecer.
