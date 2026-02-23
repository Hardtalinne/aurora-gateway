# Security Exception Policy

This policy defines how to handle temporary exceptions when `npm audit` reports high/critical vulnerabilities in CI.

## Purpose

- keep the security gate strict by default,
- allow temporary and traceable exceptions when remediation is not immediately possible,
- enforce a bounded time window for risk acceptance.

## Scope

Applies to dependency vulnerabilities detected by:

- `npm run security:gate:ci` in GitHub Actions.
- `security-exceptions.json` as the single source of temporary exceptions.

## Default Rule

- Any **high** or **critical** vulnerability blocks merge.
- Exceptions are allowed only when all requirements below are satisfied.

## Exception Requirements

An exception request must include:

1. vulnerability identifier (GHSA/CVE),
2. affected package and version range,
3. why immediate patch is not feasible,
4. compensating controls in place,
5. remediation owner,
6. remediation deadline.

## Maximum Deadline

- **Critical:** up to **7 calendar days**.
- **High:** up to **14 calendar days**.

Exceptions beyond these limits are not allowed.

## Approval Flow

- approval by one tech lead + one security reviewer,
- linked tracking issue with label `security-exception`,
- PR description must reference the tracking issue.

## Expiration and Enforcement

- exception expires automatically on deadline,
- expired exception blocks merge until fixed or re-approved,
- re-approval requires updated justification and a new deadline.

## Repository Workflow

- Add/adjust exception entries in `security-exceptions.json`.
- Each entry must contain: `package`, `reason`, `owner`, `ticket`, `expiresAt`.
- The CI gate validates expiration and fails when no active exception matches.

## Review Cadence

- weekly review of all open exceptions,
- monthly report with: opened, resolved, expired exceptions.

## Operational Notes

- prefer dependency update/replace over prolonged exception,
- avoid broad suppressions that hide unrelated vulnerabilities,
- keep exception count as close to zero as possible.
