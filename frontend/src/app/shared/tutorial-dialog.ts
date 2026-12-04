import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EnvironmentInjector,
  Injector,
  afterNextRender,
  createComponent,
  viewChild,
} from '@angular/core';
import { NOTICE_DIALOG_STYLES } from './confirm-dialog';

/**
 * Click-to-load tutorial video. The Vimeo iframe exists only while the dialog is open,
 * so no request to vimeo.com is made until the visitor asks for it.
 */
@Component({
  selector: 'app-tutorial-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: NOTICE_DIALOG_STYLES + `
    .notice-card.tutorial-card { max-width: 48rem; }
    .tutorial-title { position: relative; z-index: 1; margin: 0 0 var(--space-4); }
    .video-box {
      position: relative;
      z-index: 1;
      aspect-ratio: 16 / 9;
      margin: 0 auto var(--space-5);
      background: var(--ga-floor);
    }
    .sentinel { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .video-box iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  `,
  template: `
    <div class="backdrop" (click)="onBackdropClick($event)">
      <div
        class="notice-card tutorial-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        <div class="seal" aria-hidden="true"><span class="ga-icon ga-star"></span></div>
        <h2 id="tutorial-title" class="tutorial-title">Como usar o Group Awards</h2>
        <div class="video-box">
          <span class="sentinel" tabindex="0" aria-hidden="true" (focus)="focusClose()"></span>
          <iframe
            #videoFrame
            src="https://player.vimeo.com/video/1252734282?dnt=1"
            title="Como usar o Group Awards"
            allow="fullscreen; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
          <span class="sentinel" tabindex="0" aria-hidden="true" (focus)="focusClose()"></span>
        </div>
        <div class="actions">
          <button #closeBtn type="button" class="btn btn-primary" (click)="close()">Fechar</button>
        </div>
      </div>
    </div>
  `,
  host: {
    '(document:keydown.escape)': 'close()',
    '(document:keydown)': 'onKeydown($any($event))',
  },
})
export class TutorialDialog {
  private readonly closeRef = viewChild<ElementRef<HTMLElement>>('closeBtn');
  private readonly frameRef = viewChild<ElementRef<HTMLElement>>('videoFrame');
  private closeFn: (() => void) | null = null;
  readonly closed = new Promise<void>((resolve) => (this.closeFn = resolve));

  constructor() {
    afterNextRender(() => this.closeRef()?.nativeElement.focus());
  }

  close(): void {
    this.closeFn?.();
  }

  /** Tab or Shift+Tab leaving the iframe lands on a sentinel, which sends focus back to Fechar. */
  focusClose(): void {
    this.closeRef()?.nativeElement.focus();
  }

  /** Keeps Tab inside the dialog (WCAG 2.1.2): cycles between the video frame and Fechar. */
  onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab') return;
    const focusables = [this.frameRef()?.nativeElement, this.closeRef()?.nativeElement]
      .filter((el): el is HTMLElement => !!el);
    if (focusables.length < 2) return;
    event.preventDefault();
    const index = focusables.indexOf(document.activeElement as HTMLElement);
    // Focus is outside the dialog (not on the frame or Fechar): route it to Fechar.
    if (index < 0) {
      focusables[focusables.length - 1].focus();
      return;
    }
    const next = event.shiftKey
      ? (index === 0 ? focusables.length - 1 : index - 1)
      : (index === focusables.length - 1 ? 0 : index + 1);
    focusables[next].focus();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }
}

/** Opens the tutorial dialog. Focus returns to `opener` (the trigger button) on close. */
export function openTutorial(injector: Injector, opener: HTMLElement | null): Promise<void> {
  const appRef = injector.get<ApplicationRef>(ApplicationRef);
  const envInjector = injector.get<EnvironmentInjector>(EnvironmentInjector);
  const componentRef = createComponent(TutorialDialog, { environmentInjector: envInjector });
  appRef.attachView(componentRef.hostView);
  const element = componentRef.location.nativeElement as HTMLElement;
  document.body.appendChild(element);
  // Make the page behind the dialog unreachable; keep anything that was already inert as it was.
  const inerted = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el !== element && !el.hasAttribute('inert'),
  );
  inerted.forEach((el) => el.setAttribute('inert', ''));
  return componentRef.instance.closed.finally(() => {
    appRef.detachView(componentRef.hostView);
    componentRef.destroy();
    element.remove();
    inerted.forEach((el) => el.removeAttribute('inert'));
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
}
