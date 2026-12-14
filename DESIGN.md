---
name: Group Awards
description: A pt-BR awards platform styled as a very serious grand-hotel ceremony for silly awards — lobby red, gold rules, pastel envelopes, a red wax seal and a TV stage with a red curtain.
colors:
  page: "#fbf3e4"
  paper: "#fffbf3"
  paper-deep: "#f3e7d3"
  line: "#e6d6bb"
  line-strong: "#d6c19c"
  ink: "#2b1a1c"
  ink-soft: "#5e4a4c"
  cream: "#fbf3e4"
  accent: "#8e2622"
  accent-deep: "#741e1b"
  red: "#a3292b"
  red-soft: "#f6d2cc"
  seal: "#b5352f"
  gold: "#c99a2e"
  gold-deep: "#9c7417"
  gold-ink: "#7a5a10"
  gold-tint: "#f8ecd2"
  mustard: "#e3b24c"
  mustard-text: "#ebc164"
  pink: "#f2c4ce"
  pink-flap: "#edb7c3"
  pink-ink: "#7a3a50"
  mint: "#a8d4c2"
  mint-flap: "#9bcab6"
  mint-ink: "#285244"
  mustard-env: "#e3b24c"
  mustard-flap: "#d8a43c"
  mustard-ink: "#5e4211"
  blue: "#a7c4e2"
  blue-flap: "#98b8d9"
  blue-ink: "#2f4a6b"
  velvet: "#a8292c"
  velvet-deep: "#3a0508"
  velvet-sheen: "#f59a8a"
  sky: "#141a2e"
  valance: "#d9a63e"
  valance-line: "#b8862a"
  floor: "#221417"
  airmail-red: "#b5352f"
  airmail-blue: "#2f4a6b"
  success: "#285244"
  success-bg: "#a8d4c2"
  error: "#8e2622"
  error-bg: "#f8dcd6"
  warning: "#5e4211"
  warning-bg: "#f3dca4"
typography:
  display:
    fontFamily: "Fraunces Variable, Georgia, Times New Roman, serif"
    fontSize: "clamp(2.5rem, 6.2vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontVariationSettings: "'SOFT' 40, 'WONK' 1"
  headline:
    fontFamily: "Fraunces Variable, Georgia, Times New Roman, serif"
    fontSize: "2.25rem"
    fontWeight: 650
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontVariationSettings: "'SOFT' 40, 'WONK' 1"
  title:
    fontFamily: "Fraunces Variable, Georgia, Times New Roman, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontVariationSettings: "'SOFT' 40, 'WONK' 1"
  deadpan:
    fontFamily: "Fraunces Variable, Georgia, Times New Roman, serif"
    fontSize: "1.375rem"
    fontStyle: "italic"
    fontWeight: 400
    lineHeight: 1.35
    fontVariationSettings: "'SOFT' 100, 'WONK' 1"
  body:
    fontFamily: "Jost Variable, Futura, Century Gothic, Avenir Next, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.55
  label:
    fontFamily: "Jost Variable, Futura, Century Gothic, Avenir Next, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.2em"
rounded:
  xs: "3px"
  sm: "6px"
  md: "10px"
  pill: "999px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.5rem"
  6: "2rem"
  7: "3rem"
  8: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.cream}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.4rem 0.75rem"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.4rem 0.75rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.4rem 0.75rem"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: "0.8rem 1.4rem 0.75rem"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "1.5rem"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0.65rem 0.85rem"
  title-card:
    backgroundColor: "{colors.red}"
    textColor: "{colors.cream}"
    rounded: "{rounded.xs}"
    padding: "52px 56px 46px"
  plaque:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.cream}"
    rounded: "{rounded.xs}"
    padding: "18px 28px 17px"
  ticket:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.ink-soft}"
    rounded: "0"
    padding: "0.55rem 1.25rem 0.5rem"
  env-tile:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "112px 14px 16px"
  envelope-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: "3.25rem 2.5rem 2.25rem"
---

# Design System: Group Awards

## Overview

**Creative North Star: "The Hotel", in lobby red**

Group Awards is a grand-hotel awards ceremony staged with complete seriousness for awards that are not serious at all ("Melhor Desculpa para Não Ir"). The framing is centered and symmetrical, like a hotel sign or a printed menu: a red title card with double gold rules and a crest of three stars, cream stationery, small corners, and gold hairlines. The joke lives in the copy, never in cartoon visuals: every formal surface carries one deadpan line in Fraunces italic ("A Academia decidiu. Não cabe recurso.").

The emotional peak is the reveal. On the award page, categories are pastel envelopes closed with a red wax seal; on the TV stage (`/awards/:slug/palco`) the host opens one envelope at a time in front of a tied-back velvet curtain, the card rises out, a medal pops and confetti falls.

Foundation code: `frontend/src/styles.css` (tokens `--ga-*` and shared primitives, each documented in a comment), `frontend/src/app/app.html|css` (the letterhead shell). Page-specific styles live in each component. The component style budget is set in `frontend/angular.json` (`anyComponentStyle`: warning at 12kB, error at 16kB), so anything shared belongs in `styles.css`, not in a page.

**Key characteristics:**
- Lobby red (`--ga-accent` #8e2622) is the main color: headings, links, primary buttons, rules on paper.
- The hotel sign (`.title-card`) opens every main page. There is no text kicker above a heading; the crest of stars opens the sign, and a deadpan line may sit below the title.
- Gold is a rule, a frame or a reward: card rules, the winner surface, the medal, the focus ring.
- Four pastel envelopes (pink, mint, mustard, blue) rotate by index on tiles, portraits and category envelopes.
- Seal red (`--ga-seal`) is the wax: tile seals, the dialog seal, the stage seal and the "Votado" rubber stamp.
- Fraunces Variable with the SOFT and WONK axes for display, Jost Variable for text, tracked uppercase caps labels.
- One breakpoint: `max-width: 560px`.

## Colors

Frontmatter values are normative and match the `:root` block of `styles.css` (tokens are `--ga-<name>`).

### Paper and ink
- **Page** (`--ga-page` #fbf3e4): body background, cream stationery. The shell header uses it too.
- **Paper** (`--ga-paper` #fffbf3): raised cards, inputs, envelope cards, the stage card.
- **Paper Deep** (`--ga-paper-deep` #f3e7d3): hover fills, bar tracks, the draft ticket, the sealed-envelope flap.
- **Line** (`--ga-line` #e6d6bb) for card borders and separators; **Line Strong** (`--ga-line-strong` #d6c19c) for input borders, dashed empties and the scrollbar thumb.
- **Ink** (`--ga-ink` #2b1a1c) body text; **Ink Soft** (`--ga-ink-soft` #5e4a4c) secondary text and caps labels.
- **Cream** (`--ga-cream` #fbf3e4): text on red and dark surfaces.

### Lobby red
- **Accent** (`--ga-accent` #8e2622): h1–h3, links, `.btn-primary`, outlines of secondary/danger buttons, the shell's double rule, the closed ticket, the plaque, vote bars, the portrait ring. **Accent Deep** (#741e1b) is its hover/pressed step.
- **Red** (`--ga-red` #a3292b): the title-card fill and the stage behind the curtain canvas. **Red Soft** (#f6d2cc): small text on red (title-card facts, stage meta line).
- **Seal** (`--ga-seal` #b5352f): wax seals, the stamp, the brand stars and the medal ribbon.

### Gold
- **Gold** (`--ga-gold` #c99a2e): card rules, winner borders and bars, the medal, the outer focus ring, the gold rules under page sections.
- **Gold Deep** (#9c7417): input hover border, the key-card perforation, medal detail.
- **Gold Ink** (`--ga-gold-ink` #7a5a10): the only gold allowed as text on paper (≥ 4.5:1).
- **Gold Tint** (#f8ecd2): winner surface wash and the share-link key card.
- **Mustard** (`--ga-mustard` #e3b24c): rules and crest stars on red, `.winner-tag` fill, `::selection`, the opened category seal, the stage focus outline. **Mustard Text** (#ebc164): gold text on dark red (the plaque label, ≥ 4.5:1 on `--ga-accent`).

### Pastel envelopes
Each tone has a fill, a flap and an ink: pink #f2c4ce / #edb7c3 / #7a3a50, mint #a8d4c2 / #9bcab6 / #285244, mustard #e3b24c / #d8a43c / #5e4211, blue #a7c4e2 / #98b8d9 / #2f4a6b. Pages rotate them by index (`is-pink|is-mint|is-mustard|is-blue` on tiles, `data-tone` on manage envelopes, `--p-bg`/`--p-ink` on portraits).

### The stage
Velvet #a8292c / deep #3a0508 / sheen #f59a8a (curtain canvas palette), sky #141a2e (painted night behind the drapes), valance #d9a63e with line #b8862a, floor #221417 (stage floor, letterbox and overlay buttons), airmail red #b5352f and blue #2f4a6b (envelope liner).

### States
Success #285244 on #a8d4c2 (mint; the "Voto salvo!" toast), error #8e2622 on #f8dcd6 (error boxes, danger hover), warning #5e4211 on #f3dca4 (defined, unused).

### Named rules
**The Wax Rule.** `--ga-seal` is the wax: seals, the "Votado" stamp, and two small accents the comp gives the same red (the letterhead's brand stars and the medal ribbon). Everything else red uses `--ga-accent` or `--ga-red`.
**The Gold-Ink Rule.** Raw `--ga-gold` and `--ga-mustard` never appear as text on paper; gold text on paper is `--ga-gold-ink` (winner names, the "Empate" label, ledger numbers, the key-card label). Gold text on red is `--ga-mustard-text`.
**The Warm Shadow Rule.** Shadows are warm ink `rgba(43, 26, 28, …)` or red `rgba(142, 38, 34, …)`, never gray.
**The Pastel Rotation Rule.** Pastels identify siblings (categories, nominees, awards), never state. State is told by tickets, tile-state text and icons.

## Typography

**Display:** Fraunces Variable (`@fontsource-variable/fraunces` full + full-italic, so the SOFT and WONK axes are available), fallback Georgia, serif. Display setting `--wonk: 'SOFT' 40, 'WONK' 1`; italic setting `--wonk-italic: 'SOFT' 100, 'WONK' 1`.
**Text:** Jost Variable (`@fontsource-variable/jost`), fallback Futura, Century Gothic, Avenir Next, sans-serif. Base 16px, line height 1.55.

### Scale (tokens)
`--text-xs` 0.75rem · `--text-sm` 0.9375rem · `--text-md` 1rem · `--text-lg` 1.1875rem · `--text-xl` 1.5rem · `--text-2xl` 2.25rem · `--text-display` clamp(2.5rem, 6.2vw, 4.25rem).

### Hierarchy
- **h1** Fraunces 700, `--text-display`, line height 1.05, −0.01em, `--ga-accent`, `text-wrap: balance`. Pages step it down: compact title card clamp(2rem, 5vw, 2.75rem); front desk clamp(2.25rem, 7vw, 2.75rem); dashboard and admin letterheads clamp(2.25rem, 5vw, 3.25rem).
- **h2** Fraunces 650, 2.25rem (ballot titles clamp(1.875rem, 4vw, 2.625rem); section titles clamp(1.625rem, 4vw, 2.25rem); manage envelope heads 1.5rem). **h3** Fraunces 600, 1.5rem.
- **Names** (tiles, nominees, roster rows, admin names): Fraunces 600 with `--wonk`; tile names 1.125rem (1rem on phones), nominee names 1.1875rem.
- **Body** Jost 400, 1rem / 1.55; paragraphs capped at 70ch.
- **Caps labels** (`.caps-label`, `.field-label`, tickets, tile states, table heads, stage corners): Jost 500–600, 0.625–0.8125rem, uppercase, tracked 0.12–0.24em (`--tracking-caps` 0.2em is the default).
- **Deadpan** (`.deadpan`): Fraunces italic 400 with `--wonk-italic`, 1.375rem / 1.35, balanced. Smaller instances: front desk 1.1875rem, title card on phones 1.1875rem, verdict and empty states 1.125–1.1875rem.
- **Numerals:** counts use `font-variant-numeric: tabular-nums` (facts line, progress, vote counts, admin numbers, stage meta and corners).

### Named rules
**The No-Kicker Rule.** No caps text above a heading. The crest (three stars) or an `.orn` ornament opens a block; a deadpan line may follow the title.
**The One-Joke Rule.** At most one deadpan line per block; it sits below the title or at the end of a section.

## Layout

- **Shell** (`app.css`): `main` max 62rem, padding 2.5rem 1.5rem 4rem (1.75rem 1rem 3rem on phones).
- **Dashboard and admin:** 62rem column under a letterhead row (title left, action right) with a 5px double accent rule.
- **Award page (vote):** full width. The hero title card is max 780px; the tile shelf and ballots are max 1000px with 28px side padding; result blocks max 640px; the sealed envelope max 460px; notices max 560px.
- **Manage page:** 50rem column. **New award:** 35rem. **Front desk (login/register):** 26rem card. **Unavailable award:** 36rem.
- **Grids:** dashboard shelf `repeat(auto-fill, minmax(13.5rem, 1fr))` gap 22px (2 columns, gap 14px on phones); vote shelf `repeat(auto-fit, minmax(170px, 1fr))` gap 22px, which becomes a horizontal scroll-snap strip of 9.5rem tiles on phones; nominees `repeat(auto-fit, minmax(200px, 1fr))` gap 18px (2 columns on phones).
- **Spacing:** `--space-1..8` = 0.25 / 0.5 / 0.75 / 1 / 1.5 / 2 / 3 / 4rem.
- **The stage** ignores the shell: it covers the viewport (`position: fixed; inset: 0; z-index: 50`) and draws a fixed 1120×630 design canvas scaled to fit, letterboxed on `--ga-floor`.
- Wide tables sit in an `overflow-x: auto` container (`.ma-table-scroll`) so the page never scrolls sideways.

## Elevation & Depth

Tokens (warm ink, never gray):
- `--shadow-paper` `0 1px 2px rgba(43,26,28,.08), 0 6px 16px rgba(43,26,28,.08)`: cards, list rows, nominee cards, manage envelopes, the admin register, the vote toast, the expand chip.
- `--shadow-lifted` `0 2px 4px rgba(43,26,28,.1), 0 14px 32px rgba(43,26,28,.16)`: front-desk card, ConfirmDialog, the account menu, the manage stage card, the admin and stage toasts, hovered and selected nominees. The title card uses the same values written out.
- `--shadow-seal` `0 1px 1px rgba(43,26,28,.2), 0 3px 6px rgba(142,38,34,.28)`: wax seals.
- `--shadow-button` `0 1px 2px rgba(43,26,28,.2), 0 6px 14px rgba(142,38,34,.22)`: `.btn-primary`.

Primitive-specific shadows: the plaque (`0 2px 4px / 0 10px 22px` at .14), envelope tiles (`0 1px 2px / 0 8px 18px` at .12; hover `0 2px 4px / 0 16px 28px` at .12/.16), portraits (3px paper ring, 5px accent ring, `0 6px 14px` at .18). Depth follows state: interactive tiles lift 4px and tilt ±1.2deg, nominee cards lift 3px and tilt ±0.7deg, pressed buttons drop 1px.

## Shapes

- **Radii:** `--radius-xs` 3px for printed signs (title card, plaque, front desk, dialog, stage-card frames); `--radius-sm` 6px for inputs, tiles, result rows; `--radius-md` 10px for paper cards; `--radius-pill` for buttons, toasts and the winner tag. Inner rules use 2px.
- **Double rules:** title card (1.5px mustard at inset 12px + 1px at 18px, 50% opacity); front desk and dialog (1.5px accent at 10px + 1px at 15px, 45%); shell and letterheads (`5px double`); the admin table head (`4px double`); the guest ledger top (`3px double` gold).
- **Tickets:** `.ticket` / `.badge` are rectangles with a 6px half-circle notch cut from each side (radial-gradient mask). The share-link key card uses 10px notches.
- **Envelopes:** a triangular flap (`clip-path: polygon(0 0, 100% 0, 50% 100%)`) with a round seal on its tip.
- **Portraits:** ovals (84×106px, 64×80 on phones; 44×56 on the manage page; 40×50 in vote results).
- **Icons:** CSS masks (`.ga-icon` + `.ga-star|.ga-check|.ga-lock`) that take `currentColor`, or small inline SVG. No emoji or glyph icons.

## Components

### Letterhead shell (`app.html|css`)
A three-column grid (max 72rem, padding 16px 28px 14px) on `--ga-page` over a 5px double accent rule. Left: the "Meus Awards" caps link (0.8125rem, 0.18em; `is-active` and hover draw a 1px underline; `aria-current="page"` when active), shown only when signed in. Center: the brand, "Group Awards" in Fraunces 600 1.5rem between two 11px stars. Right: the **avatar**, a 36px accent circle with up to two initials ("Daniel Alves" → "DA", "Ana" → "AN"), `aria-label="Conta de {nome}"`, opening a native `popover` **account menu**: a paper card fixed at top 64px / right 16px, min 12rem, `--shadow-lifted`, with the display name as a caps label, "Administração" (global admins only) and "Sair". Signed out, only the brand shows. On phones the brand stars hide and the name drops to 1.0625rem.

### Title card (`.title-card`, `.title-card--compact`)
The hotel sign: `--ga-red` fill, cream text, centered, max 780px, padding 52px 56px 46px, double mustard rules. Contents in order: `.crest` (three mustard stars, the middle one 20px, the others 13px), `h1` in cream, optional `.facts` (0.8125rem caps in red-soft, tabular: "4 categorias · 12 indicados") and optional `.deadpan` (max 34ch). `--compact` is max 560px with padding 36px 40px 32px (forms, manage, unavailable). Phones: padding 40px 26px 34px, facts 0.6875rem.

### Ornament and deadpan
`.orn` is line · star · line (72px × 1px rules, 14px star, accent); it opens each ballot and the guest register. `.deadpan` is the Fraunces italic line described under Typography.

### Plaque (`.plaque`)
"Aviso da gerência": an accent-red notice, max 460px, with an inner cream hairline at inset 5px; `b` label in 0.6875rem mustard-text caps (0.24em), `p` in Fraunces italic 1.0625rem. Used at the foot of the award page.

### Tickets and badges (`.ticket`, `.badge[data-status]`)
Notched stubs, 0.75rem 600 caps. `draft` ink-soft on paper-deep, `open` mint-ink on mint, `closed` cream on accent. On dashboard tiles the ticket sits on paper in the tile's ink (open in mint ink; closed stays cream on accent). Admin adds compact `banned` (cream on accent), `admin` (mustard-ink on mustard) and `active` (mint-ink on mint).

### Rubber stamp (`.stamp`, `.is-stamped`)
"Votado" in 0.8125rem 600 caps, `--ga-seal`, 2px border plus an inset double line, rotated −12deg in the top-right of a nominee card, `mix-blend-mode: multiply`, 90% opacity when stamped. Hidden (opacity 0) until the nominee is the current selection.

### Envelope tile (`.env-tile`)
A pastel envelope (min height 188px, flap 84px; 170px / 70px on phones) with `.tile-seal` (34px seal-red disc with a 16px star) on the flap tip, `.tile-name` (Fraunces 600, `--ga-tile-ink` #2e2340) and `.tile-state` (0.6875rem caps in the tone's ink, optional 12px icon). `a.env-tile` and `button.env-tile` tilt on hover; `.is-current` adds a 2px accent ring at 5px offset, drawn as a `box-shadow` so the gold focus ring can replace it while the tile has keyboard focus (`.env-tile:focus-visible`).

### Portrait (`.portrait`)
Oval cameo with a photo (`object-fit: cover`) or an initial in Fraunces 600 2.25rem; colors from `--p-bg` / `--p-ink`. The vote page's initial skips leading quotes and an article ("O", "A", "Os", "As", "Um", "Uma").

### Buttons (`.btn`)
Pills, Jost 600 `--text-sm`, 0.04em tracking, padding 0.8rem 1.4rem 0.75rem, 1.5px border.
- `.btn-primary`: accent fill, cream text, `--shadow-button`; hover accent-deep.
- `.btn-secondary`: paper fill with accent outline and text; hover paper-deep.
- `.btn-ghost`: transparent, accent text; hover 7% accent wash.
- `.btn-danger`: transparent with a **dashed** accent outline so it never reads as the main action; hover `--ga-error-bg`.
- `.btn-sm`: `--text-xs`, padding 0.45rem 0.8rem 0.4rem (40px min height on manage-page phones).
- Pressed `translateY(1px)`; disabled 55% opacity, `not-allowed`. Busy buttons swap their label ("Entrando…", "Criando…").

### Inputs (`.input`, `.select`, `.textarea`, `.field-label`, `.field-error`)
Paper fill, 1px line-strong border, 6px radius, padding 0.65rem 0.85rem, accent caret. Hover border gold-deep; focus border accent plus a 3px `rgba(201,154,46,.3)` glow. Textarea min 6rem, vertical resize. `.field-label` is a 0.75rem caps label in ink-soft; `.field-error` is `--text-sm` in `--ga-error`.

### Cards and lists
`.card`: paper, 1px line, 10px radius, `--shadow-paper`, 1.5rem padding. `.list > li`: the same as separate rows, 0.75rem apart.

### Empty and loading
`.empty-state`: dashed line-strong border, paper, centered. The dashboard version is a blank sealed envelope: a 34px seal, the caps label "O envelope está vazio" and the deadpan "Você ainda não criou nenhum award.". `.loading-state`: a 1.6rem spinner (3px paper-deep ring, accent top, 900ms linear) over "Carregando…".

### Front-desk card (`.envelope-card`, login and register)
A cream registration card, max 26rem, padding 3.25rem 2.5rem 2.25rem, double accent rules, `--shadow-lifted`, settles in on load. Inside (`desk-styles.ts`): a crest of three gold stars, the h1, a deadpan line ("A recepção funciona 24 horas." / "Preencha a ficha. A gerência agradece."), the form (full-width primary button), the `.error` line (always reserves 1.4em and fades in, `aria-live="polite"`) and the `.switch-line` ("Não tem conta? Criar conta").

### Winner kit (`.winner-gold`, `.winner-tag`)
`.winner-gold` washes paper into gold-tint with a gold border and an inner gold rule (`inset 0 0 0 4px paper, inset 0 0 0 5px gold`). `.winner-tag` is a mustard pill with ink caps text and a star: "Vencedor(es)". Winner names are Fraunces in `--ga-gold-ink`; winner bars are gold.

### Airmail liner and seal crack
`.envelope-liner` paints the airmail stripe (135deg, 9px bands of red, cream, blue, cream); `--throat` is a 0.5rem strip, `--interior` fills the container once a parent has `.envelope-opened`. `.seal-crack` is a 3px broken accent/seal strip across the top of a revealed manage envelope. The stage flap's back uses the same stripe as an SVG pattern.

### Dashboard
Letterhead "Meus Awards" + "Criar award". The shelf of owned awards: tiles in rotating pastels (min height 15rem) with the status ticket and two 2.25rem pills, "Gerenciar" (ghost, ink) and "Ver" (secondary). "Awards que você votou" (h2 over a 1px gold rule) repeats the shelf with only "Ver" and the line "{voted} de {total} categorias votadas". Dashboard tiles lift 3px on hover without tilting.

### Award page (vote)
Hero title card with facts ("{c} categorias · {n} indicados", singular forms) and the description or the default deadpan. Below it a status row: the ticket plus "Você votou em **{voted}** de {total}" (open, signed in) or "aguardando revelação dos resultados" (closed, nothing revealed; `role="status"` with an sr-only "Votação encerrada — " prefix). Signed out, a framed notice offers "Entrar" and "Criar conta".

The **tile shelf** (`nav aria-label="Categorias"`) has one tile per category. Tile states: open = "Votado" (with check) / "Votando agora" / "Falta votar"; closed = "Revelado" / "Lacrado". The tile of the ballot in view is `is-current` (IntersectionObserver, root margin −30% / −60%); clicking a tile scrolls to its ballot and focuses its radio.

Each **ballot** opens with `.orn` and the category name, then the hint "Escolha um indicado. Dá para trocar até a votação fechar." and the mint "Voto registrado" tag. Nominee cards are paper cards in a `radiogroup`, each a label with a hidden radio, portrait, name, optional description and the stamp. Selected: accent border plus a 1px accent ring and `--shadow-lifted`. Photos carry a 26px round **expand chip** (paper, accent arrows, hit area extended 7px on every side) labeled "Ver imagem em tela cheia"; its click calls `preventDefault` and `stopPropagation`, so it never votes.

The **"Voto salvo!" toast** is a mint pill fixed at top 5rem / right 16px with a check icon, `pointer-events: none`, shown for 2s (a new vote restarts the timer); the `role="status"` element stays mounted and only its text changes. Vote errors show in an in-flow error box (`role="alert"`).

Closed and sealed: a paper envelope with a paper-deep flap, a 46px seal and the caps line "Aguardando revelação dos resultados". Revealed: the winner block ("Vencedor(es)" + names) or the dashed italic "Sem votos nesta categoria", then one row per nominee (40×50 portrait when there is a photo, name, "{n} voto(s)", 8px bar relative to the leader), then the deadpan verdict "A Academia decidiu. Não cabe recurso." in accent. While open the page ends with the lock line "Ninguém vê em quem você votou. Nem o anfitrião."; it always ends with the plaque "Aviso da gerência / É proibido espiar os envelopes. Multa: um brigadeiro.".

A Draft award opened from the same link renders the manage page (structure editor) instead.

### Manage page (owner console)
- Compact title card with facts and deadpan, then a centered status column: ticket and the owner action ("Abrir votação" primary, "Fechar votação" secondary). Non-owners on a Draft see "Você pode criar e editar categorias e indicados.".
- **Stage card** (Closed, owner/admin): paper with an inner 1.5px gold rule, `--shadow-lifted`; a large primary link "Abrir o palco" with a star (1rem, padding 1rem 2rem 0.95rem) to `/awards/:slug/palco`, the deadpan hint "Revele na TV, um envelope por vez." and, while something is sealed, "Revele as categorias abaixo para mostrar os vencedores.".
- **Key card** (`.ma-key`): a gold-tint notched ticket with the caps label ("Link para colaborar" in Draft, "Link de votação" after) behind a dashed gold-deep perforation, the URL, and "Copiar" → "Copiado!" (2s, mirrored in an sr-only polite region).
- **Category envelopes** (`.ma-env`): paper cards with a 20px pastel strip, a 34px flap and a 26px seal (mustard once opened), `.seal-crack` when revealed, and a head (h2 1.5rem over a gold rule) with "Revelado" or Draft actions "Editar" / "Excluir". Rosters list portrait (44×56), name, description and Draft actions ("Enviar foto" label over a hidden file input, "Editar", "Excluir"). Draft envelopes end with the inline "Adicionar indicado" form; sealed Closed envelopes end with "Lacrado" + "Revelar". Revealed envelopes show rows with 4px bars, `winner-gold` rows with the winner tag, the caps "Empate" in gold-ink on ties, or "Sem votos nesta categoria".
- **Blank envelope**: the dashed "Adicionar categoria" form.
- **Guest register** ("Quem votou", owner/admin, after Draft): `.orn`, then an ordered ledger with a 3px double gold top rule: two-digit numbers in gold-ink, names in Fraunces italic, dotted leaders, and "{n} categoria(s)". Empty: "Ninguém votou ainda".

### New award
Compact title card "Novo award" with a paper form card tucked 6px under it. Fields: "Título", "Descrição", "Link (slug)" with an "opcional" mark, placeholder "ex.: oscar-da-familia" and a live hint ("Link final: /awards/…" in an accent code chip, or "Deixe em branco para gerar a partir do título. Não pode ser alterado depois."). Actions over a gold rule: "Criar award" (primary, fills the row) and "Cancelar" (ghost); they stack on phones.

### Admin
Letterhead "Administração", h2 "Usuários", and the hotel register: a ruled table (min width 56rem) in a scroll container. Columns "E-mail", "Nome" (Fraunces), "Status" (tickets), "Awards" and "Cadastro" (right-aligned tabular; `toLocaleDateString('pt-BR')`, "—" if invalid), "Ações" ("Banir" danger or "Desbanir" secondary, "Resetar senha", "Promover a admin" / "Remover admin" ghost; all `btn-sm`). Heads are accent caps over a 4px double rule; rows hover paper-deep. Errors float in a fixed accent toast at the top right (`role="alert"`).

### ConfirmDialog (`shared/confirm-dialog.ts`)
`ConfirmDialog.open(injector, message): Promise<boolean>`, used for opening, closing, revealing and deleting. A floor-colored backdrop at 55% (z-index 100) and a notice card (max 28rem, double accent rules, `--shadow-lifted`) with a 2.75rem seal over its top edge, the message (`--text-lg`, max 34ch) and "Cancelar" (ghost) / "Confirmar" (primary), both min 8.5rem × 2.75rem, stacked full-width on phones. `role="alertdialog"`, `aria-modal`, `aria-label` = message. Initial focus lands on "Cancelar" so a stray Enter never confirms; Tab cycles between the two buttons; Esc and a backdrop click resolve `false`. It destroys itself on every exit.

### Image viewer (`shared/image-viewer.ts`)
A native `<dialog>` opened with `showModal()`, covering the viewport in floor at 92%, the photo centered with `object-fit: contain` and a 6px paper frame, and a cream "Fechar" pill (min 44px) top right. Closes on Esc, "Fechar" or a click on the dark area; locks page scroll; focus goes to "Fechar" on open and back to the expand chip on close.

### The stage (`pages/stage/`, `shared/curtain.ts`)
The TV reveal at `/awards/:slug/palco`. All sizes below are design units of the 1120×630 canvas; the page scales it to `min(vw/1120, vh/630)`.

- **Curtain canvas:** `drawCurtain()` paints velvet drapes pulled to the sides with gold rope tie-backs and tassels over a painted night sky (`--ga-sky`) with a spotlight and mustard stars. It builds a height map and lights the cloth as fabric: two side lights, dark creases, a velvet sheen (strength 0.42), warm light from the footlights and a fine grain. Colors are read from the `--ga-velvet*`, `--ga-sky` and `--ga-mustard` tokens. The backing store is sized to displayed width × devicePixelRatio (max 2560px), redrawn 150ms after a resize.
- **Set dressing:** a 52px scalloped valance (SVG pattern of 56px gold scallops with a cream dot and a 4px line), six footlight caps (34×11) at x = 120, 280, 440, 680, 840, 1000, and a 72px floor with a 3px valance-colored top edge.
- **Header:** the category name (Fraunces 700 54px, cream, single line with ellipsis, top 92) and the meta line "{n} indicados" (13px caps, red-soft, top 166).
- **Envelope** (400×250 at 360,236, perspective 1400px): the airmail-striped back (inset 2px from the sides and bottom so it never peeks past the pocket), the paper card (356×232, inner gold rule at 7px), the cream front pocket, the 150px flap (cream front, airmail back) and the 84px seal (seal red, two cream rings, a star and "NÃO ABRA ANTES DA HORA ·" set on a circular path).
- **Card:** the category name as a caps label; a 30×38 medal (gold disc, red ribbons) unless nobody voted; "Empate" (gold-ink caps) on ties; the winner name(s) in Fraunces 700 accent, one per line, sized 29px for one name, 24 for two, 20 for three, 17 for four, and capped at 22px past 24 characters and 18px past 34; from five winners the names run on one after another, separated by a gold-deep middle dot ("Ana · Bia · Caio", the dot held to the name before it with a non-breaking space), wrapping between any words at line-height 1.15, sized by the whole run: 20px, 17 past 80 characters, 15 past 130; "Sem votos nesta categoria" at 25px italic ink-soft; and the byline "{v} de {total} votos" or "{v} votos cada" (14px, tabular). The card is `aria-hidden` until the envelope is open.
- **Card with photos** (only when every winner has a photo, at most 4 winners; otherwise the text-only card above): `.card-photo` is a paper frame (4px padding, 1px gold border, tilted -2°, cover-cropped at 50% 30%) with the medal pinned past its bottom-right corner (tilted 8° with `rotate`, so the pop's `transform` keeps it). One winner: a 104×130 frame and 34×43 medal, with the name (26px, 22 past 24 characters, 18 past 34) and byline left-aligned beside it. A tie: "Empate", then a row of 62×76 frames (56×70 for four), alternately tilted, each with a 24×30 medal and its name below (19px for two, 16 for three, 15 for four, two lines at most), and the byline under the row. The photos are decoded (at most 1.5s) before the drumroll; a tie fires the confetti once from the card and pops every medal.
- **Caption** (top 506, Fraunces italic 24px cream): "Nem o anfitrião sabe o que tem aqui dentro." while sealed, "A Academia decidiu. Não cabe recurso." when open.
- **Corners** (bottom 27, 12px caps): "Envelope {i} de {n}" on the left, the award title on the right.
- **Controls** (bottom 14, a 1fr auto 1fr grid): "Fechar e ver de novo" (underlined text button) on the left once open; in the middle the 36px round arrows "Envelope anterior" / "Próximo envelope" (icon buttons with `aria-label`, `aria-disabled` at the ends) around the cream pill. The pill reads "Abrir o envelope" while sealed, "Próximo envelope" once open, and "Encerrar a cerimônia" on the last envelope (back to `/awards/:slug`). While a confirm, a request or the animation runs it is `aria-disabled` with `.is-busy` (75% opacity, progress cursor). Stage controls use a 2px mustard focus outline at 3px offset.
- **Compact layout:** when the scale would drop below 0.62 the controls leave the canvas for a bar underneath (132px reserved), stacked, with 44px pill and arrows and a 40px "Fechar e ver de novo".
- **Overlay:** top right, fixed: "Tela cheia" / "Sair da tela cheia" (only when `document.fullscreenEnabled`; it fullscreens the whole document) and "Sair do palco" (back to the manage page), 40px floor-colored pills. After 2.5s without mouse or pointer activity the cursor hides and the overlay fades, unless it holds focus. Leaving the page exits fullscreen.
- **Keyboard:** ← / → move between envelopes (ignored in form fields); Space / Enter press the pill when focus is not on a control, and auto-repeat is ignored. Keys with Alt, Ctrl or Meta, and all keys while a ConfirmDialog is open, are left alone.
- **Not closed:** for a Draft or Open award the stage shows the award title and the caption "Os envelopes só abrem depois que a votação fecha.", with no envelope or controls.
- **Feedback:** an sr-only polite live region announces "Vencedor: {nome}, com {v} de {total} votos.", "Empate: {a}, {b} e {c}, com {v} votos cada." or "Sem votos nesta categoria."; a failed reveal or results fetch shows the paper toast "Não foi possível abrir o envelope. Tente de novo." (fixed top center, `role="alert"`, 4s).

## Motion

Easings: `--ease-settle` cubic-bezier(0.22, 1, 0.36, 1) for arrivals, `--ease-tension` cubic-bezier(0.6, 0, 0.2, 1) for mechanical snaps, `--ease-stamp` cubic-bezier(0.2, 1.5, 0.4, 1) for the stamp only. Durations: `--dur-fast` 150ms, `--dur-base` 280ms, `--dur-slow` 450ms.

- **The stamp:** `stamp-land`, 300ms `--ease-stamp`, from scale 1.9 and opacity 0 to scale 1 at 0.9, keeping the −12deg rotation.
- **Paper reveal grammar** (award and manage pages): `.seal-crack` snaps in (scaleX 0.3 → 1.04 → 1, 420ms tension); `.reveal-unfold` lifts the results open (perspective(800px) rotateX(−14deg) translateY(14px) scale(.97) → none, 640ms settle after 120ms); `.reveal-row` rows rise 10px (480ms, delay 420ms + index × 90ms); `.reveal-gold` rises 8px (560ms, delay 520ms + index × 90ms). The award page plays it whenever results render; the manage page plays it on the category just revealed.
- **The stage sequence** (Web Animations, about 2.7s; each step is dropped if the host moves on):
  1. Drumroll: the envelope wiggles (−2.2° → 2° → −1.4° → 0.8° → 0), 640ms ease-in-out.
  2. The seal pops (scale 1.16 at 35%, then up 34px, scale 0.45, 26°, fading), 360ms settle; at the same time the title fades up 10px (320ms) and the meta line and caption fade out (240ms).
  3. After 150ms the flap swings to 90° (240ms, cubic-bezier(.55,0,.8,.2)), tucks behind the card and finishes at 180° (320ms, cubic-bezier(.16,1,.3,1)).
  4. The card rises 182px (760ms, cubic-bezier(.16,1,.3,1)).
  5. The medal pops (scale 0 / −30° → 1.2 / 6° → 1, 440ms) and confetti fires from it; after 180ms the verdict fades up 6px (380ms).
  Opening an envelope that was revealed before replays the same sequence without a confirm. The reveal confirm itself appears only for the first reveal of the award. Navigating to a revealed envelope shows it open at once.
- **Confetti** (`shared/confetti-burst.ts`, canvas-confetti): 110 squares and circles from the anchor's center, 34px below its top; spread 65, start velocity 35, gravity 0.9, decay 0.9, 320 ticks, scalar 1.6, drift 0.5; colors from the pink, mint, mustard, blue, seal, cream, gold and paper tokens. Skipped under reduced motion or in a hidden tab. Fired from the manage envelope on reveal and from the stage medal.
- **Entrances and hovers:** front desk rises 14px (450ms); the dialog backdrop fades (280ms) and the card settles from −10px / 0.98 (450ms); the image viewer fades (280ms); toasts slide 6–8px; tiles lift and tilt (450ms settle); nominee cards lift and tilt (400ms).
- **Reduced motion:** `styles.css` sets `animation: none !important` on the front desk, seal crack, stamp and reveal primitives, removes tile transitions, and collapses every other animation and transition to 0.01ms. Pages add their own reduce blocks (dashboard tiles, admin toast, dialog, viewer, stage controls). The stage skips the sequence and confetti and shows the open card at once; tile clicks scroll without smoothing.

**The Settle Rule.** Arrivals settle, snaps use tension, and only the stamp and the medal overshoot.

## Accessibility

- **Focus:** one global `:focus-visible` ring, `0 0 0 2px var(--ga-page), 0 0 0 4px var(--ga-gold)`. Nominee cards carry it through `:has(.va-radio:focus-visible)`, the upload label through `:has(:focus-visible)`, round buttons keep a round ring. Dark surfaces adapt: the image viewer uses a floor-colored inner ring, stage controls a mustard outline.
- **Contrast:** text on paper is ink, ink-soft, accent or gold-ink; gold text on red is mustard-text; small text on red is red-soft or cream.
- **Live regions:** "Voto salvo!" `role="status"` (always mounted); vote, manage, admin and stage errors `role="alert"`; the closed-award status line `role="status"`; form errors and "Copiado!" `aria-live="polite"`; stage announcements in a polite sr-only region.
- **Semantics:** `nav aria-label="Principal"` and `nav aria-label="Categorias"` (tiles carry `aria-controls`); nominees in a `radiogroup` labeled by the ballot title; the file input `aria-label="Foto (opcional)"`; photos use the nominee's name as alt; decorative seals, crests, ornaments, flaps and the curtain are `aria-hidden`; stage arrows use `aria-label` and `aria-disabled`, so they stay focusable at the ends.
- **Dialogs:** ConfirmDialog traps Tab, starts on "Cancelar" and cancels on Esc/backdrop; the image viewer is a native modal dialog.
- **Targets:** phone rules raise small controls to 40–44px (dialog buttons, manage `btn-sm`, admin actions, dashboard tile buttons, stage compact controls, the expand chip's hit area).
- **Reduced motion:** see Motion.

## Content & Voice

All UI text is pt-BR and comes from the canonical table in `specs/06-ui-requirements.md`, used verbatim. The voice is a grand hotel's management: formal, brief and completely straight-faced about trivial things. The joke is the gap between the gravity of the tone and the subject.

- **One deadpan line per block**, in Fraunces italic, below the title or at the end: "Uma cerimônia muito séria para assuntos que não são.", "A recepção funciona 24 horas.", "Preencha a ficha. A gerência agradece.", "Revele na TV, um envelope por vez.", "Nem o anfitrião sabe o que tem aqui dentro.", "A Academia decidiu. Não cabe recurso.".
- **Rules from the management**, never warnings: "É proibido espiar os envelopes. Multa: um brigadeiro.", "Ninguém vê em quem você votou. Nem o anfitrião.", "NÃO ABRA ANTES DA HORA".
- **Instructions stay plain** and useful: "Escolha um indicado. Dá para trocar até a votação fechar.", "Os envelopes só abrem depois que a votação fecha.". Confirmations of irreversible actions are literal, without jokes.
- **Counts agree in number:** "1 categoria", "1 indicado", "1 voto", "{v} votos cada".
- No exclamation marks except the canonical "Voto salvo!" and "Copiado!". No emoji. No text kickers above titles.

## Do's and Don'ts

### Do
- **Do** open main pages with the hotel sign (`.title-card`) or a letterhead, and let a deadpan line follow the title.
- **Do** build from the primitives in `styles.css` (title card, plaque, ticket, stamp, tile, portrait, winner kit) and promote anything a second page needs there, which also keeps component styles under the 12kB budget.
- **Do** rotate the four pastels by index for siblings and tell state with tickets, tile states and icons.
- **Do** route opening, closing, revealing and deleting through `ConfirmDialog.open`.
- **Do** use tabular numerals for every count and agree singular and plural.
- **Do** float transient feedback in a fixed toast that never moves the layout.
- **Do** add every new animation to a `prefers-reduced-motion` block.

### Don't
- **Don't** put caps kickers above headings ("A cerimônia", "Cerimônia privada", "Nova correspondência" are gone on purpose).
- **Don't** use `--ga-seal` outside seals and the stamp, or raw gold/mustard as text on paper.
- **Don't** use gray shadows, hard offset shadows, glass or blur, gradient text, or colored side borders thicker than 1px.
- **Don't** use emoji or unicode glyphs as icons; use `.ga-icon` masks or inline SVG.
- **Don't** round printed signs beyond 3px or square off buttons; signs are 3px, cards 10px, buttons pills.
- **Don't** joke in destructive confirmations or error messages.
- **Don't** improvise UI strings outside `specs/06-ui-requirements.md`.
