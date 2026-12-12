import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

export const PRIVACY_NOTICE_KEY = 'ga.privacyNoticeSeen';

function alreadySeen(): boolean {
  try {
    return localStorage.getItem(PRIVACY_NOTICE_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Informational "no tracking cookies" note, shown once per browser. Not a consent banner:
 * the site sets no cookies. Fixed overlay, so showing/hiding never moves the page.
 */
@Component({
  selector: 'app-privacy-notice',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div class="notice" role="region" aria-label="Aviso de privacidade">
        <p>
          Este site não utiliza cookie de rastreamento. Só armazenamos o necessário para você entrar.
          <a routerLink="/sobre">Saiba mais</a>
        </p>
        <button type="button" (click)="dismiss()">Entendi</button>
      </div>
    }
  `,
  styles: `
    .notice {
      position: fixed;
      z-index: 50;
      left: var(--space-4);
      right: var(--space-4);
      /* sits above the fixed site footer */
      bottom: calc(var(--footer-h, 0px) + var(--space-4) + env(safe-area-inset-bottom, 0px));
      margin-inline: auto;
      max-width: 32rem;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      background: var(--ga-paper);
      border: 1px solid var(--ga-line-strong);
      border-radius: var(--radius-xs);
      box-shadow: var(--shadow-lifted);
      color: var(--ga-ink);
      animation: notice-in var(--dur-base) var(--ease-settle);
    }
    p { margin: 0; font-size: 0.8125rem; line-height: 1.4; }
    a { color: var(--ga-accent); white-space: nowrap; }
    button {
      flex: none;
      padding: 0.4rem 0.9rem;
      font: inherit;
      font-size: 0.8125rem;
      color: var(--ga-cream);
      background: var(--ga-accent);
      border: 0;
      border-radius: var(--radius-xs);
      cursor: pointer;
    }
    button:hover { background: var(--ga-accent-deep); }
    @keyframes notice-in {
      from { opacity: 0; transform: translateY(0.5rem); }
    }
    @media (prefers-reduced-motion: reduce) {
      .notice { animation: none; }
    }
  `,
})
export class PrivacyNotice {
  readonly visible = signal(!alreadySeen());

  dismiss(): void {
    try {
      localStorage.setItem(PRIVACY_NOTICE_KEY, '1');
    } catch {
      /* storage unavailable: hide for this visit only */
    }
    this.visible.set(false);
  }
}
