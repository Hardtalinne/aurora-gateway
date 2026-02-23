#!/usr/bin/env node

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const drillDate = process.env.KEY_DRILL_DATE ?? new Date().toISOString().slice(0, 10);
const environment = process.env.KEY_DRILL_ENV ?? 'staging';
const reportsDir = join(process.cwd(), 'docs', 'runbooks', 'reports');
const reportPath = join(reportsDir, `${drillDate}-key-rotation-drill.md`);

function main() {
  mkdirSync(reportsDir, { recursive: true });

  if (existsSync(reportPath)) {
    process.stdout.write(`⚠ Relatório já existe: ${reportPath}\n`);
    return;
  }

  const content = `# Relatório de Drill — Emergency Key Rotation\n\n- **Data:** ${drillDate}\n- **Ambiente:** ${environment}\n- **IC:** <preencher>\n- **On-call:** <preencher>\n- **Scribe:** <preencher>\n- **Runbook executado:** \`docs/key-rotation-runbook.md\`\n\n## Escopo do Drill\n\n- [ ] simulação de emergência de rotação de chave\n- [ ] validação de sobreposição de \`kid\` no JWKS\n- [ ] validação de compatibilidade token antigo/novo\n\n## Linha do Tempo\n\n1. <preencher>\n\n## Evidências\n\n- **kid anterior:** <preencher>\n- **kid nova ativa:** <preencher>\n- **kids retidas durante janela:** <preencher>\n- **erro 401 por assinatura:** <preencher>\n\n## Resultado\n\n- [ ] sucesso sem impacto\n- [ ] rollback necessário\n\n## Ações Corretivas\n\n1. <preencher>\n`;

  writeFileSync(reportPath, content);
  process.stdout.write(`✅ Relatório de drill criado: ${reportPath}\n`);
}

main();
