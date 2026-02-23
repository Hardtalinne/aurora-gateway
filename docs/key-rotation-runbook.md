# Key Rotation Runbook (RS256)

## Objetivo

Padronizar a rotação de chaves JWT (`RS256`) sem invalidar tokens válidos em trânsito.

## Pré-requisitos

- ADR de estratégia: `docs/decisions/ADR-004-key-rotation-strategy.md`
- Deploy com `JWT_KEY_ROTATION_INTERVAL_SECONDS` configurado
- Monitoramento ativo de `/health`, `/ready` e métricas de erro 401/5xx

## Estratégia Implementada

- Chave ativa usada para assinatura de novos tokens.
- Chaves anteriores ficam disponíveis em JWKS durante janela de retenção.
- Rotação automática ocorre ao emitir tokens quando o intervalo configurado expira.
- Retenção de chaves antigas considera a maior janela de TTL de tokens.

## Configuração

Variável principal:

- `JWT_KEY_ROTATION_INTERVAL_SECONDS` (default: `86400`)

Segurança operacional complementar:

- Segredos de assinatura devem ser geridos por secret manager em produção.
- Alterações de chave devem possuir ticket de mudança e aprovador.

## Procedimento Operacional

1. Validar baseline antes da mudança:
   - `npm run test:cov`
   - `npm run build`
2. Ajustar `JWT_KEY_ROTATION_INTERVAL_SECONDS` por ambiente.
3. Aplicar deploy gradual.
4. Verificar no pós-deploy:
   - `GET /.well-known/jwks.json` contendo chave ativa e, durante transição, chave anterior.
   - `GET /v1/auth/validate` aceitando tokens emitidos antes e depois da rotação.
5. Monitorar por 1 janela de TTL máximo:
   - aumento de 401 inválido por assinatura,
   - erros de validação em consumidores downstream.

6. Registrar auditoria de rotação (`kid`):
   - `kid` ativa antes da mudança,
   - `kid` ativa após a mudança,
   - lista de `kid` retidas em JWKS durante sobreposição,
   - horário de ativação e previsão de desativação da chave anterior.

## Procedimento de Incidente (Emergency Rollover)

1. Acionar rotação imediata via redeploy (nova chave ativa).
2. Manter chave anterior em JWKS até expiração dos tokens emitidos.
3. Se houver comprometimento de chave privada:
   - reduzir TTL temporariamente,
   - revogar sessões críticas,
   - coordenar invalidação com consumidores.
4. Normalizar intervalo de rotação após estabilização.

## Drill Periódico

- executar drill operacional recorrente conforme `docs/runbooks/key-rotation-drill.md`;
- frequência recomendada: mensal em `staging` e trimestral em `production`;
- gerar template de evidência com `npm run drill:key-rotation`.

## Evidências e Auditoria

Registrar por mudança:

- timestamp de deploy,
- `kid` ativa antes/depois,
- configuração usada (`JWT_KEY_ROTATION_INTERVAL_SECONDS`),
- métricas de erro durante janela de observação.

Template mínimo de registro:

| Campo | Exemplo |
|---|---|
| Change ID | `CHG-2026-0211` |
| Ambiente | `production` |
| `kid` anterior | `f7d4...` |
| `kid` nova ativa | `a12b...` |
| `kid` desativada em | `2026-02-24T03:00:00Z` |
| Evidência de validação | links para dashboards/logs/testes |
