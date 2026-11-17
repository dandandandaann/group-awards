# 05 — Non-Functional Requirements

- **NFR-1 — Stack**: Backend .NET 9 (ASP.NET Core Web API, controllers, minimal hosting), EF Core 9 + SQLite. Frontend Angular (standalone components, TypeScript strict, no external UI kit — plain CSS). Deployment via Docker Compose.
- **NFR-2 — Deployment**: `docker compose up --build` starts the whole system. Two services: `api` (.NET, port 8080 internal) and `web` (nginx serving the Angular build, port 80, proxying `/api` and `/uploads` to `api`). Same origin → no CORS.
- **NFR-3 — Persistence**: SQLite at `/data/groupawards.db` and uploads at `/data/uploads/`, both on the `groupawards-data` Docker volume. Migrations applied automatically on startup. WAL mode enabled.
- **NFR-4 — Auth**: JWT bearer, issuer/audience `GroupAwards`, 7-day expiry, no refresh token (documented v1 limitation). Passwords hashed with ASP.NET `PasswordHasher<User>`. Signing key from env `Jwt__Key` (min 32 chars; dev default only in `appsettings.Development.json`).
- **NFR-5 — No e-mail infrastructure**: no SMTP, no verification e-mails, no recovery e-mails (per FR-6).
- **NFR-6 — Image limits**: jpg/png/webp only, max 2 MB, GUID filename + original extension. Content type persisted at upload and served verbatim with `nosniff` (never derived on GET).
- **NFR-7 — Time**: all timestamps UTC.
- **NFR-8 — Concurrency**: single API instance; SQLite WAL sufficient at this scale.
- **NFR-9 — Languages**: code, identifiers, comments, specs, docs in English; user-facing UI text pt-BR (canonical strings in `06-ui-requirements.md`).
- **NFR-10 — Testing**: backend covered by xUnit integration tests (WebApplicationFactory + SQLite in-memory, kept-open connection so migrations and unique indexes behave like production). Frontend gated by strict production build + manual checklists.
- **NFR-11 — Toolchain**: Docker frontend build pinned to Node 22 (Angular 22 minimum) to avoid toolchain drift.
