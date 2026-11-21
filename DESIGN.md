---
name: Group Awards
description: A pt-BR awards platform styled as a paper ceremony — sealed envelopes, wax seals, and gold-foil winners.
colors:
  paper: "#f4efe6"
  paper-raised: "#fbf8f1"
  paper-deep: "#ece5d8"
  paper-line: "#ddd5c4"
  paper-line-strong: "#c9c2b2"
  paper-line-faint: "#e3dccb"
  seal-porcelain: "#e6ddd0"
  navy: "#1b2440"
  navy-soft: "#2a3557"
  navy-line: "#343f63"
  crimson: "#b3202c"
  crimson-lift: "#cf4650"
  crimson-deep: "#8f1a24"
  gold: "#c9a227"
  gold-soft: "#d9b64d"
  gold-deep: "#a5851d"
  gold-ink: "#756011"
  gold-tint: "#f7efdb"
  ink: "#23283b"
  ink-soft: "#5a5f73"
  ink-faint: "#666980"
  state-success: "#2f6b3a"
  state-success-bg: "#e4edda"
  state-warning: "#8a6d1a"
  state-warning-bg: "#f4ead0"
  state-error: "#b3202c"
  state-error-bg: "#f5dedd"
typography:
  display:
    fontFamily: "Abril Fatface, Bricolage Grotesque Variable, serif"
    fontSize: "2.75rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Abril Fatface, Bricolage Grotesque Variable, serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.01em"
  title:
    fontFamily: "Abril Fatface, Bricolage Grotesque Variable, serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "0.01em"
  body:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.55
  label:
    fontFamily: "Bricolage Grotesque Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.55
    letterSpacing: "0.14em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "14px"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.5rem"
  6: "2rem"
  7: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.crimson}"
    textColor: "{colors.paper-raised}"
    rounded: "999px"
    padding: "0.7rem 1.25rem"
  button-secondary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper-raised}"
    rounded: "999px"
    padding: "0.7rem 1.25rem"
  button-danger:
    backgroundColor: "transparent"
    textColor: "{colors.crimson}"
    rounded: "999px"
    padding: "0.7rem 1.25rem"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.navy}"
    rounded: "999px"
    padding: "0.7rem 1.25rem"
  card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  input:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.6rem 0.85rem"
---

# Design System: Group Awards

## Overview

**Creative North Star: "O Envelope"**

Group Awards is a private awards ceremony conducted entirely through paper. Every surface is a physical object from that ceremony: awards are sealed envelopes in a shelf, categories are envelopes with a pressed wax seal, a revealed result is an envelope whose seal has cracked open to show a navy-patterned liner, and the winner rises in gold foil. The design world holds one metaphor and never mixes registers — there is no glassmorphism, no SaaS dashboard chrome, no neon.

The palette is stationery stock: warm paper off-whites (with a faint woven-paper texture rendered as two repeating hairline gradients on the body), navy liner ink, wax-seal crimson, and foil gold. Crimson is the only color allowed to carry a physical "seal" treatment (radial gradients and a crimson-tinted shadow); gold appears only as reward — winner emphasis, focus rings, share-link borders, active envelope seals. Depth is modeled as paper softness: small offset-and-blur shadows in navy ink at very low opacity, never gray drop shadows.

Density is airy. Content lives in narrow single-column stages (max 46rem; forms 24–30rem) with generous vertical padding. Motion is tactile and always settles exponentially (`--ease-settle`, `cubic-bezier(0.22, 1, 0.36, 1)`); tension easings (`--ease-tension`) are reserved for seals cracking and button presses.

**Key Characteristics:**
- Paper-textured light surfaces on warm off-white; everything reads as printed stationery.
- Wax-seal crimson as the single physical/accent material; pill-shaped buttons.
- Navy liner pattern and torn crimson seal crack as the signature "opened envelope" state.
- Gold reserved for reward and reveal; `--color-gold-ink` is the text-grade gold (≥4.5:1 on paper).
- Letterpress caps labels (`.caps-label`) as kickers and field labels throughout.
- Reveal motion grammar: seal crack → unfold → staggered row rise → gold winner.

## Colors

The palette is a four-material kit — paper, navy liner, crimson wax, gold foil — plus text inks and semantic state tints. Frontmatter values above are normative.

### Primary
- **Wax-Seal Crimson** (`--color-crimson`, #b3202c): the accent material. Primary buttons, votes/selection, links, the brand seal, `caret-color` on inputs. `--color-crimson-lift` (#cf4650) and `--color-crimson-deep` (#8f1a24) exist only as radial-gradient stops inside seal treatments and darker hover; do not use them as flat fills.
- **Foil Gold** (`--color-gold`, #c9a227): reward and confirmation exclusively — winner surfaces, `.winner-tag`, bars for winners, focus ring for the reveal state pauses, focus ring outer stroke, share-link border, open status seal. `--color-gold-soft` / `--color-gold-deep` are gradient ends; `--color-gold-ink` (#756011) is the only gold allowed as text on paper; `--color-gold-tint` (#f7efdb) is the winner surface wash.

### Secondary
- **Navy Liner** (`--color-navy`, #1b2440): the shell header band, liner pattern, secondary buttons, closed-status badge, category names, vote-bar fills, scrollbar. `--color-navy-soft` (#2a3557) is the hover step; `--color-navy-line` (#343f63) is the pattern stroke and thin-line role on paper.

### Neutral
- **Paper** (`--color-paper`, #f4efe6): page background.
- **Paper Raised** (`--color-paper-raised`, #fbf8f1): every card, envelope, table, and input.
- **Paper Deep** (`--color-paper-deep`, #ece5d8): hover fills, draft badges, bar tracks, checkbox borders, spinner track.
- **Paper Lines** (`--color-paper-line` #ddd5c4 / `-strong` #c9c2b2 / `-faint` #e3dccb): card borders, input strokes, dashed separators, empty-state dashes.

### Ink & Text on Paper
- **Ink** (`--ink`, #23283b): body text. **Ink Soft** (`--ink-soft`, #5a5f73): secondary text, caps labels, descriptions. **Ink Faint** (`--ink-faint`, #666980): empty-state kickers, unselected radio rings.

### Semantic States
- **Success** #2f6b3a on #e4edda (open badge, "Voto salvo!" toast); **Warning** #8a6d1a on #f4ead0 (reserved; currently unused in markup); **Error** = crimson #b3202c on #f5dedd (error banners, banned badges, delete actions).

### Named Rules
**The One Wax Rule.** Crimson is the only wax. Seal-shaped treatments (radial gradients + `--shadow-seal`) appear only in crimson — on the brand mark, category seals, confirm-dialog seal, and envelope closures; open awards substitute gold foil for the same shape.
**The Gold Is Reward Rule.** Gold never decorates ordinary chrome. If an element is gold, it is a winner, a focus ring, an open seal, or the share link — nothing else.
**The Gold-Ink Rule.** Raw `--color-gold` (#c9a227) is never used as text on paper; text uses `--color-gold-ink` (#756011), which clears 4.5:1.

## Typography

**Display Font:** Abril Fatface (400 only), fallback `Bricolage Grotesque Variable`, serif
**Body Font:** Bricolage Grotesque Variable, fallback system-ui, sans-serif
**Label:** Bricolage Grotesque Variable, 600, uppercase, tracked

**Character:** A fat-faced Didone display set against a warm, slightly quirky grotesque — invitations set by a print shop, filled in by hand. Display is used at weight 400 only; the face supplies the weight.

### Hierarchy
- **Display** (400, `--text-display` 2.75rem / 1.15): page h1 — award titles on vote and manage pages. Narrower cards ("Entrar", "Criar conta", "Novo award") step h1 down to 2rem.
- **Headline** (400, `--text-2xl` 2rem): h2 at card level is 1.5rem (`--text-xl`); header-row h1 in cards is 2rem.
- **Body** (400, 1rem / 1.55): paragraphs capped at 70ch (52ch for vote-page descriptions).
- **Label / caps-label** (600, `--text-xs` 0.8125rem, +0.14em tracking, uppercase): kickers ("A cerimônia", "Cerimônia privada", "Nova correspondência"), field labels, badges, tags. `--ink-soft` on paper; crimson or gold-ink when it carries meaning.

### Named Rules
**The Kicker Rule.** Every title block opens with a `.caps-label` kicker above the display heading — never below, never beside.

## Layout

Single centered column, narrow like a piece of correspondence:

- Page container (shell): `max-width: 62rem`, `padding: 2rem 1.5rem 4rem`, centered.
- Working pages (dashboard, vote, manage, admin): inner stage `max-width: 46rem`, padded `--space-7  --space-5`.
- Form cards (`.envelope-card`, `.form-card`): 24rem / 30rem, centered with ~4rem top margin.
- Spacing scale: `--space-1..7` (0.25/0.5/0.75/1/1.5/2/3rem). Vertical rhythm favors `--space-5`–`--space-7` between blocks.
- Shell header: navy band, `1rem 2rem` padding, bottom border 3px solid gold; brand (animated wax seal + display-type name) left, nav right. Below 40rem the header compact pads and `.user-name` hides.
- Dashboard header row and envelope rows stack/wrap below 34rem; header-row button centers full-width.
- Admin table sits in an `.ma-table-scroll` overflow-x container so wide tables never force horizontal page scroll.

## Elevation & Depth

Paper-soft, structural: every card rests with a two-layer navy-tinted shadow at low opacity; nothing floats on gray.

- **`--shadow-paper`** (`0 1px 2px rgba(27,36,64,.08), 0 4px 14px rgba(27,36,64,.1)`): resting state for cards, envelopes, tables, list rows.
- **`--shadow-lifted`** (`0 2px 4px rgba(27,36,64,.1), 0 10px 28px rgba(27,36,64,.16)`): auth/form cards, confirm dialog, dashboard envelope hover.
- **`--shadow-seal`** (`0 1px 2px rgba(27,36,64,.12), 0 6px 16px rgba(179,32,44,.25)`): crimson cast under wax seals and primary buttons; the open/gold variant swaps the crimson cast for `rgba(201,162,39,.3)`.

**The Hover-Lift Rule.** Depth responds to state, not decoration: envelopes lift (`translateY(-2px)` + `--shadow-lifted`) on hover; pressed buttons drop `translateY(1px) scale(0.99)`.

## Shapes

Paper edges with two signatures:

- Radius scale 4/8/14px (`--radius-sm/md/lg`); cards and envelopes 14px, inputs and small surfaces 8px.
- Buttons and badges are full pills (999px) — stamps and seals, not rectangles.
- **Deckled bottom edge:** vote-page category envelopes clip their bottom edge into a torn-paper zigzag (`clip-path` polygon, 18px bottom-right radius) — the only use of clip-path on the envelope silhouette.
- **Envelope flap:** dashboard rows carry a folded paper flap over the navy liner (clip-path triangle fold, 1.5rem tall).
- Dashed paper-line borders separate headers inside category cards; empty states use dashed `.empty-state` borders.
- Wax seals are circles 1.4–2.75rem with an inset light ring (`::after` at 18% inset, 1.5px `rgba(244,239,230,.5)` border).

## Components

### Buttons
- **Shape:** pill (999px); `.btn` base = inline-flex, `--text-sm` 600, `0.7rem 1.25rem` padding.
- **Primary:** crimson fill, paper-raised text, `--shadow-seal`; hover darkens to crimson-deep.
- **Secondary:** navy fill, paper-raised text; hover navy-soft — used for "Ver", "Fechar votação", secondary confirmations.
- **Ghost:** transparent, navy text; hover paper-deep fill — low-stakes actions, table actions, "Sair".
- **Danger:** transparent with crimson border/text; hover `--state-error-bg` fill — destructive actions.
- **State:** pressed = `translateY(1px) scale(0.99)`; disabled = 0.55 opacity; compact variant (admin actions) at `0.25rem 0.6rem`, `--text-xs`.

### Inputs / Fields
- `.input` / `.select` / `.textarea`: paper-raised fill, 1px `--color-paper-line-strong` border, 8px radius, `0.6rem 0.85rem`; crimson caret; hover border navy-line.
- **Focus:** border gold-deep + 3px `rgba(201,162,39,.25)` glow — the field "catches light".
- Labels: `.field-label` (600, `--text-sm`, navy) or `.caps-label` inside envelope cards; errors `.field-error` in state-error.
- Textarea: vertical resize, min-height 6rem.

### Cards / Containers
- `.card`: paper-raised, 1px paper-line, 14px radius, `--shadow-paper`, `--space-5` padding.
- `.envelope-card`: auth invitation card — 24rem, gold shimmer at top (7% gold gradient fading by 38%), `--shadow-lifted`, card-settle entrance (14px rise, 450ms). Contains `.error` (opacity-toggled with reserved 1.4em space) and centered `.switch-line`.
- `.list > li`: individual paper rows, 8px radius, `--space-3` gap between rows.

### Badges
- `.badge[data-status]`: pill, 1px currentColor border, caps voice (`--text-xs`, 600, uppercase, +0.14em), leading dot (::before).
- **draft:** ink-soft / paper-deep · **open:** success / success-bg · **closed:** navy / #dde0ea.
- Admin page overlays its own compact square-ish variant (4px radius): `banned` (error), `admin` (gold-ink on paper), `active` (success).

### Status Badges & Envelope Shelf Rows (dashboard)
- `.envelope` rows: paper card + navy liner strip at top (`repeating-linear-gradient(±45deg)` navy pattern) + clipped flap + centered wax seal dot that reads status: crimson when sealed (draft/closed), gold foil when open. Hover lifts the row. "Gerenciar" (ghost) + "Ver" (secondary) actions right. The "Awards que você votou" section below reuses the same envelope row without owner actions ("Ver" only) plus an ink-soft meta line of categories voted.

### The Owner Console (manage page)
Call-sheet header (display title + description + status badge + primary open/close action), gold-bordered share-link copy box ("Link de votação" + Copiar/Copiado!), per-category envelope articles with head actions (Editar / btn-danger Excluir), nominee roster rows with photo upload (Enviar foto label wrapping a hidden file input), inline add forms, and a single primary "Revelar" button per concealed category. Revealed categories show the gold winner block: `.winner-gold` (gradient paper→gold-tint, gold border, 3px gold inset stroke) + `.winner-tag` pill + reveal-gold motion. "Quem votou" panel uses `.list` with per-voter category counts.

### Admin Registry
`.ma-table-scroll` wrapped table: paper-raised, navy-line border, paper-deep header row with 2px navy rule, hover row tint `rgba(27,36,64,.03)`, tabular-num awards count, compact badges, and compact action buttons (Banir / Desbanir / Resetar senha / Promover a admin / Remover admin).

### Navigation (shell header)
Navy band, 3px gold bottom border. Brand = animating wax-seal disc (`stamped` state: opacity/scale/rotate settle on auth) + Abril Fatface name. Admin link: caps-voice, gold-soft on hover with gold underline; `.user-name` in gold-soft; "Sair" is a ghost button that hovers to navy-soft + gold-soft text.

### Vote Cards (vote page)
Category = `.card` envelope with deckle clip, wax-seal stamp icon (2.75rem, inline SVG currency-esque mark in paper-raised), dashed separator. Voting state: nominee radio cards (paper fill, 8px radius) with hidden native radio, custom ring/dot (`::before` — crimson concentric stamp when selected), crimson inset 3px stroke + raised fill on selection, focus ring carried via `:has(.va-radio:focus-visible)`; instant commit — selecting a nominee updates optimistically and fires the per-category PUT upsert immediately (no save button; one in-flight PUT per category, latest click wins). Success toast: "Voto salvo!" (`.va-toast`, green with seal dot, `role="status"`) is `position: fixed` top-right just below the app header, overlaying the page so nothing shifts; `pointer-events: none`; fades/slides in over `--dur-base` (no motion under reduced motion); shown 2s per successful commit, a new commit restarts the timer; the live region stays mounted and only its text toggles. Banners: printed notices — auth banner with Entrar/Criar conta, error (`role="alert"`; on failure the selection reverts and the award is re-fetched so a closed award morphs to its closed/results state), waiting "Votação encerrada — aguardando revelação dos resultados". Results: bars in 10px paper-deep tracks (navy-soft fill; winners get the gold gradient), counts as "N textos", `.winner-tag` "Vencedor(es)", winner names switch to Abril Fatface in gold-ink.

### Image Viewer (vote page)
Every nominee photo (voting and results views) carries a 22px round expand chip on its top-right corner (`.va-expand`: paper-raised fill, paper-line border, navy arrows icon, `--shadow-paper`, 34px hit area), always visible so it works on touch. It is a real `<button type="button">` with `aria-label="Ver imagem em tela cheia"` and the global `--focus-ring`; it sits inside the radio label, so its click calls `preventDefault` + `stopPropagation` and never votes. Nominees without a photo get no chip. It opens `app-image-viewer` (`src/app/shared/image-viewer.ts`): a native `<dialog>` via `showModal()` covering the viewport in near-black (rgba(10,13,24,0.92)), the photo centered as large as the viewport allows (`object-fit: contain`), and a paper "Fechar" button top-right. Closes on Esc, "Fechar" or a click on the dark area (clicks on the photo keep it open). Focus moves to "Fechar" on open and back to the expand chip on close; page scroll is locked while open. Fades in over `--dur-base`; no motion under reduced motion.

### ConfirmDialog
Programmatically attached `role="alertdialog"` (`aria-modal`), used for every destructive action. Navy 55% backdrop fades in; paper card (`--shadow-lifted`, 28rem) settles from above with a crimson wax seal overlapping the top edge. Confirm focus lands on the primary "Confirmar" button; Tab is trapped (WCAG 2.1.2), ESC and backdrop click resolve false. Buttons: ghost "Cancelar" / primary "Confirmar"; header text passed in as message.

### Empty & Loading States
- `.empty-state`: dashed paper-line border card, centered, `.caps-label` kicker (`--ink-faint`) + soft ink line ("O envelope está vazio / Você ainda não criou nenhum award."; unavailable: "Envelope extraviado / Este award não está disponível.").
- `.loading-state`: centered `.spinner` (900ms crimson-on-paper ring) + "Carregando…" caps label.

## Motion: The Reveal Grammar

All reveal words live in `styles.css` as shared primitives. Easings: `--ease-settle` (exponential out) for arrivals, `--ease-tension` for mechanical snap.

1. **Seal crack** — `.seal-crack`: a 3px torn crimson gradient strip across the card head, snapping with `seal-crack-snap` (scaleX 0.3→1.04→1, 420ms tension). Applied when a category is revealed.
2. **Unfold** — `.reveal-unfold` on the container: perspective(800px) rotateX(-14deg) + translateY(14px) + scale(.97), settling 640ms after a 120ms hold — the card lifts open from its top fold.
3. **Staggered rise** — `.reveal-row` children: 480ms rise (10px, fade) delayed `420ms + var(--row-index) * 90ms`.
4. **Gold winner** — `.reveal-gold`: 560ms rise delayed `520ms + var(--row-index) * 90ms`; surfaces use `.winner-gold` + `.winner-tag`.
5. **Settle entrances** — `.envelope-card` (14px rise), confirm dialog (`translateY(-10px) scale(.98)` fade), brand seal stamp.
6. **Confetti popper** — on owner reveal success, a one-shot burst of ~110 gold/crimson/navy/paper-deep pieces (canvas-confetti library, scalar 1.6 for noticeably larger pieces) rises from the card's wax-seal spot, fans out ±65° at gentle start velocity 35 with gravity 0.9 and ~320 ticks of airtime — a lively popper pop followed by a slow, natural confetti fall, not a quick snap-away. Implemented in `shared/confetti-burst.ts` as a thin wrapper around `canvas-confetti` (zero-dependency, ISC; library keeps one reusable full-screen canvas that hides when idle); skipped under prefers-reduced-motion or when the tab is hidden.
7. **Reduced motion:** the reveal/envelope animations are killed outright (`animation: none !important` — delay overrides alone would still fire) plus a global 0.01ms duration/iteration fallback for everything else.

**The Settle Rule.** Nothing on this system bounces or linear-moves; entrances settle exponentially and mechanical snaps use tension, never bounce.

## Accessibility

- **Focus:** single global `:focus-visible` = `--focus-ring` double ring (2px paper + 4px gold, no offset outline). Nominee radios hide the native control but carry the ring on the option card via `:has()` and on photo/info children.
- **Contrast:** text on paper uses `--ink` / `--ink-soft`; gold text is always `--color-gold-ink` (≥4.5:1 on paper) — raw gold is reserved for fills, borders, and focus rings. Badge pairs are tuned state-color-on-state-tint.
- **Reduced motion:** reveal primitives suppressed entirely (see Motion) + global animation/transition collapse.
- **Dialog:** `alertdialog` + `aria-modal`, initial focus on confirm, Tab trap, ESC/backdrop cancel.
- **Live regions:** success toast `role="status"` (always mounted), errors `role="alert"`; decorative seals/liners/flaps are `aria-hidden`.
- **Semantics:** hidden file inputs carry `aria-label="Foto (opcional)"`; photos use nominee names as alt; tables use caps-label th labels.

## Content & Voice

All user-facing text is **pt-BR**, drawn from `specs/06-ui-requirements.md` (canonical; used verbatim). Voice: a warm ceremony steward — formal invitation framing, first person plural implied, never slangy. Ceremony-tinted connective copy (kickers "A cerimônia", "Cerimônia privada", "Nova correspondência"; empty state "O envelope está vazio"; unavailable "Envelope extraviado") wraps the canonical strings: "Entrar", "Sair", "Criar conta", "Meus Awards", "Criar award", "Rascunho", "Votação aberta", "Votação encerrada", "Voto registrado", "Voto salvo!", "Aguardando revelação dos resultados", "Revelar", "Vencedor(es)", "N votos", "Sem votos nesta categoria", "Quem votou", "Ninguém votou ainda", "Administração", and the destructive confirmations (open/close/reveal/delete). Busy buttons swap copy: "Entrando…", "Criando…".

## Do's and Don'ts

### Do:
- **Do** start every title block with a `.caps-label` kicker in soft ink (crimson for vote-page kickers).
- **Do** use `.envelope-liner` + `.seal-crack` together on any container that "opens" after a reveal, toggled by a parent `.envelope-opened` class.
- **Do** mark winners with the full gold kit: `.winner-gold` surface + `.winner-tag` pill + gold bar/gradients; winner names in Abril Fatface with `--color-gold-ink`.
- **Do** route every destructive or irreversible action (open, close, reveal, deletes) through `ConfirmDialog`.
- **Do** use `--space-*` steps and the 4/8/14px radius scale; page widths 46rem (stages) / 24–30rem (form cards).

### Don't:
- **Don't** use raw `--color-gold` or its lift/deep stops as text on paper — text-grade gold is `--color-gold-ink` only.
- **Don't** apply seal treatments (radial crimson gradients, `--shadow-seal`) to anything that isn't a seal.
- **Don't** introduce shadows outside the three paper tokens, gray drop shadows, or glass/blur surfaces — depth is navy-tinted paper, full stop.
- **Don't** unify the corner radius — buttons/badges stay pills; cards stay 14px; inputs stay 8px.
- **Don't** add new motion: entrances settle with `--ease-settle`, snaps use `--ease-tension`, and any new reveal-step animation must be added to the `prefers-reduced-motion` suppression list.
- **Don't** hardcode English copy or improvise UI strings outside `specs/06-ui-requirements.md`.
