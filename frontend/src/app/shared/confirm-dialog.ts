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
 * Modal confirm dialog styled as a paper card with a wax-seal accent.
 * Usage: `const confirmed = await ConfirmDialog.open(injector, 'Mensagem?')`
 * Returns a Promise<boolean>. ESC and backdrop click resolve false.
 * The dialog fully destroys itself on every exit path.
 */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(27, 36, 64, 0.55);
      display: grid;
      place-items: center;
      padding: var(--space-5);
      z-index: 100;
      animation: dialog-fade-in var(--dur-base) var(--ease-settle);
    }

    .paper-card {
      background: var(--color-paper-raised);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lifted);
      max-width: 28rem;
      width: 100%;
      padding: var(--space-6);
      position: relative;
      animation: dialog-card-settle var(--dur-slow) var(--ease-settle);
    }

    .seal {
      position: absolute;
      top: -1.15rem;
      left: 50%;
      transform: translateX(-50%);
      width: 2.3rem;
      height: 2.3rem;
      border-radius: 50%;
      background: radial-gradient(circle at 38% 32%, var(--color-crimson-lift), var(--color-crimson) 55%, var(--color-crimson-deep));
      box-shadow: var(--shadow-seal);
    }

    .seal::after {
      content: '';
      position: absolute;
      inset: 18%;
      border-radius: 50%;
      border: 1.5px solid rgba(244, 239, 230, 0.5);
    }

    .message {
      font-size: var(--text-lg);
      color: var(--ink);
      margin: var(--space-4) 0 var(--space-5);
      line-height: var(--leading-body);
    }

    .actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
    }

    @keyframes dialog-fade-in {
      from { opacity: 0; }
    }

    @keyframes dialog-card-settle {
      from { opacity: 0; transform: translateY(-10px) scale(0.98); }
    }
  `,
  template: `
    <div class="backdrop" (click)="onBackdropClick($event)">
      <div
        class="paper-card"
        role="alertdialog"
        aria-modal="true"
        [attr.aria-label]="message()"
      >
        <div class="seal" aria-hidden="true"></div>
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
    appRef.attachView(componentRef.hostView);
    const element = componentRef.location.nativeElement as HTMLElement;
    document.body.appendChild(element);
    return componentRef.instance.opened.finally(() => {
      appRef.detachView(componentRef.hostView);
      componentRef.destroy();
      element.remove();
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
