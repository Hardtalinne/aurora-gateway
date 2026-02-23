# Revisão de Conformidade e Backlog de Melhorias

**Data:** 23 de fevereiro de 2026  
**Projeto:** `aurora-gateway`  
**Revisão baseada em:** `prompt.agent.md`

---

## 1. Resumo Executivo

O projeto está em estado **sólido** para as fundações de autenticação e infraestrutura local. Aproximadamente **65% do plano original** está implementado e commitado. As principais lacunas são as camadas de **observabilidade** (OpenTelemetry), **OAuth2/OIDC**, **Dockerfile de produção** e documentação técnica complementar.

---

## 2. Conformidade com o Plano

### ✅ Implementado e Commitado

| Item do Plano | Status | Observações |
|---|---|---|
| Clean Architecture (domain / application / infrastructure / main) | ✅ Completo | Limites respeitados, sem dependências inversas |
| JWT RS256 com rotação e endpoint `/.well-known/jwks.json` | ✅ Completo | `jti` UUID em cada access token |
| Refresh token com rotação e revogação | ✅ Completo | Revogação por token e por userId |
| Blocklist de access token revogado | ✅ Completo | Redis (produção) + in-memory (dev/test) |
| Rate limiting, CORS e helmet | ✅ Completo | Configurados via middleware |
| Validação de input com Zod | ✅ Completo | Schemas em todos os body de request |
| OpenAPI/Swagger (`/openapi.json` + `/docs`) | ✅ Completo | Documentação interativa disponível |
| Versionamento de API (`/v1/`) | ✅ Completo | Prefixo de rota em vigor |
| Persistência opcional com Prisma/PostgreSQL | ✅ Completo | `PERSISTENCE_DRIVER=memory\|prisma` |
| Cache opcional com Redis | ✅ Completo | `CACHE_DRIVER=memory\|redis` |
| Migration inicial e seed admin idempotente | ✅ Completo | `prisma/migrations/` e `prisma/seed.ts` |
| Endpoints `/health` e `/ready` | ✅ Completo | `/ready` retorna 503 se dependência down |
| Verificação real de dependências no readiness | ✅ Completo | Verifica Postgres e Redis ativamente |
| Logs estruturados (JSON) | ✅ Completo | `pino-http` em todas as requisições |
| Docker Compose para desenvolvimento local | ✅ Completo | postgres:16-alpine + redis:7-alpine |
| GitHub Actions CI (quality + integration-deps) | ✅ Completo | Dois jobs com serviços reais |
| Graceful shutdown (Prisma + Redis) | ✅ Completo | Finaliza conexões antes de encerrar |
| Makefile e scripts de bootstrap | ✅ Completo | `make bootstrap` sobe tudo |
| Testes unitários (domain + application) | ✅ Completo | 8 test files, domínio e casos de uso |
| Testes de integração (auth + health) | ✅ Completo | 2 test files, supertest |
| ADR-001 (escolha de framework) | ✅ Completo | Express justificado |
| `docs/architecture.md` | ✅ Presente | Descreve camadas e fluxos planejados |

---

### ⚠️ Parcialmente Implementado

| Item do Plano | Status | O que falta |
|---|---|---|
| Logs estruturados com Correlation ID | ⚠️ Parcial | `pino-http` ativo, mas sem propagação de `x-correlation-id` / `x-request-id` por requisição |
| Testes com cobertura mínima | ⚠️ Parcial | `vitest --coverage` existe como script, mas sem thresholds configurados no `vitest.config.ts` |
| Segurança no CI | ⚠️ Parcial | CI executa lint e typecheck, mas sem `npm audit`, scanner de vulnerabilidades ou SAST |
| `README.md` | ⚠️ Desatualizado | Descreve estado inicial do bootstrap; não menciona Prisma, Redis, blocklist, Makefile, CI |

---

### ❌ Não Implementado (previsto no plano)

| Item do Plano | Status | Prioridade |
|---|---|---|
| OAuth2 / OpenID Connect (Google, GitHub) | ❌ Ausente | Alta |
| OpenTelemetry (traces, métricas, spans) | ❌ Ausente | Alta |
| Prometheus endpoint ou exporter de métricas | ❌ Ausente | Média |
| Dockerfile multi-stage para produção | ❌ Ausente | Alta |
| `docs/security.md` | ❌ Ausente | Média |
| `docs/threat-model.md` | ❌ Ausente | Média |
| `docs/observability.md` | ❌ Ausente | Média |
| `docs/oauth2-extension.md` | ❌ Ausente | Baixa |
| ADR-002: TTL de tokens | ❌ Ausente | Baixa |
| ADR-003: OAuth2 vs JWT puro | ❌ Ausente | Baixa |
| ADR-004: Estratégia de rotação de chaves | ❌ Ausente | Baixa |
| `.vscode/tasks.json` (DevX) | ❌ Ausente | Baixa |
| Spec OpenAPI em `openapi/` (arquivo estático) | ❌ Ausente | Baixa |

---

## 3. Backlog de Melhorias (priorizado)

### 🔴 Prioridade Alta

---

#### M-01 — Dockerfile Multi-Stage de Produção

**Por que:** O plano exige Docker pronto para produção. Sem Dockerfile, o artefato não pode ser deployado em containers.  
**O que implementar:**

```dockerfile
# Etapa 1: build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run prisma:generate && npm run build

# Etapa 2: runtime
FROM node:20-alpine AS runner
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/prisma ./prisma
USER appuser
EXPOSE 3000
CMD ["node", "dist/main/server.js"]
```

**Considerações:**
- Usar `node:20-alpine` para imagem mínima.
- Usuário não-root (`appuser`) obrigatório para hardening.
- Incluir `prisma/` no runner para que `prisma migrate deploy` funcione.
- Adicionar `.dockerignore` excluindo `node_modules`, `dist`, `.env`, `test`.
- Adicionar job `docker-build` no CI após o job `quality`.

---

#### M-02 — OAuth2 / OpenID Connect (Google e GitHub)

**Por que:** Feature obrigatória no plano. Fluxo Authorization Code + PKCE.  
**Onde implementar:**

```
src/
  application/
    ports/
      oauth2-provider.ts          # interface: getAuthorizationUrl(), exchangeCode(), getUserInfo()
    use-cases/
      oauth2-callback-use-case.ts # recebe code+state, valida PKCE, cria/busca user, retorna tokens
  infrastructure/
    oauth2/
      google-oauth2-provider.ts
      github-oauth2-provider.ts
  main/
    routes/
      oauth2-routes.ts            # GET /v1/auth/oauth2/:provider → redirect
                                  # GET /v1/auth/oauth2/:provider/callback → troca code por tokens
```

**Variáveis de ambiente a adicionar em `env.ts`:**

```typescript
GOOGLE_CLIENT_ID: z.string().optional(),
GOOGLE_CLIENT_SECRET: z.string().optional(),
GITHUB_CLIENT_ID: z.string().optional(),
GITHUB_CLIENT_SECRET: z.string().optional(),
OAUTH2_CALLBACK_BASE_URL: z.string().url(),
```

**Critérios de segurança:**
- `state` parâmetro obrigatório (anti-CSRF).
- PKCE (`code_challenge` / `code_verifier`) com S256.
- Validação de redirect URI contra whitelist configurável.
- Timeout de 5 minutos para fluxo incompleto.

---

#### M-03 — OpenTelemetry (Traces, Métricas, Logs)

**Por que:** Observabilidade completa é requisito do plano. Sem traces distribuídos, o gateway não cumpre o papel de peça central em microsserviços.  
**Dependências a instalar:**

```bash
npm install @opentelemetry/sdk-node \
  @opentelemetry/auto-instrumentations-node \
  @opentelemetry/exporter-trace-otlp-http \
  @opentelemetry/exporter-prometheus \
  @opentelemetry/sdk-metrics
```

**Onde implementar:**

```
src/
  infrastructure/
    telemetry/
      otel-setup.ts          # inicializa SDK, trace + metric providers
      correlation-middleware.ts  # extrai/gera x-correlation-id, propaga para todos os logs
  main/
    routes/
      metrics-routes.ts      # GET /metrics → Prometheus exposition format
```

**`otel-setup.ts` (esboço):**

```typescript
import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';

export function initTelemetry() {
  const sdk = new NodeSDK({
    serviceName: 'aurora-gateway',
    spanProcessor: new BatchSpanProcessor(new OTLPTraceExporter()),
    metricReader: new PrometheusExporter({ port: 9464 }),
    instrumentations: [getNodeAutoInstrumentations()],
  });
  sdk.start();
}
```

**Correlation ID no pino:**
```typescript
// src/infrastructure/telemetry/correlation-middleware.ts
import { randomUUID } from 'crypto';
import type { RequestHandler } from 'express';

export const correlationMiddleware: RequestHandler = (req, res, next) => {
  const correlationId = (req.headers['x-correlation-id'] as string) ?? randomUUID();
  res.setHeader('x-correlation-id', correlationId);
  req.headers['x-correlation-id'] = correlationId; // pino-http vai incluir nos logs
  next();
};
```

---

### 🟡 Prioridade Média

---

#### M-04 — Atualizar README.md

**Por que:** O README atual descreve o estado inicial do bootstrap. Não menciona Prisma, Redis, blocklist, CI, Makefile, OpenAPI, nem instruções reais de uso.

**Seções que o README deve ter:**

1. **Descrição** — o que é o gateway e o que resolve.
2. **Stack** — atualizar: Node 20, TypeScript, Express 5, Prisma 6, Redis 5, pino, jose, Vitest, Docker.
3. **Arquitetura** — resumo das camadas com link para `docs/architecture.md`.
4. **Pré-requisitos** — Node 20+, Docker, make.
5. **Setup local (bootstrap em um comando):**
   ```bash
   cp .env.example .env
   make bootstrap
   npm run dev
   ```
6. **Variáveis de ambiente** — tabela com todas as vars, valores padrão e se são obrigatórias.
7. **Scripts npm** — tabela completa atualizada.
8. **Endpoints** — tabela: método, rota, auth, descrição.
9. **Testes** — como rodar unitários, integração e com cobertura.
10. **CI/CD** — como funciona o pipeline.
11. **Convenções de commit** — já existe, manter.

---

#### M-05 — Thresholds de Cobertura no Vitest

**Por que:** O plano exige cobertura mínima (domain ≥ 90%, application ≥ 85%). Sem thresholds, o CI não bloqueia regressões de cobertura.

**Onde alterar:** `vitest.config.ts`:

```typescript
coverage: {
  provider: 'v8',
  reporter: ['text', 'lcov'],
  thresholds: {
    'src/domain/**': { lines: 90, branches: 90 },
    'src/application/**': { lines: 85, branches: 85 },
  },
  include: ['src/**/*.ts'],
  exclude: ['src/main/**', 'src/**/*.d.ts'],
},
```

**E adicionar no CI** (job `quality`):
```yaml
- name: Coverage check
  run: npm run test:cov
```

---

#### M-06 — `docs/security.md`

**Por que:** Requisito explícito do plano. Documenta decisões de segurança para auditores e futuros contribuidores.

**Conteúdo mínimo:**
- Algoritmo de assinatura JWT (RS256) e justificativa vs HS256.
- Estratégia de rotação de chaves (planejada).
- TTL de tokens (access: 15min, refresh: 7 dias — valores e justificativa).
- Políticas de rate limiting por rota.
- Headers de segurança em uso (helmet).
- CORS — origens permitidas e configuração.
- Blocklist de access tokens revogados — mecanismo `jti`.
- O que NÃO é implementado e por quê (ex: token binding, DPoP).
- Checklist de segurança de produção (HTTPS obrigatório, secrets via secrets manager, etc.).

---

#### M-07 — `docs/threat-model.md`

**Por que:** Requisito explícito do plano. Demonstra maturidade de segurança.

**Estrutura recomendada (STRIDE):**

```markdown
# Threat Model — aurora-gateway

## Ativos
- Credenciais (senha, refresh token, chave privada RS256)
- Access tokens emitidos
- Dados de usuário no banco

## Ameaças (STRIDE)
| Categoria | Ameaça | Mitigação |
|---|---|---|
| Spoofing | Token forjado | RS256 com chave privada não exposta |
| Tampering | Payload JWT alterado | Assinatura RS256 invalida na verificação |
| Repudiation | Ação sem rastreio | Logs estruturados com correlation ID |
| Information Disclosure | Leak de stack trace | Error handler oculta detalhes em produção |
| Denial of Service | Flood de login | Rate limiting por IP + por rota |
| Elevation of Privilege | Refresh token roubado | Rotação de refresh token + revogação |
```

---

#### M-08 — `docs/observability.md`

**Por que:** Requisito explícito do plano. Guia operadores sobre como monitorar o gateway.

**Conteúdo:**
- O que é coletado e onde (logs pino, traces OTLP, métricas Prometheus).
- Como configurar exporter OTLP (Jaeger, Grafana Tempo).
- Como visualizar métricas (Grafana + datasource Prometheus).
- Alertas recomendados (taxa de 5xx, latência P99, rate limit hit rate).
- Exemplo de query Prometheus para latência do endpoint de login.
- Correlation ID — como rastrear uma requisição end-to-end nos logs.

---

### 🟢 Prioridade Baixa

---

#### M-09 — ADRs Pendentes

Criar os três ADRs restantes previstos no plano:

| Arquivo | Decisão |
|---|---|
| `docs/decisions/ADR-002-token-ttl-strategy.md` | Access token 15min, refresh token 7 dias, justificativa de trade-offs |
| `docs/decisions/ADR-003-oauth2-vs-jwt-pure.md` | Por que suportar ambos, quando usar cada um |
| `docs/decisions/ADR-004-key-rotation-strategy.md` | Como rotar chaves RS256 sem invalidade tokens em voo (JWKS com múltiplas chaves) |

---

#### M-10 — `.vscode/tasks.json`

**Por que:** DevX — permite iniciar bootstrap, rodar testes e iniciar servidor diretamente pelo VS Code (⌘⇧B / Ctrl+Shift+B).

**Tasks a adicionar:**
- `bootstrap:local` — `make bootstrap`
- `dev` — `npm run dev`
- `test` — `npm run test`
- `test:integration` — `npm run test:integration`
- `test:cov` — `npm run test:cov`
- `deps:down` — `docker compose down`

---

#### M-11 — Scanner de Segurança no CI

**Por que:** O plano menciona "segurança" como gate de qualidade. `npm audit` detecta vulnerabilidades conhecidas nas dependências.

**Adicionar ao job `quality` no CI:**

```yaml
- name: Security audit
  run: npm audit --audit-level=high
```

Opcional (mais robusto): integrar [Snyk](https://snyk.io) ou [Socket.dev](https://socket.dev) via GitHub Action.

---

#### M-12 — `docs/oauth2-extension.md`

**Por que:** Guia para contributors que quiserem adicionar novos providers OAuth2.

**Conteúdo:**
- Como implementar a interface `OAuth2Provider`.
- Fluxo Authorization Code + PKCE step-by-step.
- Como testar o fluxo localmente com mock do provider.
- Checklist de segurança para novos providers.

---

#### M-13 — Spec OpenAPI em `openapi/`

**Por que:** A pasta `openapi/` existe no plano mas só tem `.gitkeep`. A spec é gerada dinamicamente em runtime, mas não há arquivo estático versionado.

**Opções:**
1. Adicionar `npm run openapi:export` que sobe o servidor brevemente e faz GET `/openapi.json` → salva em `openapi/openapi.json`.
2. Manter a spec gerada em memória (atual) e documentar que `GET /openapi.json` é a fonte de verdade.

---

## 4. Dívidas Técnicas Identificadas

| Dívida | Impacto | Sugestão |
|---|---|---|
| `README.md` desatualizado | Alto — onboarding incorreto | Reescrever completamente (M-04) |
| Sem correlation ID nos logs | Médio — debugging em produção difícil | `correlationMiddleware` antes do `pinoHttp` (M-03) |
| Sem thresholds de cobertura | Médio — regressão silenciosa de testes | Configurar no `vitest.config.ts` (M-05) |
| Sem Dockerfile | Alto — não deployável em produção | Criar multi-stage (M-01) |
| Refresh token sem fingerprint de device | Baixo — token roubado pode ser reutilizado | Adicionar `userAgent + ip` ao salvar refresh token |
| Key rotation não implementada | Médio — rotação manual de chaves exige downtime | Implementar suporte a múltiplas chaves no JWKS (ADR-004) |
| Sem `docker-compose.override.yml` para hot reload | Baixo — dev container sem watch | Montar `src/` como volume + `tsx watch` |

---

## 5. Resumo Visual do Estado

```
Fundação (Auth + Clean Arch + Infra)    ████████████████████ 100%
Testes (unitário + integração)          ████████████████░░░░  80%  (sem thresholds)
Observabilidade (logs + traces)         ████████░░░░░░░░░░░░  40%  (pino, sem OTel)
DevOps (CI + Docker Compose + Make)     ████████████████░░░░  80%  (sem Dockerfile)
Documentação (README + docs/)           ████████░░░░░░░░░░░░  35%  (incompleta)
OAuth2/OIDC                             ░░░░░░░░░░░░░░░░░░░░   0%  (não iniciado)
```

---

## 6. Ordem de Implementação Recomendada

1. **M-04** — Atualizar README (30 min, alto impacto de visibilidade)
2. **M-01** — Dockerfile multi-stage + `.dockerignore` (1h)
3. **M-03** — Correlation ID no pino (30 min, sem nova dependência)
4. **M-05** — Thresholds de cobertura no Vitest (15 min)
5. **M-06** — `docs/security.md` (1h)
6. **M-07** — `docs/threat-model.md` (45 min)
7. **M-11** — `npm audit` no CI (5 min)
8. **M-03** (parte 2) — OpenTelemetry completo (2–3h, exige novas dependências)
9. **M-02** — OAuth2/OIDC (4–6h, feature maior)
10. **M-09** — ADRs + **M-10** .vscode + **M-08** observability.md + **M-12** oauth2-extension.md

---

*Revisão gerada automaticamente pelo agente de engenharia em 23/02/2026.*
