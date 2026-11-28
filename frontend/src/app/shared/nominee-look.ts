/**
 * One look for nominees and envelopes on every page (vote, manage, stage),
 * so the same nominee never changes letter or color between screens.
 */

/** Portrait monogram: first letter or digit, skipping quotes and a leading article, without accents.
 *  "O pão de alho" -> "P", "A Carla e o GPS" -> "C", "“Vou só ver”" -> "V", "O áudio" -> "A". */
export function nomineeInitial(name: string): string {
  const rest = name.replace(/^\P{L}*(?:os?|as?|um|uma)\s+(?=\S)/iu, '');
  const ch = rest.match(/\p{L}|\p{N}/u)?.[0] ?? '?';
  return ch.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
}

/** Portrait pastels by position, in the comp's order (mustard, mint, blue, pink). */
const PORTRAIT_TONES = ['mustard', 'mint', 'blue', 'pink'] as const;

/** CSS variables for `.portrait`: bind with [style]="portraitVars(i)". */
export function portraitVars(index: number): Record<string, string> {
  const t = PORTRAIT_TONES[((index % 4) + 4) % 4];
  return { '--p-bg': `var(--ga-${t === 'mustard' ? 'mustard-env' : t})`, '--p-ink': `var(--ga-${t}-ink)` };
}

/** Envelope pastels by position, in the comp's shelf order: pink, mint, mustard, blue. */
export const ENVELOPE_TONES = ['pink', 'mint', 'mustard', 'blue'] as const;
export type EnvelopeTone = (typeof ENVELOPE_TONES)[number];

/** Tone for the envelope at this position (`.env-tile.is-<tone>`, `data-tone`). */
export function envelopeTone(index: number): EnvelopeTone {
  return ENVELOPE_TONES[((index % 4) + 4) % 4];
}

/** Award tile pastels: the 4 envelope tones plus 16 more (styles.css, "Award tones").
 *  Append new tones at the end only: reordering or removing one recolors existing awards. */
export const AWARD_TONES = [
  ...ENVELOPE_TONES,
  'peach', 'coral', 'apricot', 'butter', 'sand', 'terracotta', 'sage', 'olive',
  'rosewood', 'teal', 'powder', 'slate', 'periwinkle', 'lavender', 'lilac', 'mauve',
] as const;
export type AwardTone = (typeof AWARD_TONES)[number];

/** One tone per award, from its id (FNV-1a hash), so an award keeps its color
 *  in every list and for every user. Bind as `.env-tile.is-<tone>`. */
export function awardTone(id: string): AwardTone {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return AWARD_TONES[(hash >>> 0) % AWARD_TONES.length];
}
