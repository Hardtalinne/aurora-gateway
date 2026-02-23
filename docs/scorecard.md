# Architecture and Quality Scorecard

This document defines the recurring scorecard model used to track engineering maturity for `aurora-gateway`.

## Objective

Create a stable, comparable framework to measure technical evolution across cycles.

## Dimensions and Weights

| Dimension | Weight | Description |
|---|---:|---|
| Security | 25% | AppSec controls, dependency posture, secret governance, incident readiness |
| Testing | 20% | Unit/integration/contract coverage and CI gates |
| Operability | 20% | SLOs, alerts, runbooks, on-call readiness |
| Documentation | 15% | ADRs, architecture docs, operational guides |
| Developer Experience (DX) | 20% | Local setup, scripts, automation, feedback cycle |

## Scoring Scale

Each dimension is rated from 0 to 5:

- `0` = absent
- `1` = initial/ad hoc
- `2` = basic/repeatable
- `3` = defined and active
- `4` = managed with measurable outcomes
- `5` = optimized and continuously improved

Final score formula:

`FinalScore = Σ (DimensionScore × DimensionWeight)`

Output range: `0.00` to `5.00`.

## Cadence and Governance

- Cadence: biweekly
- Owners: platform lead + auth owner
- Inputs: CI reports, security gate status, SLO/alert status, docs diff
- Output artifact: `docs/scorecards/YYYY-MM-DD-scorecard.md`

## Mandatory Evidence per Cycle

- Security gate result (`npm run security:gate:ci`)
- Coverage and contract gates (`npm run test:cov`, `npm run test:contract`)
- Monitoring assets and alert rules in version control
- Updated backlog actions linked to next cycle priorities
