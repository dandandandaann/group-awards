# Group Awards — Specification Suite

This directory is the **source of truth** for the Group Awards platform (spec-driven development).

## Workflow rules

1. Every functional, non-functional, data-model, API, and UI requirement is documented here **in English**.
2. A requirement change is implemented **together** with its spec update in the same commit/task. Code never diverges from specs.
3. Specs are numbered and stable: new requirements are appended with new identifiers (FR-…, NFR-…, DM-…, API-…, UI-…); existing identifiers are never renumbered.
4. Code, identifiers, comments, commit messages, and docs are in English. **User-facing UI text is pt-BR** (canonical strings live in `06-ui-requirements.md`).

## Documents

| File | Contents |
|------|----------|
| `01-product-overview.md` | Product vision, actors, award lifecycle |
| `02-functional-requirements.md` | Numbered functional requirements (FR-…) |
| `03-data-model.md` | Entities, relationships, state machine |
| `04-api-contracts.md` | REST endpoints, payloads, status codes |
| `05-non-functional-requirements.md` | Stack, deployment, security, limits (NFR-…) |
| `06-ui-requirements.md` | Angular routes and canonical pt-BR string table |

## Stack (summary)

- Backend: .NET 9 ASP.NET Core Web API, EF Core 9 + SQLite
- Frontend: Angular (standalone components, TypeScript strict)
- Deployment: Docker Compose (api + web/nginx), volumes for SQLite DB and uploaded images
- Auth: JWT bearer, email + password (no SMTP)
