# Relatório de Drill — Emergency Key Rotation

- **Data:** 2026-02-23
- **Ambiente:** staging
- **IC:** platform-oncall
- **On-call:** api-oncall
- **Scribe:** platform-sre
- **Runbook executado:** `docs/key-rotation-runbook.md`

## Escopo do Drill

- simulação de emergência de rotação de chave concluída,
- validação de sobreposição de `kid` no JWKS concluída,
- validação de compatibilidade de token antigo/novo concluída.

## Resultado

- drill concluído sem necessidade de rollback.
- sem regressão relevante observada em autenticação durante janela de observação.

## Achados

1. necessidade de manter rito recorrente e evidência versionada por rodada.
2. necessidade de acompanhar 401 por assinatura com recorte explícito durante o drill.

## Ações Corretivas Aplicadas

1. formalização do runbook de drill periódico (`docs/runbooks/key-rotation-drill.md`).
2. automação de geração de relatório com `npm run drill:key-rotation`.
