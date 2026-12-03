import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EnvironmentInjector,
  Injector,
  NgZone,
  afterNextRender,
  computed,
  createComponent,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NOTICE_DIALOG_STYLES } from './confirm-dialog';

export interface EditResult {
  name: string;
  description: string;
}

export interface EditDialogOptions {
  /** Heading, e.g. 'Editar categoria'. */
  heading: string;
  /** Label of the required field. Defaults to 'Nome'. */
  nameLabel?: string;
  name: string;
  description?: string | null;
}

/**
 * Modal form to edit a name (or title) and an optional description, in the
 * same hotel notice card as ConfirmDialog. Used for awards, categories and nominees.
 * Usage: `const edit = await EditDialog.open(injector, { heading: 'Editar categoria', ...category })`
 * Resolves the trimmed values on save, or null on cancel, ESC or backdrop click.
 * The dialog fully destroys itself on every exit path.
 */
@Component({
  selector: 'app-edit-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [NOTICE_DIALOG_STYLES, `
    .notice-card { max-width: 32rem; text-align: left; }
    .title {
      position: relative; z-index: 1; margin: 0 0 var(--space-5); text-align: center;
      font-family: var(--font-display); font-size: var(--text-xl); font-weight: 600; color: var(--ga-ink);
    }
    .field { position: relative; z-index: 1; margin-bottom: var(--space-4); }
    .optional { text-transform: none; letter-spacing: normal; font-weight: 400; }
    .actions { margin-top: var(--space-5); }
  `],
  template: `
    <div class="backdrop" (click)="onBackdropClick($event)">
      <form
        #card
        class="notice-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-dialog-title"
        (submit)="save($event)"
      >
        <div class="seal" aria-hidden="true"><span class="ga-icon ga-star"></span></div>
        <h2 class="title" id="edit-dialog-title">{{ heading() }}</h2>
        <div class="field">
          <label class="field-label" for="edit-dialog-name">{{ nameLabel() }}</label>
          <input
            #nameInput
            id="edit-dialog-name"
            class="input"
            type="text"
            required
            autocomplete="off"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
          />
        </div>
        <div class="field">
          <label class="field-label" for="edit-dialog-description">
            Descrição <span class="optional">(opcional)</span>
          </label>
          <textarea
            id="edit-dialog-description"
            class="textarea"
            rows="3"
            [value]="description()"
            (input)="description.set($any($event.target).value)"
          ></textarea>
        </div>
        <div class="actions">
          <button type="button" class="btn btn-ghost" (click)="resolve(null)">Cancelar</button>
          <button type="submit" class="btn btn-primary" [disabled]="!canSave()">Salvar</button>
        </div>
      </form>
    </div>
  `,
  host: {
    '(document:keydown.escape)': 'resolve(null)',
    '(document:keydown.tab)': 'onKeydown($any($event))',
  },
})
export class EditDialog {
  readonly heading = signal('');
  readonly nameLabel = signal('Nome');
  readonly name = signal('');
  readonly description = signal('');
  readonly canSave = computed(() => this.name().trim().length > 0);

  private resolveFn: ((value: EditResult | null) => void) | null = null;
  private destroyed = false;
  private readonly zone = inject(NgZone);
  private readonly cardRef = viewChild<ElementRef<HTMLElement>>('card');
  private readonly nameRef = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  static open(injector: Injector, options: EditDialogOptions): Promise<EditResult | null> {
    const appRef = injector.get(ApplicationRef);
    const envInjector = injector.get(EnvironmentInjector);
    const componentRef = createComponent(EditDialog, {
      environmentInjector: envInjector,
      elementInjector: injector,
    });
    const dialog = componentRef.instance;
    dialog.heading.set(options.heading);
    dialog.nameLabel.set(options.nameLabel ?? 'Nome');
    dialog.name.set(options.name);
    dialog.description.set(options.description ?? '');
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
    afterNextRender(() => {
      const input = this.nameRef()?.nativeElement;
      input?.focus();
      input?.select();
    });
  }

  readonly opened: Promise<EditResult | null> = new Promise((resolve) => {
    this.resolveFn = resolve;
  });

  /** Keep TAB inside the aria-modal dialog (WCAG 2.1.2). */
  private onKeydown(event: KeyboardEvent): void {
    const card = this.cardRef()?.nativeElement;
    if (!card) return;
    const focusables = Array.from(
      card.querySelectorAll<HTMLElement>('input, textarea, button:not([disabled])'),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;
    const inside = !!active && card.contains(active);
    if (event.shiftKey && (!inside || active === first)) {
      event.preventDefault();
      this.zone.run(() => last.focus());
    } else if (!event.shiftKey && (!inside || active === last)) {
      event.preventDefault();
      this.zone.run(() => first.focus());
    }
  }

  private onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.resolve(null);
  }

  save(event: Event): void {
    event.preventDefault();
    if (!this.canSave()) return;
    this.resolve({ name: this.name().trim(), description: this.description().trim() });
  }

  resolve(value: EditResult | null): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.resolveFn?.(value);
  }
}
