#!/usr/bin/env node

import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = process.cwd();
const prometheusDir = join(rootDir, 'observability', 'prometheus');
const grafanaDir = join(rootDir, 'observability', 'grafana');

function listFiles(dirPath, extensions) {
  return readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => extensions.some((ext) => name.endsWith(ext)))
    .map((name) => join(dirPath, name));
}

function runCommand(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDir,
    encoding: 'utf8',
    stdio: 'pipe'
  });

  return {
    ok: result.status === 0,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? ''
  };
}

function hasCommand(command) {
  const result = runCommand('bash', ['-lc', `command -v ${command}`]);
  return result.ok;
}

function validatePrometheusRules(files) {
  const hasPromtool = hasCommand('promtool');
  const hasDocker = hasCommand('docker');

  if (!hasPromtool && !hasDocker) {
    throw new Error('Nenhum validador disponível para regras Prometheus. Instale promtool ou Docker.');
  }

  for (const filePath of files) {
    let result;

    if (hasPromtool) {
      result = runCommand('promtool', ['check', 'rules', filePath]);
    } else {
      result = runCommand('docker', [
        'run',
        '--rm',
        '--entrypoint',
        'promtool',
        '-v',
        `${rootDir}:/workspace`,
        '-w',
        '/workspace',
        'prom/prometheus:v2.55.1',
        'check',
        'rules',
        filePath.replace(`${rootDir}/`, '')
      ]);
    }

    if (!result.ok) {
      const output = [result.stdout, result.stderr].filter(Boolean).join('\n');
      throw new Error(`Falha ao validar regra Prometheus ${filePath}\n${output}`);
    }

    process.stdout.write(`✔ Prometheus válido: ${filePath}\n`);
  }
}

function validateGrafanaDashboards(files) {
  for (const filePath of files) {
    const result = runCommand('node', ['-e', `
      const fs = require('node:fs');
      const path = ${JSON.stringify(filePath)};
      const dashboard = JSON.parse(fs.readFileSync(path, 'utf8'));
      if (!dashboard.title || typeof dashboard.title !== 'string') {
        throw new Error('Dashboard sem campo title válido');
      }
      if (!Number.isInteger(dashboard.schemaVersion)) {
        throw new Error('Dashboard sem schemaVersion válido');
      }
      if (!Array.isArray(dashboard.panels) || dashboard.panels.length === 0) {
        throw new Error('Dashboard sem panels');
      }
    `]);

    if (!result.ok) {
      const output = [result.stdout, result.stderr].filter(Boolean).join('\n');
      throw new Error(`Falha ao validar dashboard Grafana ${filePath}\n${output}`);
    }

    process.stdout.write(`✔ Dashboard válido: ${filePath}\n`);
  }
}

function main() {
  const prometheusFiles = listFiles(prometheusDir, ['.yml', '.yaml']);
  const grafanaFiles = listFiles(grafanaDir, ['.json']);

  if (prometheusFiles.length === 0) {
    throw new Error('Nenhum arquivo de regra Prometheus encontrado em observability/prometheus');
  }

  if (grafanaFiles.length === 0) {
    throw new Error('Nenhum dashboard Grafana encontrado em observability/grafana');
  }

  validatePrometheusRules(prometheusFiles);
  validateGrafanaDashboards(grafanaFiles);

  process.stdout.write('✅ Monitoramento validado com sucesso.\n');
}

main();
