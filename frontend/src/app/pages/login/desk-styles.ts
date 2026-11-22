/**
 * Front-desk card extras shared by login and register. The card itself
 * (.envelope-card: cream stock, double red rules) lives in styles.css.
 */
export const DESK_STYLES = `
  .desk-crest {
    position: relative;
    z-index: 1;
    display: flex;
    justify-content: center;
    align-items: flex-end;
    gap: 9px;
    color: var(--ga-gold);
    margin: 0 0 var(--space-3);
  }

  .desk-crest .ga-icon { width: 12px; height: 12px; }
  .desk-crest .ga-icon:nth-child(2) { width: 18px; height: 18px; margin-bottom: 4px; }

  h1 { position: relative; z-index: 1; }

  .desk-line {
    position: relative;
    z-index: 1;
    margin: 0 auto;
    max-width: 30ch;
    font-size: 1.1875rem;
    color: var(--ga-ink-soft);
  }

  form { margin-top: var(--space-6); }

  .field-label { margin-bottom: 0; }

  .envelope-card .error {
    margin: calc(var(--space-1) * -1) 0 0;
    text-align: center;
    line-height: 1.4;
  }

  @media (max-width: 560px) {
    .desk-line { font-size: 1.0625rem; }
    form { margin-top: var(--space-5); }
  }
`;
