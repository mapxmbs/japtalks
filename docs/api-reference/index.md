# 📖 API Reference (Resumo)

Última atualização: Jan/2025

---

## Base
- API: `http://localhost:3001/api`
- Use `@japhub/shared` (helpers de URL e auth) quando possível.
- `baseURL` termina com `/api`; endpoints **não** começam com `/api`.

---

## Autenticação
- JWT (access/refresh), Google OAuth.
- Header: `Authorization: Bearer <token>`.
- Refresh: `POST /api/auth/refresh` com refreshToken.

---

## Endpoints principais (resumo)
- Auth: `/api/auth/login`, `/api/auth/refresh`, `/api/auth/logout`.
- Forms: `/api/forms` (CRUD, publish/unpublish).
- Submissions: `/api/submissions` (CRUD).
- Users/Roles: `/api/users`.
- Health: `/api/health`.
(Demais módulos seguem padrão REST; consultar código para detalhes.)

---

## Respostas (padrão)
```json
{
  "success": true,
  "data": {},
  "message": "opcional"
}
```
Erros: `success: false`, `error`/`message`.

---

## Códigos comuns
- 400/422: validação
- 401: não autenticado
- 403: sem permissão
- 404: não encontrado
- 429: rate limit
- 500: erro interno

---

## Paginação (quando suportado)
`page`, `limit`, `search`, `sort`, `order`.

---

## Referências
- Arquitetura: `architecture/overview.md`
- Backend: `backend/overview.md`
- Segurança: `backend/security.md`
