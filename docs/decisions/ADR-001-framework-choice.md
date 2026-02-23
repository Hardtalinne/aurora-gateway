# ADR-001: Web Framework Choice

## Status

Accepted

## Context

The gateway requires high performance, predictable behavior, and broad ecosystem support.

## Decision

Use **Express** as the HTTP framework for the initial implementation.

## Consequences

- Positive: large ecosystem, easy onboarding, stable middleware landscape.
- Positive: low friction for custom architecture with explicit composition root.
- Trade-off: less opinionated structure than NestJS, requiring stronger internal conventions.
