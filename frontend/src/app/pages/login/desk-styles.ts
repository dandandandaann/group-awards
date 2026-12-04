/** Shared layout for sign-in and registration. */
export const DESK_STYLES = `
  .auth-layout {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    min-height: min(39rem, calc(100svh - 9rem));
    align-items: center;
    overflow: hidden;
    background: var(--ga-paper);
    border: 1px solid var(--ga-line);
    border-radius: var(--radius-md);
  }

  .auth-scene {
    align-self: stretch;
    background: var(--ga-curtain-image) 68% center / cover no-repeat, var(--ga-accent);
  }

  .envelope-card h1 {
    margin-top: 0;
    font-size: clamp(2.4rem, 5vw, 3.45rem);
    text-align: left;
  }

  .desk-line {
    margin: .65rem 0 0;
    font-size: 1.125rem;
    color: var(--ga-ink-soft);
  }

  .field-label { margin: 0; }
  .privacy-link { margin: 1.1rem 0 0; text-align: center; font-size: .875rem; }
  .privacy-link a { color: var(--ga-ink-soft); }

  @media (max-width: 740px) {
    .auth-layout { grid-template-columns: minmax(0, 1fr); min-height: 0; }
    .auth-scene { min-height: 10rem; background-position: 68% 51%; }
    .envelope-card { padding: 1.75rem 1.25rem; }
  }
`;
