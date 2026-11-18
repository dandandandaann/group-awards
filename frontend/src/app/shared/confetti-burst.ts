/**
 * One-shot confetti popper burst, DOM + Web Animations API only.
 * Decorative: aria-hidden overlay, pointer-events none, removed on completion.
 * Colors come strictly from the "O Envelope" design tokens.
 */

const PIECE_COUNT = 28;
const LIFE_MS = 1400;
const SETTLE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const COLORS = [
  'var(--color-gold)',
  'var(--color-gold-soft)',
  'var(--color-crimson)',
  'var(--color-navy)',
  'var(--color-paper-deep)',
];

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function confettiBurst(anchor: HTMLElement): void {
  if (reducedMotion() || document.hidden || typeof anchor.animate !== 'function') return;

  const rect = anchor.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;

  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  Object.assign(overlay.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '9999',
  });
  document.body.appendChild(overlay);

  // Popper origin: the wax-seal spot at the card head center.
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + 34;

  const animations: Animation[] = [];
  for (let i = 0; i < PIECE_COUNT; i++) {
    const piece = document.createElement('div');
    const size = 6 + Math.random() * 4;
    const round = Math.random() < 0.35;
    Object.assign(piece.style, {
      position: 'absolute',
      left: `${originX}px`,
      top: `${originY}px`,
      width: `${size}px`,
      height: `${round ? size : size * 1.6}px`,
      borderRadius: round ? '50%' : '2px',
      background: COLORS[i % COLORS.length],
      opacity: '0',
    });
    overlay.appendChild(piece);

    // Initial velocity: upward fan, spread across the head width.
    const angle = (-90 + (Math.random() - 0.5) * 110) * (Math.PI / 180);
    const speed = 180 + Math.random() * 260;
    const driftX = Math.cos(angle) * speed * (0.6 + Math.random() * 0.5);
    const riseY = Math.sin(angle) * speed; // negative → up
    const fallY = 320 + Math.random() * 220; // gravity pull
    const spin = (Math.random() - 0.5) * 720;
    const delay = Math.random() * 120;

    animations.push(piece.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1, offset: 0 },
        {
          transform: `translate(${driftX * 0.45}px, ${riseY * 0.45}px) rotate(${spin * 0.4}deg)`,
          opacity: 1,
          offset: 0.28,
        },
        {
          transform: `translate(${driftX}px, ${riseY * 0.1 + fallY}px) rotate(${spin}deg)`,
          opacity: 0,
        },
      ],
      { duration: LIFE_MS, delay, easing: SETTLE_EASE, fill: 'forwards' },
    ));
  }

  let cleanedUp = false;
  // Idempotent: removes the overlay exactly once, canceling any still-running
  // animations. Wired to both the promise fast path and a guaranteed timeout net.
  const cleanup = (): void => {
    if (cleanedUp) return;
    cleanedUp = true;
    for (const a of animations) a.cancel();
    overlay.remove();
  };

  Promise.allSettled(animations.map((a) => a.finished)).then(cleanup);
  // Safety net: covers WAAPI `finished` promises that never resolve in practice
  // (e.g. tab throttling). Max delay is 120ms; add margin beyond LIFE_MS.
  setTimeout(cleanup, LIFE_MS + 120 + 500);
}
