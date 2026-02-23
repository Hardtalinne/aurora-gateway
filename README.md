# aurora-gateway

Production-grade Node.js API Gateway for secure authentication and authorization in microservices.

## Overview

`aurora-gateway` centraliza autenticação e autorização com JWT RS256 + JWKS, rotação de refresh token, revogação de sessão e readiness com checagem real de dependências. O fluxo OAuth2 mantém vínculo persistente entre conta do provider e usuário local para login consistente. O projeto usa Clean Architecture para isolar domínio, casos de uso e adaptadores de infraestrutura.

## Stack

- Node.js 20+
- TypeScript
- Express 5
- Prisma 6 + PostgreSQL (opcional por driver)
- Redis 5 (opcional para blocklist de access token)
- jose (JWT RS256/JWKS)
- pino / pino-http
- Vitest + Supertest
- Docker Compose + GitHub Actions

## Architecture

- `src/domain`: entidades e value objects
- `src/application`: use cases e ports
- `src/infrastructure`: adaptadores (in-memory, Prisma, Redis, segurança)
- `src/main`: composição, rotas e middlewares

Documentação de arquitetura: `docs/architecture.md`.

Documentação OAuth2: `docs/oauth2-extension.md`.

## Prerequisites

- Node.js 20+
- npm
- Docker + Docker Compose
- make (opcional, para atalhos do Makefile)

## Local Setup

1. Instale dependências:

```bash
npm install
```

2. Configure ambiente:

```bash
cp .env.example .env
```

3. Suba Postgres/Redis e prepare banco:

```bash
make bootstrap
```

4. Rode a API em modo desenvolvimento:

```bash
npm run dev
```

## Environment Variables

| Variável | Default | Obrigatória | Descrição |
|---|---|---|---|
| `NODE_ENV` | `development` | não | Ambiente da aplicação (`development`, `test`, `production`) |
| `PORT` | `3000` | não | Porta HTTP |
| `APP_NAME` | `aurora-gateway` | não | Nome lógico do serviço |
| `LOG_LEVEL` | `info` | não | Nível de log (`fatal` a `trace`) |
| `OTEL_ENABLED` | `false` | não | Habilita bootstrap OpenTelemetry |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | - | não | Endpoint OTLP HTTP para export de traces |
| `METRICS_ENABLED` | `true` | não | Habilita middleware e endpoint `/metrics` |
| `METRICS_PREFIX` | `aurora_gateway_` | não | Prefixo das métricas Prometheus |
| `OAUTH2_ENABLED` | `false` | não | Habilita rotas OAuth2 no gateway |
| `OAUTH2_CALLBACK_BASE_URL` | `http://localhost:3000` | quando `OAUTH2_ENABLED=true` | Base URL para callbacks OAuth2 |
| `OAUTH2_REDIRECT_ALLOWLIST` | `http://localhost:3000` | quando `OAUTH2_ENABLED=true` | Lista CSV de origens permitidas para redirect/callback OAuth2 |
| `GOOGLE_CLIENT_ID` | - | quando provider google habilitado | Client ID OAuth2 Google |
| `GOOGLE_CLIENT_SECRET` | - | quando provider google habilitado | Client Secret OAuth2 Google |
| `GITHUB_CLIENT_ID` | - | quando provider github habilitado | Client ID OAuth2 GitHub |
| `GITHUB_CLIENT_SECRET` | - | quando provider github habilitado | Client Secret OAuth2 GitHub |
| `PERSISTENCE_DRIVER` | `memory` | não | Driver de persistência (`memory` ou `prisma`) |
| `DATABASE_URL` | - | quando `prisma` | Connection string do PostgreSQL |
| `CACHE_DRIVER` | `memory` | não | Driver de cache/blocklist (`memory` ou `redis`) |
| `REDIS_URL` | `redis://localhost:6379` | quando `redis` | URL do Redis |
| `ADMIN_SEED_EMAIL` | `admin@aurora.local` | não | Email do seed admin |
| `ADMIN_SEED_PASSWORD` | `change-me-123` | não | Senha do seed admin |
| `CORS_ORIGINS` | `http://localhost:3000` | não | Origens permitidas (CSV) |
| `RATE_LIMIT_WINDOW_MS` | `60000` | não | Janela de rate limit global |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | não | Máximo de requests por janela (global) |
| `AUTH_RATE_LIMIT_MAX_REQUESTS` | `20` | não | Máximo para rotas de autenticação |
| `JWT_SECRET` | valor local de desenvolvimento | sim em produção | Secret para chave local de assinatura |
| `ACCESS_TOKEN_TTL_SECONDS` | `900` | não | TTL do access token |
| `REFRESH_TOKEN_TTL_SECONDS` | `604800` | não | TTL do refresh token |

## Scripts

| Script | Descrição |
|---|---|
| `npm run dev` | Sobe servidor com watch |
| `npm run build` | Compila TypeScript em `dist/` |
| `npm run start` | Executa build compilado |
| `npm run typecheck` | Type checking sem emissão |
| `npm run lint` | Lint do código `src` e `test` |
| `npm run format` | Formata projeto com Prettier |
| `npm run test` | Testes unitários + integração (memory) |
| `npm run test:integration` | Apenas integração |
| `npm run test:cov` | Testes com cobertura |
| `npm run prisma:generate` | Gera Prisma Client |
| `npm run prisma:migrate:dev` | Migração para desenvolvimento |
| `npm run prisma:migrate:deploy` | Aplica migrações em deploy |
| `npm run prisma:seed` | Executa seed admin |
| `npm run deps:up` | Sobe Postgres e Redis locais |
| `npm run deps:wait` | Aguarda dependências ficarem prontas |
| `npm run deps:down` | Derruba stack local |
| `npm run deps:logs` | Logs de Postgres/Redis |
| `npm run db:setup` | Generate + migrate deploy + seed |
| `npm run bootstrap:local` | Sobe dependências e prepara banco |

## API Endpoints

### Health

- `GET /health`
- `GET /ready`
- `GET /metrics`

### Public API docs

- `GET /openapi.json`
- `GET /docs`
- `GET /.well-known/jwks.json`

### Auth (`/v1`)

- `POST /v1/auth/login`
- `POST /v1/auth/refresh`
- `POST /v1/auth/revoke` (autenticado)
- `GET /v1/auth/validate`
- `GET /v1/auth/me` (autenticado)
- `GET /v1/auth/oauth2/:provider`
- `GET /v1/auth/oauth2/:provider/callback`
- `GET /v1/admin/ping` (role `admin`)

### OAuth2 identity safety

- O vínculo de identidade OAuth2 é persistido por provider/account (`provider`, `providerUserId`).
- Cada usuário pode ter no máximo um vínculo por provider.
- Tentativas de relink implícito para outra conta do mesmo provider retornam conflito `OAUTH2_IDENTITY_CONFLICT`.

### OAuth2 migration and linkage operations

- Rollout (forward-only):
	1. `npm run prisma:generate`
	2. `npm run prisma:migrate:deploy`
	3. `npm run prisma:seed`
- Pré-condições de produção:
	- `PERSISTENCE_DRIVER=prisma`
	- `DATABASE_URL` apontando para o banco alvo
- Regra de rollback: sem rollback destrutivo de schema; em incidentes, aplicar nova migration corretiva.
- Verificações pós-deploy:
	- autenticação OAuth2 via callback concluindo com emissão de tokens
	- repetição idempotente do mesmo provider/account mantendo vínculo estável
	- tentativa de relink implícito retornando `OAUTH2_IDENTITY_CONFLICT`

### OAuth2 resilience matrix (summary)

- Callback com `state` inválido/expirado/mismatch: `INVALID_OAUTH2_STATE`.
- Redirect fora da allowlist: `OAUTH2_REDIRECT_NOT_ALLOWED`.
- Provider profile incompatível com provider da callback: `OAUTH2_PROFILE_INVALID`.
- Identidade vinculada apontando para usuário inexistente: `OAUTH2_IDENTITY_INVALID`.
- Relink implícito para outra conta do mesmo provider: `OAUTH2_IDENTITY_CONFLICT`.
- Suíte Prisma obrigatória no CI: `test/integration/oauth2-prisma.spec.ts` no job `integration-deps`.

### Coverage review (latest run)

- Base command: `npm run test:cov`.
- `application/use-cases`: 96.55% lines, 93.15% branches, 100% functions.
- `domain` (barrel/index): 100% lines/branches/functions.
- `domain/entities`: 81.56% lines, 89.18% branches, 71.87% functions.
- `infrastructure/oauth2`: 84.12% lines, 91.30% branches, 77.77% functions.

## Testing

```bash
npm run test
npm run test:integration
npm run test:cov
```

## CI

Pipeline GitHub Actions em `.github/workflows/ci.yml`:

- `quality`: install, prisma generate, typecheck, lint, audit, testes, coverage, build
- `docker-build`: build da imagem Docker
- `integration-deps`: testes de integração com serviços reais (Postgres + Redis)
- inclui etapa obrigatória `Prisma OAuth2 integration tests (mandatory)` para `test/integration/oauth2-prisma.spec.ts`

## Commit Convention

Este projeto usa Conventional Commits.

Exemplos:

- `feat(auth): add jwt token issuance use case`
- `fix(main): handle invalid env values on startup`
- `docs(adr): add key rotation strategy decision`
- `test(integration): add login endpoint tests`
