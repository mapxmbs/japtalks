# Deploy no Vercel (Sistema Admin)

Para o build funcionar, o projeto **Sistema Admin** no Vercel deve usar a **raiz do repositório**:

1. No Vercel: **Project Settings → General → Root Directory**
2. Deixe **em branco** (ou use `.`) para que o `vercel.json` da raiz seja usado.
3. O build roda: `shared` → depois `sistema_admin`; o output é `sistema_admin/build`.

Se o Root Directory estiver como `sistema_admin`, o build falha porque a pasta `shared` não existe nesse contexto.
