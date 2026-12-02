#!/usr/bin/env bash
# Integration test harness for the account identity-link contract.
#
# Default mode: stand up the real local stack — docker Postgres with the
# control-plane and application schemas, plus the real lore-auth-gateway
# binary (sealed-file JWT + pepper providers, no AWS) — then run
# src/lib/account/link.integration.test.ts over live gRPC + admin HTTP.
#
#   frontend/scripts/test-account-integration.sh
#
# External mode: when AUTH_GATEWAY_GRPC_ADDRESS / AUTH_GATEWAY_ADMIN_URL /
# AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN are already exported, the local stack is
# skipped and the test targets that gateway. The test still needs
# CONTROL_PLANE_DATABASE_URL and ACCOUNT_TEST_DATABASE_URL for fixture
# seeding, so production runs need fixtures pre-provisioned instead.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
FRONTEND="$ROOT/frontend"
CONTROL="$ROOT/control-plane"
TEST_FILE="src/lib/account/link.integration.test.ts"

if [[ -n "${AUTH_GATEWAY_GRPC_ADDRESS:-}" && -n "${AUTH_GATEWAY_ADMIN_URL:-}" && -n "${AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN:-}" ]]; then
  echo "[integ] external gateway configured; running test against $AUTH_GATEWAY_GRPC_ADDRESS"
  cd "$FRONTEND"
  exec npx vitest run --config vitest.account.config.ts "$TEST_FILE"
fi

echo "[integ] starting local postgres"
docker compose -f "$CONTROL/docker-compose.yml" up -d postgres >/dev/null
for _ in $(seq 1 30); do
  docker exec control-plane-postgres pg_isready -U portals_admin -d portals >/dev/null 2>&1 && break
  sleep 2
done

echo "[integ] applying control-plane migrations"
for f in "$CONTROL"/persistence/migrations/*.sql; do
  docker exec -i control-plane-postgres psql -U portals_admin -d portals -v ON_ERROR_STOP=1 -q < "$f"
done

echo "[integ] recreating scratch application database"
docker exec control-plane-postgres psql -U portals_admin -d portals -c "DROP DATABASE IF EXISTS portals_app_test" >/dev/null
docker exec control-plane-postgres psql -U portals_admin -d portals -c "CREATE DATABASE portals_app_test" >/dev/null
for f in "$FRONTEND"/migrations/*.sql; do
  # 014_rename_kickoff_to_launch.sql predates a schema rename and cannot apply
  # to a fresh database; production databases applied it when the column
  # existed. Other failures surface through the test itself.
  docker exec -i control-plane-postgres psql -U portals_admin -d portals_app_test -v ON_ERROR_STOP=1 -q < "$f" \
    || echo "[integ] WARNING: $f failed to apply (continuing)"
done

WORK="$(mktemp -d)"
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$WORK/jwt.pem" 2>/dev/null
openssl rand -base64 32 > "$WORK/pepper.txt"
ADMIN_TOKEN="integ-admin-$(openssl rand -hex 16)"

echo "[integ] building lore-auth-gateway"
(cd "$CONTROL" && cargo build -p auth-gateway --quiet)

echo "[integ] starting gateway on 127.0.0.1:8084-8087"
INTERNAL_ADMIN_TOKEN="$ADMIN_TOKEN" \
DATABASE_URL="postgresql://portals_admin:portals_password@localhost:5432/portals" \
PUBLIC_BASE_URL="https://test-gateway.local" \
JWT_ISSUER="https://test-gateway.local" \
JWT_KID="local-integ-kid" \
JWT_SIGNING_ENABLED="true" \
JWT_LOCAL_PRIVATE_KEY_PATH="$WORK/jwt.pem" \
API_KEY_PEPPER_BASE64="$(cat "$WORK/pepper.txt")" \
LORE_ENV="test" \
OIDC_ISSUER="https://test-oidc.local" \
OIDC_CLIENT_ID="test-client" \
OIDC_REDIRECT_URI="https://test-gateway.local/callback" \
GRPC_LISTEN_ADDR="127.0.0.1:8084" \
HTTP_LISTEN_ADDR="127.0.0.1:8085" \
INTERNAL_LISTEN_ADDR="127.0.0.1:8086" \
REBAC_LISTEN_ADDR="127.0.0.1:8087" \
"$CONTROL/target/debug/lore-auth-gateway" > "$WORK/gateway.log" 2>&1 &
GATEWAY_PID=$!
trap 'kill "$GATEWAY_PID" 2>/dev/null || true; rm -rf "$WORK"' EXIT

for _ in $(seq 1 30); do
  curl -sf http://127.0.0.1:8085/healthz >/dev/null 2>&1 && curl -sf http://127.0.0.1:8086/healthz >/dev/null 2>&1 && break
  sleep 1
done
curl -sf http://127.0.0.1:8086/healthz >/dev/null || { echo "[integ] gateway failed to start"; cat "$WORK/gateway.log"; exit 1; }

echo "[integ] running test"
cd "$FRONTEND"
AUTH_GATEWAY_GRPC_ADDRESS="127.0.0.1:8084" \
AUTH_GATEWAY_GRPC_TLS="false" \
AUTH_GATEWAY_ADMIN_URL="http://127.0.0.1:8086" \
AUTH_GATEWAY_INTERNAL_ADMIN_TOKEN="$ADMIN_TOKEN" \
CONTROL_PLANE_DATABASE_URL="postgresql://portals_admin:portals_password@localhost:5432/portals" \
ACCOUNT_TEST_DATABASE_URL="postgresql://portals_admin:portals_password@localhost:5432/portals_app_test" \
LEADS_DRY_RUN="true" \
  npx vitest run --config vitest.account.config.ts "$TEST_FILE"
