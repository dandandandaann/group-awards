/**
 * One-shot confetti popper burst, DOM + Web Animations API only.
 * Decorative: aria-hidden overlay, pointer-events none, removed on completion.
 * Colors come strictly from the "O Envelope" design tokens.
 */

const PIECE_COUNT = 64;
const LIFE_MS = 2600;
const MAX_DELAY_MS = 260;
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
    const size = 6 + Math.random() * 6;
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

    // Initial velocity: upward fan, wide spread across the head width.
    // Gentle pop then slow drift down — lively launch, long floaty fall.
    const angle = (-90 + (Math.random() - 0.5) * 140) * (Math.PI / 180);
    const speed = 120 + Math.random() * 170;
    const driftX = Math.cos(angle) * speed * (0.6 + Math.random() * 0.5);
    const riseY = Math.sin(angle) * speed; // negative → up
    const fallY = 200 + Math.random() * 140; // gentle gravity pull
    const spin = (Math.random() - 0.5) * 420;
    const delay = Math.random() * MAX_DELAY_MS;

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
  // (e.g. tab throttling). Max delay is 260ms; add margin beyond LIFE_MS.
  setTimeout(cleanup, LIFE_MS + MAX_DELAY_MS + 500);
}
