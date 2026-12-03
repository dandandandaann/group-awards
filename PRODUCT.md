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

Self-serve awards for small informal groups: no public directory, no ticketing — just an unlisted link that turns any friend group into an awards show with its own categories ("Melhor Piada Interna"). It dresses up as a very formal ceremony, but only as a joke: a real formal ceremony product (Oscars/Grammys style) could not honestly serve this scene.

## Operating Context

- Informal, fun occasions: group chats, game nights, end-of-year dinners.
- Voting happens on phones during or before the gathering; the reveal often happens live, in the room, on a TV or projector from the stage page (`/awards/:slug/palco`), one envelope at a time.
- Language: system UI text is pt-BR (Brazilian Portuguese); code/docs in English.

## Capabilities and Constraints

- Award lifecycle: Draft → Open → Closed, strictly forward.
- Unlisted awards: no public directory; access via 12-char slug share link.
- Registered users vote one per category; votes editable while Open.
- Organizer sees who voted (never what they voted).
- Winner reveal is per category, manual, only after Close; ties produce multiple winners; revealed results permanent.
- Nominee photos: optional, jpg/png/webp/heic (heic stored as jpg), max 10 MB and ~50 MP upload; stored re-encoded, metadata stripped, long edge <= 1600 px.
- No e-mail infrastructure; global admin handles password resets.
- First registered user is global admin.

## Brand Commitments

- Formal look, played for laughs: a grand-hotel ceremony (centered signs, gold rules, wax seals, sealed envelopes, a stage with a red curtain) that treats silly awards with complete seriousness. The humor comes from deadpan copy and grand framing ("A Academia decidiu. Não cabe recurso."), not from cartoon visuals. *(Decided by the owner on 2026-11-21: "I like it looking a bit formal, but I want it to feel more fun." This replaces the earlier "no formality" commitment.)*
- Never stuffy: every formal element carries a wink (a deadpan line, pastel envelopes, a rubber stamp, confetti).
- pt-BR UI copy.

## Evidence on Hand

- specs/ (product overview, functional requirements, data model, API contracts, UI requirements) — source of truth.
- No logo, marketing copy, testimonials, or visual assets exist. Do not fabricate any.

## Product Principles

1. The reveal is the product's emotional peak — design everything toward that moment.
2. Formal in look, informal in spirit: the ceremony is serious, the awards are not. Stiffness without a joke is a bug.
3. The organizer is a host, not an administrator; voters are guests, not users.
4. Small-group intimacy over scale: inside jokes, shared memory, group identity.
5. Trust through containment: votes stay secret until the reveal, and the UI must make that secrecy felt.

## Accessibility & Inclusion

pt-BR primary language throughout; no other product-specific requirement established.
