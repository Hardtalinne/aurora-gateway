#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const reportDate = process.env.GAMEDAY_DATE ?? new Date().toISOString().slice(0, 10);
const environment = process.env.GAMEDAY_ENV ?? 'staging';
const reportsDir = join(process.cwd(), 'docs', 'runbooks', 'reports');
const reportPath = join(reportsDir, `${reportDate}-auth-game-day.md`);

function main() {
  mkdirSync(reportsDir, { recursive: true });

  if (existsSync(reportPath)) {
    process.stdout.write(`⚠ Relatório já existe: ${reportPath}\n`);
    return;
  }

  const content = `# Relatório de Game Day — Auth Incident Response\n\n- **Data:** ${reportDate}\n- **Ambiente:** ${environment}\n- **IC:** <preencher>\n- **On-call:** <preencher>\n- **Scribe:** <preencher>\n- **Runbook executado:** \`docs/runbooks/auth-incident-response.md\`\n\n## Cenários Executados\n\n### 1) Aumento de 5xx (AL-001)\n\n- [ ] cenário executado\n- [ ] detecção confirmada\n- [ ] mitigação aplicada\n\n### 2) Degradação de refresh\n\n- [ ] cenário executado\n- [ ] investigação do ciclo de token concluída\n- [ ] recuperação confirmada\n\n## Indicadores de Resposta\n\n- **TTD (tempo para detectar):** <preencher>\n- **TTM (tempo para mitigar):** <preencher>\n- **Cadência de comunicação:** <preencher>\n\n## Achados\n\n1. <preencher>\n\n## Ações Corretivas Aplicadas\n\n1. <preencher>\n`;

  writeFileSync(reportPath, content);

  const runbookPath = join(process.cwd(), 'docs', 'runbooks', 'auth-game-day.md');
  const runbookSummary = readFileSync(runbookPath, 'utf8').split('\n').slice(0, 8).join('\n');

  process.stdout.write(`✅ Relatório criado: ${reportPath}\n`);
  process.stdout.write(`ℹ Consulte o roteiro: ${runbookPath}\n`);
  process.stdout.write(`ℹ Resumo:\n${runbookSummary}\n`);
}

main();
