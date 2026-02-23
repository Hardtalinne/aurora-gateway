import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const EXCEPTIONS_FILE = resolve(process.cwd(), 'security-exceptions.json');

function readExceptions() {
  try {
    const raw = readFileSync(EXCEPTIONS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed.exceptions)) {
      return [];
    }

    return parsed.exceptions;
  } catch {
    return [];
  }
}

function runAudit() {
  try {
    const output = execSync('npm audit --audit-level=high --omit=dev --json', {
      stdio: ['ignore', 'pipe', 'pipe'],
      encoding: 'utf8',
    });

    return JSON.parse(output);
  } catch (error) {
    const stdout = error?.stdout ?? '';

    if (!stdout) {
      throw error;
    }

    return JSON.parse(stdout.toString());
  }
}

function normalizeAuditFindings(report) {
  const vulnerabilities = report.vulnerabilities ?? {};

  return Object.values(vulnerabilities)
    .filter((vulnerability) => vulnerability.severity === 'high' || vulnerability.severity === 'critical')
    .map((vulnerability) => {
      const advisorySources = (vulnerability.via ?? [])
        .filter((item) => typeof item === 'object' && item !== null)
        .map((item) => item.source)
        .filter(Boolean)
        .map(String);

      return {
        name: vulnerability.name,
        severity: vulnerability.severity,
        nodes: vulnerability.nodes ?? [],
        advisorySources,
      };
    });
}

function isExceptionValid(exception, now) {
  if (!exception || typeof exception !== 'object') {
    return false;
  }

  if (typeof exception.package !== 'string' || typeof exception.expiresAt !== 'string') {
    return false;
  }

  const expiryDate = new Date(exception.expiresAt);

  if (Number.isNaN(expiryDate.getTime())) {
    return false;
  }

  return expiryDate.getTime() >= now.getTime();
}

function isFindingApproved(finding, exceptions, now) {
  return exceptions.some((exception) => {
    if (!isExceptionValid(exception, now)) {
      return false;
    }

    if (exception.package !== finding.name) {
      return false;
    }

    if (!exception.advisorySource) {
      return true;
    }

    return finding.advisorySources.includes(String(exception.advisorySource));
  });
}

function formatFinding(finding) {
  const advisorySuffix = finding.advisorySources.length > 0
    ? ` advisorySources=${finding.advisorySources.join(',')}`
    : '';

  return `- ${finding.name} (${finding.severity})${advisorySuffix}`;
}

function main() {
  const report = runAudit();
  const findings = normalizeAuditFindings(report);
  const exceptions = readExceptions();
  const now = new Date();

  if (findings.length === 0) {
    console.log('Security audit gate passed: no high/critical production vulnerabilities found.');
    return;
  }

  const unapprovedFindings = findings.filter((finding) => !isFindingApproved(finding, exceptions, now));

  if (unapprovedFindings.length > 0) {
    console.error('Security audit gate failed: unapproved high/critical vulnerabilities found.');
    console.error(unapprovedFindings.map(formatFinding).join('\n'));
    console.error('For temporary exceptions, update security-exceptions.json and follow docs/security-exception-policy.md.');
    process.exit(1);
  }

  console.warn('Security audit gate passed with temporary exceptions:');
  console.warn(findings.map(formatFinding).join('\n'));
}

main();
