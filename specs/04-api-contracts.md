# 04 — API Contracts

All JSON under `/api`. JWT bearer auth; `[Authorize]` unless marked anonymous. Owner checks are bypassed by the global admin (FR-13). URL convention: public award reads use `{slug}`; mutations and owner-only reads use `{id}`; categories/nominees always use `{id}`.

## Auth (anonymous)

| Method | Route | Body | Success | Errors |
|--------|-------|------|---------|--------|
| POST | `/api/auth/register` | `{email, password, displayName}` | 201 `{token, user}` | 409 duplicate e-mail; 400 invalid |
| POST | `/api/auth/login` | `{email, password}` | 200 `{token, user}` | 401 wrong credentials; 403 banned |

## Users

| Method | Route | Success | Errors |
|--------|-------|---------|--------|
| GET | `/api/users/me` | 200 `{id, email, displayName, isGlobalAdmin}` | 401 |

## Awards

| Method | Route | Rules | Success | Errors |
|--------|-------|-------|---------|--------|
| POST | `/api/awards` | any user; body `{title, description?, slug?}`; optional `slug` per FR-16, else derived from title | 201 award (Draft) | 400 missing title or invalid slug; 409 slug taken or reserved |
| GET | `/api/awards/mine` | owner's awards + category counts | 200 list | 401 |
| GET | `/api/awards/voted` | awards where current user has ≥1 vote (any status) | 200 `[{id, ownerId, slug, title, description, status, votedCategoryCount, categoryCount}]` | 401 |
| GET | `/api/awards/{slug}` | any signed-in user: any status; anonymous: non-Draft only | 200 award + categories + nominees (no results) | 404 (unknown, or Draft for anonymous) |
| PUT | `/api/awards/{id}` | owner/admin, Draft only; `{title, description?}` (slug is immutable, ignored) | 200 | 403; 409 not Draft |
| DELETE | `/api/awards/{id}` | owner/admin, any status | 204 | 403 |
| POST | `/api/awards/{id}/open` | owner, Draft; ≥1 category, each with ≥2 nominees | 200 award (Open) | 403; 409 invalid state or structure |
| POST | `/api/awards/{id}/close` | owner, Open | 200 award (Closed) | 403; 409 |
| GET | `/api/awards/{id}/voters` | owner/admin | 200 `[{userId, displayName, votedCategoryCount}]` | 403 |

**Hidden awards.** When `isHidden` is true, every route that reads or changes the award, its categories, nominees, votes or results answers `404` (the same as an unknown id/slug) to anyone who is not the owner or a global admin, including anonymous callers and Draft collaborators. `GET /api/awards/voted` omits hidden awards for non-managers. Votes on a hidden award are kept and counted again once it is shown. `/uploads/{filename}` is not affected (see Files).

## Categories (Draft only, any signed-in link holder)

| Method | Route | Body | Success | Errors |
|--------|-------|------|---------|--------|
| POST | `/api/awards/{awardId}/categories` | `{name}` | 201 | 401; 409 not Draft |
| PUT | `/api/categories/{id}` | `{name, displayOrder?}` | 200 | 401; 409 |
| DELETE | `/api/categories/{id}` | — | 204 | 401; 409 |

## Nominees (Draft only, any signed-in link holder)

| Method | Route | Body | Success | Errors |
|--------|-------|------|---------|--------|
| POST | `/api/categories/{categoryId}/nominees` | `{name, description?}` | 201 | 401; 409 |
| PUT | `/api/nominees/{id}` | `{name?, description?, displayOrder?}` | 200 | 401; 409 |
| DELETE | `/api/nominees/{id}` | — | 204 | 401; 409 |
| POST | `/api/nominees/{id}/image` | multipart `file` | 200 `{imageUrl}` | 400 type/size; 409 not Draft |

## Votes (award must be Open; any logged-in user incl. owner)

| Method | Route | Body | Success | Errors |
|--------|-------|------|---------|--------|
| PUT | `/api/categories/{categoryId}/vote` | `{nomineeId}` | 200 (upsert) | 400 nominee mismatch; 409 not Open |
| GET | `/api/awards/{slug}/my-votes` | — | 200 `{[categoryId]: nomineeId}` | 401 |

## Reveal & results

| Method | Route | Rules | Success | Errors |
|--------|-------|-------|---------|--------|
| POST | `/api/categories/{id}/reveal` | owner/admin; award Closed; not yet revealed | 200 | 403; 409 |
| GET | `/api/categories/{id}/results` | only after reveal | 200 `{nominees: [{id, name, imageUrl, voteCount}], winnerIds}` | 403 until revealed |
| GET | `/api/awards/{slug}/results` | revealed categories only | 200 | 401 |

## Admin (global admin only; cannot target self for ban/demote)

| Method | Route | Body | Success | Errors |
|--------|-------|------|---------|--------|
| GET | `/api/admin/users` | — | 200 `[{id, email, displayName, isBanned, isGlobalAdmin, createdAt, awardCount}]` | 403 |
| PUT | `/api/admin/users/{id}/ban` | — | 200 | 403; 400 self |
| PUT | `/api/admin/users/{id}/unban` | — | 200 | 403 |
| PUT | `/api/admin/users/{id}/password` | `{newPassword}` | 200 | 403 |
| PUT | `/api/admin/users/{id}/global-admin` | `{isGlobalAdmin}` | 200 | 403; 400 self-demotion |

## Files

| Method | Route | Notes |
|--------|-------|-------|
| GET | `/uploads/{filename}` | public, also for hidden awards (names are random GUIDs, not guessable); served with stored content type + `X-Content-Type-Options: nosniff`; 404 unknown |
