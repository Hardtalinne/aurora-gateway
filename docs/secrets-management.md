# Secrets Management and Rotation Policy

## Objective

Define a production-grade process for storing, rotating, and auditing sensitive configuration used by `aurora-gateway`.

## Scope

This policy applies to:

- `JWT_SECRET`
- OAuth2 client credentials (`GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_SECRET`)
- `DATABASE_URL`
- `REDIS_URL`
- `ADMIN_SEED_PASSWORD`

## Secret Classes

| Class | Examples | Required Control |
|---|---|---|
| Authentication secrets | `JWT_SECRET`, OAuth2 client secrets | Secret manager only, quarterly rotation or immediate incident rotation |
| Infrastructure credentials | `DATABASE_URL`, `REDIS_URL` | Secret manager only, least privilege and periodic rotation |
| Bootstrap credentials | `ADMIN_SEED_PASSWORD` | One-time use or forced reset at first bootstrap in production |

## Mandatory Controls

- Store production secrets only in a secret manager (Vault, AWS Secrets Manager, GCP Secret Manager, Azure Key Vault).
- Never commit secrets in repository, Docker image layers, CI logs, or plain-text tickets.
- Use distinct secrets per environment (`dev`, `staging`, `production`).
- Restrict read permissions with least privilege (service account scoped per environment).
- Enable access logs and audit trail in the secret manager.
- Use short-lived credentials where provider supports dynamic credentials.

## Runtime Requirements Enforced by Application

At startup in `production`, application boot must fail when:

- `JWT_SECRET` uses development placeholder value,
- `ADMIN_SEED_PASSWORD` uses development placeholder value,
- `OAUTH2_ENABLED=true` and no complete OAuth2 provider credentials are configured,
- OAuth2 provider credentials are partially configured (ID without secret, or secret without ID).

## Rotation Policy

- JWT signing material: follow `docs/key-rotation-runbook.md` and keep overlap window to avoid token breakage.
- OAuth2 client secrets: rotate at least every 90 days, coordinated with provider console updates.
- Database/Redis credentials: rotate at least every 90 days or per platform policy.
- Emergency rotation: execute immediately in any suspected exposure.

## Operational Flow (Standard Rotation)

1. Create new secret version in secret manager.
2. Update runtime references (environment binding/secret mount).
3. Deploy incrementally.
4. Validate auth and dependency health (`/health`, `/ready`, token flows).
5. Revoke old secret version after validation window.
6. Register evidence in change record.

## Audit Evidence (Minimum)

- Change ticket ID and approver.
- Secret identifier/version before and after.
- Deployment ID and timestamp.
- Validation evidence (smoke tests and metrics).
- Rollback plan used or declared as not required.

## Related Documents

- `docs/security.md`
- `docs/key-rotation-runbook.md`
- `docs/security-exception-policy.md`
