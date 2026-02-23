# Auth Game Day — Execução Operacional

Este documento define a execução prática do game day de autenticação, cobrindo os cenários mandatórios do backlog P0:

1. aumento de erros `5xx`;
2. degradação do fluxo de `refresh`.

## Objetivo

Validar o runbook `docs/runbooks/auth-incident-response.md` com papéis reais (IC e on-call), medir tempo de resposta e registrar ações corretivas.

## Pré-requisitos

- ambiente alvo definido (`staging` recomendado),
- dashboards e regras aplicados via automação de monitoramento,
- canal de incidente preparado,
- papéis atribuídos: IC, on-call, auth owner e scribe.

## Checklist de Preparação (T-1 dia)

- confirmar acesso a logs, métricas e traces,
- validar alertas ativos (`AL-001` a `AL-005`),
- confirmar versão de monitoramento aplicada no ambiente,
- preparar janela de execução (60–90 min),
- alinhar regras de rollback e critérios de interrupção.

## Cenário A — Aumento de 5xx

### Injeção controlada

- aplicar falha controlada em rota de autenticação em ambiente de teste,
- objetivo: disparar comportamento equivalente ao `AL-001`.

### Validação esperada

- alerta detectado,
- IC aberto em até 5 minutos,
- diagnóstico inicial com `x-correlation-id`,
- mitigação aplicada conforme runbook,
- comunicação em cadência de até 15 minutos.

## Cenário B — Degradação de refresh

### Injeção controlada

- degradar dependência associada ao fluxo de `refresh` (latência/timeouts),
- objetivo: elevar `401` e/ou latência e validar investigação do ciclo de token.

### Validação esperada

- detecção por métrica e dashboard,
- triagem do bloco “Token Lifecycle” do runbook,
- validação de impacto para usuário,
- decisão de mitigação e recuperação do serviço.

## Encerramento

Ao final, preencher relatório em `docs/runbooks/reports/<data>-auth-game-day.md` com:

- linha do tempo,
- métricas de resposta,
- achados,
- ações corretivas com owner e prazo.

## Critérios de Sucesso

- ambos cenários executados,
- fluxo do runbook exercitado ponta a ponta,
- relatório publicado com ações corretivas aplicadas ou planejadas.
