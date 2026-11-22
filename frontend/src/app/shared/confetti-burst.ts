/**
 * One-shot confetti popper burst backed by the canvas-confetti library
 * (https://github.com/catdad/canvas-confetti — zero-dependency, ISC license).
 * Colors come strictly from the Hotel design tokens: the pastel envelopes,
 * mustard, wax-seal red, cream and medal gold.
 *
 * Tuned for BIGGER pieces and SLOWER, more natural motion per user feedback
 * ("too small and they move unnaturally fast"): low start velocity, gentle
 * gravity, high tick count for a long floaty fall.
 *
 * canvas-confetti keeps ONE global full-screen canvas alive by design (it is
 * reused across bursts and hidden when idle); we never need to clean it up.
 */

import confetti, { type Shape } from 'canvas-confetti';

const FALLBACK_COLORS = ['#f2c4ce', '#a8d4c2', '#e3b24c', '#a7c4e2', '#b5352f', '#fbf3e4', '#c99a2e', '#fffbf3'];

const TOKEN_PROPERTIES = [
  '--ga-pink',
  '--ga-mint',
  '--ga-mustard',
  '--ga-blue',
  '--ga-seal',
  '--ga-cream',
  '--ga-gold',
  '--ga-paper',
];

function tokenColors(): string[] {
  const styles = getComputedStyle(document.documentElement);
  const colors = TOKEN_PROPERTIES.map((prop) => styles.getPropertyValue(prop).trim()).filter(Boolean);
  return colors.length === TOKEN_PROPERTIES.length ? colors : FALLBACK_COLORS;
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function confettiBurst(anchor: HTMLElement): Promise<void> | undefined {
  if (reducedMotion() || document.hidden) return;

  const rect = anchor.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  // Popper origin: the wax-seal spot at the card head center.
  const origin = {
    x: (rect.left + rect.width / 2) / window.innerWidth,
    y: (rect.top + 34) / window.innerHeight,
  };

  const options = {
    particleCount: 110,
    spread: 65,
    startVelocity: 35,
    gravity: 0.9,
    decay: 0.9,
    ticks: 320,
    scalar: 1.6,
    drift: 0.5,
    shapes: ['square', 'circle'] as Shape[],
    origin,
    colors: tokenColors(),
    zIndex: 9999,
    disableForReducedMotion: true,
  };

  return confetti(options)?.then(() => undefined);
}
