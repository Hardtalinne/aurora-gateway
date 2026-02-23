#!/usr/bin/env node

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const grafanaUrl = process.env.GRAFANA_URL;
const grafanaToken = process.env.GRAFANA_TOKEN;
const folderUid = process.env.GRAFANA_FOLDER_UID;
const strictMode = process.env.MONITORING_STRICT === 'true';
const grafanaDir = join(process.cwd(), 'observability', 'grafana');

function listDashboards() {
  return readdirSync(grafanaDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => join(grafanaDir, entry.name));
}

async function publishDashboard(filePath) {
  const dashboard = JSON.parse(readFileSync(filePath, 'utf8'));

  const payload = {
    dashboard,
    overwrite: true,
    message: `aurora-gateway monitoring deploy ${new Date().toISOString()}`
  };

  if (folderUid) {
    payload.folderUid = folderUid;
  }

  const response = await fetch(`${grafanaUrl}/api/dashboards/db`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${grafanaToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Falha ao publicar dashboard ${filePath}: ${response.status} ${body}`);
  }

  process.stdout.write(`✔ Dashboard publicado: ${filePath}\n`);
}

async function main() {
  if (!grafanaUrl || !grafanaToken) {
    const message = 'GRAFANA_URL e GRAFANA_TOKEN não configurados. Publicação Grafana foi ignorada.';

    if (strictMode) {
      throw new Error(message);
    }

    process.stdout.write(`⚠ ${message}\n`);
    return;
  }

  const files = listDashboards();

  if (files.length === 0) {
    throw new Error('Nenhum dashboard Grafana para publicar em observability/grafana');
  }

  for (const filePath of files) {
    await publishDashboard(filePath);
  }

  process.stdout.write('✅ Publicação de dashboards concluída.\n');
}

main();
