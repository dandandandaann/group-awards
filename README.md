# Group Awards

Multi-award voting platform: registered users create awards with categories and nominees, share an unlisted link, and their group votes. The organizer closes voting and reveals winners category by category.

**Spec-driven development**: all requirements live in [`specs/`](specs/README.md) (source of truth).

## Stack

- Backend: .NET 9 ASP.NET Core Web API + EF Core 9 + SQLite
- Frontend: Angular (standalone, strict)
- Deployment: Docker Compose (api + nginx web)

## Quick start (development)

```bash
# backend (terminal 1)
cd backend/GroupAwards.Api && dotnet run

# frontend (terminal 2)
cd frontend && npm install && npm start
```

Frontend dev server proxies `/api` to `http://localhost:5000` (see `frontend/proxy.conf.json`).

## Quick start (production)

```bash
docker compose up --build
# open http://localhost
```

> The **first registered user** automatically becomes the global admin — register first before sharing the site.

## Testing

```bash
cd backend && dotnet test
cd frontend && npm run build
```
