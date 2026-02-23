# aurora-gateway

Gateway de autenticação/autorização em Node.js com JWT RS256, JWKS, refresh token com rotação/revogação, OAuth2 (Google/GitHub), observabilidade e CI com quality gates.

## Visão Geral

O `aurora-gateway` centraliza autenticação para aplicações e serviços com:

- login local com emissão de access/refresh tokens,
- validação e revogação de sessão,
- JWKS público para verificação distribuída de tokens,
- OAuth2/OIDC com vínculo persistente de identidade,
- suporte opcional a PostgreSQL/Redis por driver,
- logs estruturados + métricas + traces (baseline).

## Stack

- Node.js 20+
- TypeScript + Express 5
- Prisma 6 + PostgreSQL (opcional)
- Redis 5 (opcional)
- jose, pino/pino-http, zod
- Vitest + Supertest
- Docker Compose + GitHub Actions

## Arquitetura

- `src/domain`: entidades e value objects
- `src/application`: casos de uso e ports
- `src/infrastructure`: adaptadores (in-memory, Prisma, Redis, OAuth2, segurança)
- `src/main`: composição, rotas, middlewares e bootstrap

Referências:

- `docs/README.md`
- `docs/architecture.md`
- `docs/security.md`
- `docs/secrets-management.md`
- `docs/observability.md`
- `docs/slo-alerting.md`
- `docs/monitoring-provider-setup.md`
- `docs/api-versioning-deprecation-policy.md`
- `docs/scorecard.md`
- `docs/BACKLOG.md`
- `docs/runbooks/auth-incident-response.md`
- `docs/oauth2-extension.md`

## Pré-requisitos

- Node.js 20+
- npm
- Docker + Docker Compose
- make

## Setup Local

```bash
cp .env.example .env
make bootstrap
npm run dev
```

API local padrão: `http://localhost:3000`

Regras de hardening em `production`:

- boot falha se `JWT_SECRET` ou `ADMIN_SEED_PASSWORD` estiverem com valor default de desenvolvimento,
- quando `OAUTH2_ENABLED=true`, o serviço exige `OAUTH2_CALLBACK_BASE_URL` e ao menos um provider completo (`*_CLIENT_ID` + `*_CLIENT_SECRET`),
- use secret manager para todos os segredos de produção (ver `docs/secrets-management.md`).

## Scripts

| Script | Descrição |
|---|---|
| `npm run dev` | Servidor em watch |
| `npm run build` | Build TypeScript |
| `npm run start` | Executa build |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |
| `npm run test` | Testes unitários + integração (memory) |
| `npm run test:integration` | Testes de integração |
| `npm run test:contract` | Testes de contrato OpenAPI |
| `npm run test:cov` | Testes com cobertura |
| `npm run security:audit` | Audit completo de dependências |
| `npm run security:audit:ci` | Audit de produção (`--omit=dev`) |
| `npm run security:gate:ci` | Gate de segurança com exceções expiráveis |
| `npm run monitoring:validate` | Valida regras Prometheus e dashboards Grafana |
| `npm run monitoring:publish:grafana` | Publica dashboards no Grafana via API |
| `npm run monitoring:release` | Gera evidência versionada de monitoramento por ambiente |
| `npm run monitoring:deploy` | Executa validação + publicação + release |
| `npm run gameday:auth` | Gera template de relatório para game day de autenticação |
| `npm run drill:key-rotation` | Gera template de relatório para drill de rotação de chave |
| `npm run openapi:export` | Exporta spec OpenAPI estática |
| `npm run prisma:generate` | Gera client Prisma |
| `npm run prisma:migrate:dev` | Migração para desenvolvimento |
| `npm run prisma:migrate:deploy` | Aplica migrações |
| `npm run prisma:seed` | Seed admin |
| `npm run deps:up` | Sobe Postgres/Redis |
| `npm run deps:wait` | Aguarda dependências |
| `npm run deps:down` | Derruba dependências |
| `npm run deps:logs` | Logs de Postgres/Redis |
| `npm run db:setup` | Generate + migrate + seed |
| `npm run bootstrap:local` | Bootstrap local completo |

## Endpoints

Fonte de verdade: `openapi/openapi.json` e `GET /openapi.json`.

| Método | Rota | Auth | Descrição |
|---|---|---|---|
| GET | `/health` | não | Liveness |
| GET | `/ready` | não | Readiness (inclui dependências) |
| GET | `/metrics` | não | Métricas Prometheus |
| GET | `/.well-known/jwks.json` | não | Chaves públicas JWKS |
| GET | `/openapi.json` | não | OpenAPI JSON |
| GET | `/docs` | não | Swagger UI |
| POST | `/v1/auth/login` | não | Login e emissão de tokens |
| POST | `/v1/auth/refresh` | não | Rotação de refresh token |
| POST | `/v1/auth/revoke` | bearer | Revogação de refresh token |
| GET | `/v1/auth/validate` | bearer | Validação de token |
| GET | `/v1/auth/me` | bearer | Claims do usuário autenticado |
| GET | `/v1/auth/oauth2/{provider}` | não | Início do fluxo OAuth2 |
| GET | `/v1/auth/oauth2/{provider}/callback` | não | Callback OAuth2 |
| GET | `/v1/admin/ping` | bearer (admin) | Endpoint protegido admin |

## Testes

```bash
npm run test
npm run test:integration
npm run test:cov
```

## CI/CD

Workflow: `.github/workflows/ci.yml`

- `quality`: install, prisma generate, typecheck, lint, security gate, test, coverage, build
- `docker-build`: build da imagem Docker
- `integration-deps`: integração com Postgres + Redis reais

O gate de segurança usa exceções temporárias versionadas em `security-exceptions.json` e política em `docs/security-exception-policy.md`.

## Convenção de Commit

Conventional Commits.

Exemplos:

- `feat(auth): add oauth2 callback validation`
- `fix(ci): enforce security gate with expiring exceptions`
- `docs(readme): update operational setup and endpoints`
- `test(integration): validate correlation id propagation`
