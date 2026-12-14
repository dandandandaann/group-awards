# 03 — Data Model

EF Core 9 entities (SQLite provider). All timestamps are UTC (`DateTime.UtcNow`).

## Entities

### User
| Field | Type | Constraints |
|-------|------|-------------|
| Id | Guid | PK |
| Email | string | unique index, required |
| PasswordHash | string | required (ASP.NET `PasswordHasher<User>`) |
| DisplayName | string | required |
| IsGlobalAdmin | bool | default false; first registered user gets true |
| IsBanned | bool | default false |
| CreatedAt | DateTime | UTC |

### Award
| Field | Type | Constraints |
|-------|------|-------------|
| Id | Guid | PK |
| OwnerId | Guid | FK → User, required |
| Slug | string | unique index, 12-char URL-safe random |
| Title | string | required |
| Description | string? | optional |
| Status | enum `AwardStatus { Draft = 0, Open = 1, Closed = 2 }` | default Draft, forward-only |
| IsHidden | bool | default false; hidden awards 404 for non-managers (see 04-api-contracts.md) |
| CreatedAt | DateTime | UTC |

### Category
| Field | Type | Constraints |
|-------|------|-------------|
| Id | Guid | PK |
| AwardId | Guid | FK → Award, cascade delete |
| Name | string | required |
| DisplayOrder | int | ordering within award |
| RevealedAt | DateTime? | set on reveal; null = not revealed |

### Nominee
| Field | Type | Constraints |
|-------|------|-------------|
| Id | Guid | PK |
| CategoryId | Guid | FK → Category, cascade delete |
| Name | string | required |
| Description | string? | optional |
| ImagePath | string? | relative filename under `/data/uploads` |
| ImageContentType | string? | persisted at upload, served verbatim |
| DisplayOrder | int | ordering within category |

### Vote
| Field | Type | Constraints |
|-------|------|-------------|
| Id | Guid | PK |
| CategoryId | Guid | FK → Category, cascade delete |
| VoterId | Guid | FK → User, required |
| NomineeId | Guid | FK → Nominee, required |
| CreatedAt | DateTime | UTC |
| UpdatedAt | DateTime | UTC |

Unique index on `(CategoryId, VoterId)` — enforces one vote per user per category (FR-28/29 upsert).

## Relationships

```
User 1──N Award          (OwnerId)
Award 1──N Category      (cascade)
Category 1──N Nominee    (cascade)
Category 1──N Vote       (cascade)
User 1──N Vote           (VoterId)
Nominee 1──N Vote        (NomineeId, restrict)
```

## State machine

- `Award.Status`: Draft → Open → Closed, forward only (FR-27).
- `Category.RevealedAt`: null → set once, when award is Closed (FR-33). Never cleared.

## Persistence

- SQLite database at `/data/groupawards.db`; EF migrations applied on startup via `context.Database.Migrate()`.
- WAL mode enabled on startup (`PRAGMA journal_mode=WAL`).
- Nominee images live on the filesystem volume `/data/uploads`; only path + content type are stored in SQLite.
