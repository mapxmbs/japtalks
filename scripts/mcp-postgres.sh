#!/usr/bin/env bash
# Usado pelo MCP Postgres no Cursor (.cursor/mcp.json).
# Lê DATABASE_URL de backend/env (ou backend/.env) para não colar senha no JSON.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
for f in "$ROOT/backend/env" "$ROOT/backend/.env"; do
  if [[ -f "$f" ]]; then
    set -a
    # shellcheck disable=SC1090
    source "$f"
    set +a
    break
  fi
done
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "mcp-postgres: DATABASE_URL não definido. Configure backend/env ou backend/.env" >&2
  exit 1
fi
exec npx -y @modelcontextprotocol/server-postgres "$DATABASE_URL"
