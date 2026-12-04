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
          <iframe
            src="https://player.vimeo.com/video/1252734282?dnt=1"
            title="Como usar o Group Awards"
            allow="fullscreen; picture-in-picture"
            referrerpolicy="strict-origin-when-cross-origin"
          ></iframe>
        </div>
        <div class="actions">
          <button #closeBtn type="button" class="btn btn-primary" (click)="close()">Fechar</button>
        </div>
      </div>
    </div>
  `,
  host: {
    '(document:keydown.escape)': 'close()',
  },
})
export class TutorialDialog {
  private readonly closeRef = viewChild<ElementRef<HTMLElement>>('closeBtn');
  private closeFn: (() => void) | null = null;
  readonly closed = new Promise<void>((resolve) => (this.closeFn = resolve));

  constructor() {
    afterNextRender(() => this.closeRef()?.nativeElement.focus());
  }

  close(): void {
    this.closeFn?.();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }
}

/** Opens the tutorial dialog. Focus returns to the element that was focused (the trigger) on close. */
export function openTutorial(injector: Injector): Promise<void> {
  const appRef = injector.get<ApplicationRef>(ApplicationRef);
  const envInjector = injector.get<EnvironmentInjector>(EnvironmentInjector);
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const componentRef = createComponent(TutorialDialog, { environmentInjector: envInjector });
  appRef.attachView(componentRef.hostView);
  const element = componentRef.location.nativeElement as HTMLElement;
  document.body.appendChild(element);
  return componentRef.instance.closed.finally(() => {
    appRef.detachView(componentRef.hostView);
    componentRef.destroy();
    element.remove();
    if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
  });
}
