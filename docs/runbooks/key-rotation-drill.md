# Runbook: Emergency Key Rotation Drill

Este runbook operacionaliza drills periódicos de rotação emergencial de chave RS256.

## Frequência

- recomendada: mensal em `staging` e trimestral em `production`.
- toda execução deve gerar evidência em `docs/runbooks/reports/<data>-key-rotation-drill.md`.

## Pré-check

- confirmar baseline de alertas auth (`AL-001` a `AL-007`),
- capturar `kid` ativa no início (`GET /.well-known/jwks.json`),
- validar emissão e validação de token antes da simulação.

## Execução do Drill

1. simular acionamento de emergência (mudança controlada com nova chave ativa);
2. validar JWKS com sobreposição (`kid` antiga + nova);
3. emitir token novo e validar token emitido antes da rotação;
4. monitorar erro de assinatura e variações anômalas de 401 por 30 minutos;
5. registrar timeline, decisão e evidências.

## Critérios de Aprovação

- nova `kid` ativa publicada,
- token legado continua validando durante janela de sobreposição,
- ausência de regressão relevante de autenticação,
- relatório publicado com ação corretiva quando aplicável.

## Automação

- gerar template do relatório:
  - `npm run drill:key-rotation`
