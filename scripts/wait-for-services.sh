#!/usr/bin/env bash
set -euo pipefail

echo "[aurora] waiting for postgres..."
until docker compose exec -T postgres pg_isready -U postgres -d aurora_gateway >/dev/null 2>&1; do
  sleep 2
done

echo "[aurora] waiting for redis..."
until [ "$(docker compose exec -T redis redis-cli ping 2>/dev/null || true)" = "PONG" ]; do
  sleep 2
done

echo "[aurora] dependencies are ready"
