# JAPReceive – Integrações do módulo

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

## Integração Serasa/SPC (SOAP)

Arquivos principais:

- `serasaTypes.ts` (tipos SOAP/XSD)
- `serasaSoapClient.ts` (cliente SOAP com HTTP Basic Auth)
- `serasaService.ts` (regra de negócio + persistência Prisma)

Endpoints REST expostos no módulo:

- `GET /api/japreceive/serasa/titulos`
- `POST /api/japreceive/serasa/incluir`
- `POST /api/japreceive/serasa/excluir`
- `GET /api/japreceive/serasa/consulta/:documento`
- `GET /api/japreceive/serasa/naturezas`
- `GET /api/japreceive/serasa/motivos-exclusao`
- `GET /api/japreceive/serasa/tipos-devedor`
- `POST /api/japreceive/serasa/busca-fonetica`

Variáveis de ambiente necessárias:

- `SERASA_SPC_CONSULTA_URL` (endpoint SOAP de consultas)
- `SERASA_SPC_INCLUSAO_URL` (endpoint SOAP de inclusão/exclusão)
- `SERASA_SPC_BUSCA_URL` (endpoint SOAP de busca fonética)
- `SERASA_SPC_CHEQUE_URL` (endpoint SOAP de cheque lojista)
- `SERASA_SPC_USERNAME` (campo `Operador` para Basic Auth)
- `SERASA_SPC_PASSWORD` (campo `SenhaWebService` para Basic Auth)
- `SERASA_SPC_CODIGO_PRODUTO` (default da consulta, ex.: `305`)
- `SERASA_SPC_CODIGO_TIPO_DEVEDOR` (default inclusão, ex.: `C`)
- `SERASA_SPC_NATUREZA_INCLUSAO_ID` (opcional, força natureza padrão)
- `SERASA_SPC_DEFAULT_DATA_NASCIMENTO` (fallback obrigatório para PF sem data local)
- `SERASA_SPC_TIMEOUT_MS` (timeout HTTP em ms, opcional)
- `SERASA_SPC_MAX_RETRIES` (retries HTTP, opcional)

Integração com a régua:

- D+30 (`ADMIN`): envio para Serasa (`incluirSpc`) e status `EM_HIBERNACAO_SERASA`
- D+48 (`ADMIN`): status `NEGATIVADO_SERASA`
- Baixa SISPRO paga: tentativa de exclusão automática no Serasa (`excluirSpc`)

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
