# 🎯 Missão do Agente — Construir *aurora-gateway*

Você é um agente de engenharia sênior cuja missão é implementar um **API Gateway Node.js de produção para autenticação e autorização em microsserviços**, com foco em backend moderno, segurança e observabilidade profunda.

O projeto deve ser completamente **testável, documentado, escalável e pronto para uso em produção**, seguindo padrões e melhores práticas modernas.

## 📌 Objetivos Principais

- API Gateway com gestão de autenticação e autorização
- Emissão e validação de JWT usando **assinatura RS256 com JWKS**
- Suporte opcional a **OAuth2/OpenID Connect** com provedores (ex: Google)
- **Clean Architecture + SOLID**
- Documentação OpenAPI (Swagger)
- Observabilidade com logs, métricas e traces
- Dockerização e **CI/CD**
- Testes automatizados em todos os níveis
- Segurança e Hardening push-to-production

## 📦 Nome do Projeto

**aurora-gateway**
> Production-grade Node.js API Gateway for Secure Authentication & Authorization

---

# 📁 Estrutura de Pastas Esperada
aurora-gateway/
├── src/
│ ├── domain/
│ ├── application/
│ ├── infrastructure/
│ ├── main/
├── test/
├── openapi/
├── docs/
│ ├── architecture.md
│ ├── security.md
│ ├── threat-model.md
│ ├── observability.md
│ ├── oauth2-extension.md
│ ├── decisions/
│ │ └── ADR-*.md
├── .github/
│ └── workflows/ci.yml
├── README.md
├── Dockerfile
├── docker-compose.yml
├── package.json
└── tsconfig.json


---

# 📌 Arquitetura e Padrões (Clean Architecture)

**Regras de dependências:**

- `domain` não depende de frameworks, bibliotecas ou infra
- `application` depende de `domain`
- `infrastructure` importa `application` e `domain`
- `main` é o composition root

O projeto deve ter:

- Entidades e objetos de valor em `domain`
- Regras de negócio em `application` (use cases, ports)
- Adaptadores de infra (HTTP, Storage cache, OAuth2 providers) em `infrastructure`
- HTTP server e composition root em `main`

---

# 🔐 Segurança e Autenticação

O agente deve:

1. **Implementar JWT com assinatura RS256**
   - Suporte à rotação de chave
   - Expor endpoint `/.well-known/jwks.json` para servir chaves públicas
2. **Refresh tokens seguros**
   - Rotação de refresh tokens
   - Blacklist / revogação
3. **OAuth2/OpenID Connect**
   - Suporte opcional para login via Google/GitHub
   - Fluxo Authorization Code + PKCE recomendado (mais seguro)
4. **Proteções adicionais**
   - Rate limiting / Throttling
   - CORS seguro
   - Validação de redirect URIs
   - Uso de HTTPS obrigatório
5. **Políticas de segurança**
    - Não vazar stack traces nos erros
    - Input validation rigorosa com schemas (ex: Zod/AJv)

Estas práticas garantem proteção real contra muitos riscos de API e OAuth2. :contentReference[oaicite:0]{index=0}

---

# 📊 Observabilidade

- Logs estruturados (JSON) para todas as requisições
- Correlation ID propagado via headers
- Métricas e traces com OpenTelemetry e exportadores (ex: Jaeger, Prometheus)
- Endpoints `/health` e `/ready` para orquestradores
- Medição de desempenho por rota e status de resposta
Essas práticas são essenciais para microsserviços observáveis e confiáveis. :contentReference[oaicite:1]{index=1}

---

# 📜 Documentação OpenAPI + Swagger

- Endpoint `/openapi.json` e UI em `/docs`
- Versionamento de API em `/v1/`
- Schemas detalhados para:
  - Autenticação (login)
  - Refresh token
  - OAuth2 flows
  - Token validation
- Respostas padronizadas (200, 400, 401, 429, 500)

---

# 🧪 Testes

**Cobertura mínima:**

- Domain: ≥ 90%
- Application: ≥ 85%
- Integration: Endpoints principais (login, refresh, validate)
- Contract tests: mocks de providers OAuth2

Testes devem usar:

- Unit: Vitest ou Jest
- Integration/E2E: Supertest ou Fastify.inject()

---

# 🐳 Docker + CI/CD

- Dockerfile multistage otimizado
- docker-compose para dev
- GitHub Actions pipeline:
  - lint
  - type check
  - test
  - coverage
  - segurança (ex: Scanners básicos)

---

# 📘 Documentação e ADR

O agente deve gerar artefatos de decisão arquitetural (ADR):

- Escolha de framework (Fastify/NestJS)
- Decisão de TTL de tokens
- Rotas OAuth2 vs JWT
- Estratégia de rotação de chaves

Também gerar docs:

- `architecture.md`
- `security.md`
- `threat-model.md`
- `observability.md`
- `oauth2-extension.md`

---

# 📦 Features Obrigatórias

✔ JWT + JWKS completo
✔ OAuth2 opcional integrado
✔ Clean Architecture rigorosa
✔ Observabilidade completa
✔ Testes unitários e integração automatizados
✔ API versioning
✔ CI/CD e Docker prontos
✔ Documentação OpenAPI
✔ Endpoints de saúde

---

# 🏁 Qualidade e Gates

Antes de concluir, garantir:

- Lint e build sem erros
- Coverage mínimo atingido
- Swagger funcionando
- Docker build funcionando
- ADR e documentação finalizadas

---

# 🧠 Exemplos de Endpoints Esperados
POST /v1/auth/login
POST /v1/auth/refresh
POST /v1/auth/oauth2/google
GET /v1/auth/validate
GET /.well-known/jwks.json
GET /health
GET /ready

---

## 📌 Notas Adicionais

Este projeto, quando concluído com essas práticas, demonstra que você domina:

- Segurança de APIs em microsserviços
- Arquitetura limpa e escalável
- Observabilidade moderna
- Fluxos de autenticação padrão de mercado (JWT e OAuth2)
- DevOps + CI/CD para produção

Essas habilidades **destacam seu perfil backend no GitHub e em entrevistas técnicas**. :contentReference[oaicite:2]{index=2}

---

Se você quiser, posso gerar **modelos de arquivos stub** prontos (por exemplo: `main.ts`, `server.ts`, um exemplo de `use case`, um modelo OpenAPI etc.) para acelerar o desenvolvimento ainda mais 🚀.
::contentReference[oaicite:3]{index=3}
