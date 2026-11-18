# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Angular 22 SPA (existing codebase; frontend/), ASP.NET Core + SQLite backend. Not open to change.

## Users

Friends, coworkers, and hobby groups putting on informal awards among themselves — year-end awards, inside-jokes awards, game-night superlatives. One person (the organizer) sets up the award; the rest of the group votes via a shared link. *(Inferred from brief; consistent with specs/.)*

## Product Purpose

Group Awards is a pt-BR multi-award voting platform. Registered users create awards with categories and nominees, share an unlisted link, and their group votes (one vote per category, editable while voting is open). The organizer closes voting and reveals winners category by category. Success is a group enjoying the reveal together — the reveal moment is the emotional peak.

## Positioning

Self-serve awards for small informal groups: no public directory, no ceremony formality, no ticketing — just an unlisted link that turns any friend group into an awards show with its own categories ("Melhor Piada Interna"). A formal ceremony product (Oscars/Grammys style) could not honestly serve this scene.

## Operating Context

- Informal, fun occasions: group chats, game nights, end-of-year dinners.
- Voting happens on phones during or before the gathering; the reveal often happens live, in the room, projected or passed around.
- Language: system UI text is pt-BR (Brazilian Portuguese); code/docs in English.

## Capabilities and Constraints

- Award lifecycle: Draft → Open → Closed, strictly forward.
- Unlisted awards: no public directory; access via 12-char slug share link.
- Registered users vote one per category; votes editable while Open.
- Organizer sees who voted (never what they voted).
- Winner reveal is per category, manual, only after Close; ties produce multiple winners; revealed results permanent.
- Nominee photos: optional, jpg/png/webp, max 2 MB.
- No e-mail infrastructure; global admin handles password resets.
- First registered user is global admin.

## Brand Commitments

- Explicitly NOT a formal ceremony product — no Oscars/Grammys formality in tone or visuals.
- Fun, festive, informal.
- pt-BR UI copy. *(Both stated in brief; binding.)*

## Evidence on Hand

- specs/ (product overview, functional requirements, data model, API contracts, UI requirements) — source of truth.
- No logo, marketing copy, testimonials, or visual assets exist. Do not fabricate any.

## Product Principles

1. The reveal is the product's emotional peak — design everything toward that moment.
2. Informal and festive by default; formality is a bug here.
3. The organizer is a host, not an administrator; voters are guests, not users.
4. Small-group intimacy over scale: inside jokes, shared memory, group identity.
5. Trust through containment: votes stay secret until the reveal, and the UI must make that secrecy felt.

## Accessibility & Inclusion

pt-BR primary language throughout; no other product-specific requirement established.
