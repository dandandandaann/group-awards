# 01 — Product Overview

Group Awards is a web platform where registered users create their own awards ("awards"), define categories and nominees, share an unlisted link with their group, and let members vote. The organizer closes voting and reveals winners category by category.

## Language

- System UI text: **pt-BR** (Brazilian Portuguese).
- Code, specs, docs: English.

## Actors

| Actor | Description |
|-------|-------------|
| Visitor | Not logged in. Can only see login/registration pages. |
| User | Any registered account. May create awards, vote in awards whose link they have, and edit their own vote while voting is open. |
| Award organizer (owner) | The user who created an award. Manages categories/nominees, opens and closes voting, reveals winners, sees which users voted (never what they voted). |
| Global admin | The **first registered user** of the platform. Has full control: view/edit/delete any award, ban/unban users, reset passwords, grant/revoke global admin. Cannot ban or demote themselves. |

## Award lifecycle

```
Draft ──(open, by owner)──> Open ──(close, by owner)──> Closed
                               │                          │
                        votes accepted            votes rejected;
                               │                  reveal per category
                               ▼                          ▼
                    (vote/edit allowed)          final results; never reopens
```

- **Draft**: organizer builds structure (categories, nominees, images). Visible only to the owner (and global admin). Editing locked once opened.
- **Open**: any logged-in user with the award link may cast/modify one vote per category.
- **Closed**: voting stops. The organizer reveals categories manually, one at a time. Revealed categories publicly show vote counts and winners. The award never reopens.

## Access model

- Awards are **unlisted**: there is no public award directory. Access is via the award's share link (`/awards/{slug}`).
- Any logged-in user holding the link can vote in an Open award (the owner may vote in their own award).
- Registration is open to anyone (public platform).
- No e-mail infrastructure: no verification, no password recovery e-mail. Password reset is performed by the global admin.
