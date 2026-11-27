import {
  ApplicationRef,
  EnvironmentInjector,
  Injector,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  afterNextRender,
  createComponent,
  inject,
  signal,
  viewChild,
} from '@angular/core';

/**
 * Shared look for the hotel-notice modals (ConfirmDialog, CategoryDialog):
 * dimmed backdrop, cream card with double red rules, red wax seal on top.
 */
export const NOTICE_DIALOG_STYLES = `
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(34, 20, 23, 0.55); /* --ga-floor at 55% */
      display: grid;
      place-items: center;
      padding: var(--space-5);
      z-index: 100;
      animation: dialog-fade-in var(--dur-base) var(--ease-settle);
    }

    /* A notice from the management: cream card, double red rules */
    .notice-card {
      position: relative;
      box-sizing: border-box;
      width: 100%;
      max-width: 28rem;
      padding: var(--space-7) var(--space-6) var(--space-5);
      background: var(--ga-paper);
      border-radius: var(--radius-xs);
      box-shadow: var(--shadow-lifted);
      text-align: center;
      animation: dialog-card-settle var(--dur-slow) var(--ease-settle);
    }

    .notice-card::before,
    .notice-card::after {
      content: '';
      position: absolute;
      pointer-events: none;
      border: 1.5px solid var(--ga-accent);
      border-radius: 2px;
    }

    .notice-card::before { inset: 10px; }
    .notice-card::after { inset: 15px; border-width: 1px; opacity: 0.45; }

    /* Red wax seal over the top edge */
    .seal {
      position: absolute;
      top: -1.375rem;
      left: 50%;
      width: 2.75rem;
      height: 2.75rem;
      margin-left: -1.375rem;
      border-radius: 50%;
      background: var(--ga-seal);
      color: var(--ga-cream);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-seal);
      z-index: 1;
    }

    .seal::after {
      content: '';
      position: absolute;
      inset: 4px;
      border-radius: 50%;
      border: 1px solid rgba(251, 243, 228, 0.45);
    }

    .seal .ga-icon { width: 18px; height: 18px; }

    .message {
      position: relative;
      z-index: 1;
      margin: 0 auto var(--space-6);
      max-width: 34ch;
      font-family: var(--font-body);
      font-size: var(--text-lg);
      line-height: var(--leading-body);
      color: var(--ga-ink);
      text-wrap: pretty;
    }

    .actions {
      position: relative;
      z-index: 1;
      display: flex;
      justify-content: center;
      gap: var(--space-3);
    }

    .actions .btn { min-width: 8.5rem; min-height: 2.75rem; }

    @keyframes dialog-fade-in {
      from { opacity: 0; }
    }

    @keyframes dialog-card-settle {
      from { opacity: 0; transform: translateY(-10px) scale(0.98); }
    }

    @media (prefers-reduced-motion: reduce) {
      .backdrop, .notice-card { animation: none; }
    }

    @media (max-width: 560px) {
      .backdrop { padding: var(--space-4); }
      .notice-card { padding: var(--space-7) var(--space-5) var(--space-5); }
      .message { font-size: var(--text-md); }
      .actions { flex-direction: column-reverse; }
      .actions .btn { width: 100%; }
    }
`;

/**
 * Modal confirm dialog styled as a hotel notice card with a red wax seal.
 * Usage: `const confirmed = await ConfirmDialog.open(injector, 'Mensagem?')`
 * Returns a Promise<boolean>. ESC and backdrop click resolve false.
 * The dialog fully destroys itself on every exit path.
 */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: NOTICE_DIALOG_STYLES,
  template: `
    <div class="backdrop" (click)="onBackdropClick($event)">
      <div
        class="notice-card"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-label]="message()"
      >
        <div class="seal" aria-hidden="true"><span class="ga-icon ga-star"></span></div>
        <p class="message">{{ message() }}</p>
        <div class="actions">
          <button #cancelBtn type="button" class="btn btn-ghost" (click)="resolve(false)">
            Cancelar
          </button>
          <button #confirmBtn type="button" class="btn btn-primary" (click)="resolve(true)">
            Confirmar
          </button>
        </div>
      </div>
    </div>
  `,
  host: {
    // ESC and TAB work regardless of where focus is while the dialog is open
    // (TAB is trapped to keep focus inside the aria-modal dialog, WCAG 2.1.2).
    '(document:keydown.escape)': 'resolve(false)',
    '(document:keydown.tab)': 'onKeydown($any($event))',
  },
})
export class ConfirmDialog {
  readonly message = signal('');
  private resolveFn: ((value: boolean) => void) | null = null;
  private destroyed = false;
  private readonly zone = inject(NgZone);

  private readonly confirmRef = viewChild<ElementRef<HTMLElement>>('confirmBtn');
  private readonly cancelRef = viewChild<ElementRef<HTMLElement>>('cancelBtn');

  static open(injector: Injector, message: string): Promise<boolean> {
    const appRef = injector.get(ApplicationRef);
    const envInjector = injector.get(EnvironmentInjector);
    const componentRef = createComponent(ConfirmDialog, {
      environmentInjector: envInjector,
      elementInjector: injector,
    });
    componentRef.instance.message.set(message);
    // Remember what opened the dialog, so keyboard focus can go back there when it closes.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    appRef.attachView(componentRef.hostView);
    const element = componentRef.location.nativeElement as HTMLElement;
    document.body.appendChild(element);
    return componentRef.instance.opened.finally(() => {
      appRef.detachView(componentRef.hostView);
      componentRef.destroy();
      element.remove();
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    });
  }

  constructor() {
    // Zoneless-safe timing: wait for the first real render before focusing.
    afterNextRender(() => {
      // Initial focus lands on the safe action (cancel), never the
      // destructive confirm, so a stray Enter can't trigger it.
      this.cancelRef()?.nativeElement?.focus();
    });
  }

  readonly opened: Promise<boolean> = new Promise<boolean>((resolve) => {
    this.resolveFn = resolve;
  });

  private onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const focusables = [this.confirmRef()?.nativeElement, this.cancelRef()?.nativeElement]
      .filter((el): el is HTMLElement => !!el);
    if (focusables.length < 2) return;
    event.preventDefault();
    const active = document.activeElement as HTMLElement | null;
    const currentIndex = focusables.indexOf(active ?? focusables[0]);
    const nextIndex = event.shiftKey
      ? (currentIndex <= 0 ? focusables.length - 1 : currentIndex - 1)
      : (currentIndex === focusables.length - 1 ? 0 : currentIndex + 1);
    this.zone.run(() => focusables[nextIndex].focus());
  }

  private onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.resolve(false);
    }
  }

  private resolve(value: boolean): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resolveFn?.(value);
  }
}
