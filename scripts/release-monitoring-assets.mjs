#!/usr/bin/env node

import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';

const rootDir = process.cwd();
const envName = process.env.MONITORING_ENV ?? 'local';
const releaseRoot = join(rootDir, 'observability', 'releases', envName);

function commandOutput(command, args) {
  const result = spawnSync(command, args, { cwd: rootDir, encoding: 'utf8' });
  if (result.status !== 0) {
    return null;
  }

  return (result.stdout ?? '').trim() || null;
}

function resolveVersion() {
  const explicitVersion = process.env.MONITORING_VERSION;

  if (explicitVersion) {
    return explicitVersion;
  }

  const gitSha = commandOutput('git', ['rev-parse', '--short', 'HEAD']);

  if (gitSha) {
    return gitSha;
  }

  return new Date().toISOString().replaceAll(':', '-');
}

function listFiles(dirPath, extensions) {
  return readdirSync(dirPath, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => extensions.some((ext) => name.endsWith(ext)))
    .map((name) => join(dirPath, name));
}

function sha256(filePath) {
  const content = readFileSync(filePath);
  return createHash('sha256').update(content).digest('hex');
}

function main() {
  const version = resolveVersion();
  const releaseDir = join(releaseRoot, version);

  mkdirSync(releaseDir, { recursive: true });

  const sources = [
    ...listFiles(join(rootDir, 'observability', 'prometheus'), ['.yml', '.yaml']),
    ...listFiles(join(rootDir, 'observability', 'grafana'), ['.json'])
  ];

  if (sources.length === 0) {
    throw new Error('Nenhum asset de monitoramento encontrado para release.');
  }

  const files = [];

  for (const sourcePath of sources) {
    const targetPath = join(releaseDir, sourcePath.split('/').slice(-2).join('_'));
    copyFileSync(sourcePath, targetPath);

    files.push({
      source: relative(rootDir, sourcePath),
      target: relative(rootDir, targetPath),
      sha256: sha256(targetPath)
    });
  }

  const manifest = {
    environment: envName,
    version,
    generatedAt: new Date().toISOString(),
    commit: commandOutput('git', ['rev-parse', 'HEAD']),
    files
  };

  const manifestPath = join(releaseDir, 'manifest.json');
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  process.stdout.write(`✅ Release de monitoramento gerada: ${relative(rootDir, releaseDir)}\n`);
  process.stdout.write(`✅ Manifesto: ${relative(rootDir, manifestPath)}\n`);
}

main();
