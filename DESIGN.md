---
name: Group Awards
description: A contemporary theater for private awards and shared reveals.
colors:
  primary: "#4d111c"
  primary-deep: "#340a12"
  brass: "#bca980"
  brass-deep: "#a18052"
  brass-ink: "#735531"
  brass-tint: "#f3ece0"
  page: "#f7f4f0"
  paper: "#ffffff"
  paper-deep: "#eee8e2"
  line: "#e0d8d0"
  line-strong: "#c4b8ab"
  ink: "#23191b"
  ink-soft: "#675a55"
  stage: "#110c0e"
  stage-floor: "#090708"
  wax: "#641c2b"
  success: "#3f4c36"
  success-bg: "#e8ece2"
  error: "#781e31"
  error-bg: "#f8e9eb"
typography:
  display:
    fontFamily: "'Fraunces Variable', Georgia, 'Times New Roman', serif"
    fontSize: "clamp(2.5rem, 6.2vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "'Fraunces Variable', Georgia, 'Times New Roman', serif"
    fontSize: "2.25rem"
    fontWeight: 650
    lineHeight: 1.05
  title:
    fontFamily: "'Fraunces Variable', Georgia, 'Times New Roman', serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.05
  body:
    fontFamily: "'Jost Variable', 'Futura', 'Century Gothic', 'Avenir Next', sans-serif"
    fontSize: "1rem"
    lineHeight: 1.55
  label:
    fontFamily: "'Jost Variable', 'Futura', 'Century Gothic', 'Avenir Next', sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    letterSpacing: "0.11em"
rounded:
  xs: "5px"
  sm: "8px"
  md: "14px"
  pill: "999px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
  "6": "2rem"
  "7": "3rem"
  "8": "4rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.8rem 1.4rem 0.75rem"
    height: "2.75rem"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
  status-draft:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.ink-soft}"
  status-open:
    backgroundColor: "{colors.brass-tint}"
    textColor: "{colors.brass-ink}"
  status-closed:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.paper}"
  award-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  stage:
    backgroundColor: "{colors.stage}"
    textColor: "{colors.paper}"
---

# Design System: Group Awards

## Overview

The visual direction is a contemporary theater. Account access and the awards dashboard introduce the burgundy curtain as a physical object. Warm, quiet surfaces take over for managing an award and voting. In the ceremony, velvet drapes and a softly lit black backdrop frame a single envelope. The restrained staging supports the deadpan tone of the awards.

The implemented primitives live in `frontend/src/styles.css`. The curtain photograph is a decorative WebP at `frontend/public/images/curtain.webp`. The stage drapes are rendered independently on canvas in `shared/curtain.ts`, keeping depth and visibility steady when the same scene is scaled for a TV or a phone.

## Colors

Burgundy `#4D111C` anchors brand surfaces, links and primary actions. Champagne brass `#BCA980` picks out actions against burgundy, and antique brass `#A18052` defines thin frame lines. Use the darker brass ink for small text on light surfaces. Taupe `#C4B8AB` defines stronger boundaries, white fills the task surfaces, and near-black frames the stage. Category and nominee surfaces use warm, low-chroma colors. Preserve text labels for every voting state.

## Typography

Use Fraunces Variable for titles, names, and short theatrical asides. The dashboard pairs a restrained Fraunces headline with an italic brass “Awards” in the same heading. Use Jost Variable for inputs, controls, status labels, and running text. Trust type, spacing, and alignment to establish hierarchy. Keep titles and names wrapped where the layout can grow, and reserve ellipsis for the fixed TV set where space is finite.

## Layout

The shell caps content at 74rem with 2rem desktop gutters. The dashboard couples a wide stage-like lead with a responsive awards grid. Management and voting content cap at 61rem. Sign-in and registration share a split photo-and-form shell that stacks at 740px. The dashboard adjusts its crop at 680px and the shell reduces gutters at 560px. The TV stage scales from a 1120 × 630 design space, with separate controls for compact screens. In portrait, the category, winner and vote count also appear at a readable size below the scene.

## Elevation & Depth

Use one-pixel dividers and restrained warm shadows for working surfaces. Controls that float over the page use the lifted shadow. Stage depth comes from velvet folds, the warm pool of light, and the layered paper of the envelope.

## Shapes

Cards and confirmation panels use the medium radius. Inputs and action buttons use smaller corners. Use rounded tags in neutral, brass or burgundy for award status. Reserve circular silhouettes for category icons, seals and stage navigation controls. Nominee portraits use rounded squares. The proscenium is a flat dark frame with a thin brass rule, and the envelope retains distinct paper front, flap and card geometry.

## Components

- **Navigation.** A white bar carries the brand, the awards link and account access. The current route uses an underline and a visible focus indicator.
- **Awards dashboard.** Each white program card has a status, title, available description, and route actions. Loading, empty and retry states use their own text and relevant actions.
- **Management.** Status and lifecycle actions follow the award header. The sharing link and its copy control sit together. Categories, nominations and vote counts retain their interactive labels.
- **Ballot.** Compact category tabs orient the guest before the nominees. On narrow screens, the ballot uses full-width rows with visible radio indicators. An explicit selected state and saved-vote feedback show what happened. Results stay sealed until the host reveals them.
- **Stage.** The restrained proscenium and black backdrop put the envelope in the central light. Keep the envelope, fold, card and winner hierarchy intact. The host opens results one category at a time and the interface supports reduced motion.

## Do's and Don'ts

- Use the theatrical material where it establishes context or directs attention to the live reveal.
- Pair gold controls with a dark background and use dark ink for text on light surfaces.
- Keep voting, share and editing controls in recognizable positions across viewport sizes.
- Use motion to show interaction or reveal state. Keep working surfaces visually steady while users read or enter information.
