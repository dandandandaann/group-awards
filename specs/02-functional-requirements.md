# 02 — Functional Requirements

Identifiers are stable; new requirements are appended, never renumbered.

## Accounts & authentication

- **FR-1**: A visitor can register with e-mail, password, and display name. Registration returns a JWT session immediately (no e-mail verification).
- **FR-2**: E-mail addresses are unique; registering with an existing e-mail returns `409 Conflict`.
- **FR-3**: A user logs in with e-mail + password and receives a JWT valid for 7 days. There is no refresh token.
- **FR-4**: The **first registered user** of the platform becomes the global admin automatically.
- **FR-5**: A banned user cannot log in (`403 Forbidden`). Tokens issued before the ban remain valid until expiry.
- **FR-6**: There is no self-service password recovery. The global admin can reset any user's password.
- **FR-7**: A logged-in user can retrieve their own profile (`GET /api/users/me`).

## Global admin (full control)

- **FR-8**: The global admin can list all users with e-mail, display name, ban status, admin status, creation date, and award count.
- **FR-9**: The global admin can ban and unban any user.
- **FR-10**: The global admin can reset any user's password by supplying a new password.
- **FR-11**: The global admin can grant or revoke the global-admin flag on any user.
- **FR-12**: The global admin cannot ban or demote themselves.
- **FR-13**: The global admin can view, edit, and delete **any** award, bypassing owner checks.
- **FR-14**: Non-admin users receive `403 Forbidden` on all admin endpoints.

## Awards

- **FR-15**: Any registered user can create multiple awards (title required, description optional). New awards start in `Draft`.
- **FR-16**: Each award gets a unique URL-safe slug used in its share link `/awards/{slug}`; the platform has no public award listing (unlisted access only). The owner may choose the slug, only at creation: it is trimmed and lowercased, must be 3-60 characters of `a-z`, `0-9` and single inner hyphens (else `400`), and must not be taken or reserved (`novo`, `mine`, `voted`; else `409`). When omitted, the slug is derived from the title (accents stripped, other non-alphanumerics collapsed to hyphens, cut to 60); if nothing usable remains, a random 12-character slug is used; if taken or reserved, a random `-NNNN` suffix is appended and the insert retried until it succeeds (the unique index decides races). The slug never changes after creation.
- **FR-17**: `GET /api/awards/{slug}` returns the award with categories and nominees. While the award is in `Draft`, any signed-in user with the link can read it; anonymous users receive `404`. The link is the same for Draft and voting.
- **FR-18**: Only the owner (or global admin) can edit title/description, and only while the award is in `Draft`.
- **FR-19**: Only the owner (or global admin) can delete an award, in any status. Deleting cascades to categories, nominees, votes, and removes uploaded images (best effort).
- **FR-20**: The share link is shown from `Draft` onward and can be copied to invite collaborators (in `Draft`) and voters (once open).

## Categories & nominees

- **FR-21**: Any signed-in user with the link (owner included) can add, rename, reorder, and delete categories while the award is in `Draft`.
- **FR-22**: Any signed-in user with the link (owner included) can add, edit, reorder, and delete nominees (name required; description optional) while the award is in `Draft`.
- **FR-23**: Any signed-in user with the link can upload an optional photo per nominee: jpg/png/webp only, max 2 MB, stored with a GUID filename.
- **FR-24**: Once the award is opened, category/nominee structure is **locked**: all structure mutations return `409 Conflict`.
- **FR-25**: Deleting a category cascades to its nominees and votes.

## Opening & closing

- **FR-26**: The owner opens a `Draft` award for voting. Opening requires at least 1 category and every category to have at least 2 nominees; otherwise `409 Conflict`.
- **FR-27**: The owner closes an `Open` award. The lifecycle is strictly forward: `Draft → Open → Closed`. There is no reopen and no un-reveal.

## Voting

- **FR-28**: While the award is `Open`, any logged-in user with the link (including the owner) can cast **one vote per category**. The UI commits each vote on selection (optimistic update + immediate per-category PUT upsert) — no separate save step.
- **FR-29**: A vote can be changed any number of times while the award is `Open` (upsert semantics per user per category). The UI commits each change on click; rapid re-selections converge to the last click.
- **FR-30**: Votes are rejected with `409 Conflict` when the award is not `Open`; with `400 Bad Request` when the chosen nominee does not belong to the voted category.
- **FR-31**: A user can retrieve their own votes for an award (`{categoryId: nomineeId}` map).
- **FR-32**: Vote contents are never exposed to anyone except through revealed results (aggregate counts only).

## Reveal & results

- **FR-33**: The owner (or global admin) reveals a category **only** when the award is `Closed` and the category was not revealed before (`409 Conflict` otherwise).
- **FR-34**: A category's results (per-nominee vote counts) are hidden (`403`) until revealed.
- **FR-35**: After reveal, results show every nominee's vote count; **winners are all nominees with the maximum vote count** (ties produce multiple winners). If no votes were cast, the category has no winner.
- **FR-36**: `GET /api/awards/{slug}/results` returns results for revealed categories only.
- **FR-37**: Revealed results are permanently visible via the award link.

## Hidden awards

- **FR-HID-2**: A hidden award answers `404` on every API route (award, results, categories, nominees, votes, my-votes) to everyone except its owner and global admins, so it is indistinguishable from a missing award. It is omitted from `GET /api/awards/voted` for non-managers. Votes are kept and counted after un-hiding.

## Voters panel (owner)

- **FR-38**: While voting is open (and after), the owner (or global admin) can see **which users voted**: display name + number of categories voted — never the vote contents.
- **FR-39**: The voters panel is owner-only (`403` for anyone else).

## Images

- **FR-40**: Nominee images are served publicly via `GET /uploads/{filename}` with the stored content type and `X-Content-Type-Options: nosniff`. Uploads replace the previous image (old file deleted, best effort).

## Dashboard

- **FR-41**: The dashboard shows, alongside the user's owned awards, every award the current user has voted in (≥1 vote), with per-award counts of categories voted vs. total categories.
