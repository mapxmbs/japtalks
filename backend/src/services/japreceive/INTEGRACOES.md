# JAPReceive – Integrações futuras

Este diretório é o ponto central dos **serviços** do módulo JAPReceive. As rotas HTTP ficam em `backend/src/routes/japreceive.ts`.

## Estrutura recomendada ao adicionar integrações

1. **Novo serviço**  
   Criar arquivo neste diretório, ex.: `metasService.ts`, `cobrancaExternaService.ts`.  
   Usar variáveis de ambiente para URLs e chaves de API (nunca commitar segredos).

2. **Rotas**  
   Em `routes/japreceive.ts`, adicionar endpoints que chamem esses serviços.  
   Ex.: `GET /api/japreceive/metas`, `POST /api/japreceive/integrations/xyz/sync`.

3. **Config**  
   Configurações não sensíveis (feature flags, base URLs públicas) podem ser expostas em `GET /api/japreceive/config` para o frontend.

4. **Frontend**  
   O client do JAPReceive em `japfinance-app/src/services/japreceive/` já está preparado para novos métodos e tipos.

## Exemplo de serviço de integração externa

```ts
// cobrancaExternaService.ts (exemplo futuro)
export async function syncWithExternalApi(tenantId: string) {
  const baseUrl = process.env.JAPRECEIVE_EXTERNAL_API_URL;
  const apiKey = process.env.JAPRECEIVE_EXTERNAL_API_KEY;
  if (!baseUrl || !apiKey) throw new Error('Integração não configurada');
  // ...
}
```

Variáveis como `JAPRECEIVE_EXTERNAL_*` devem ser documentadas em `.env.example` quando existirem.
