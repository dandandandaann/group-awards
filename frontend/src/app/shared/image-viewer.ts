import { Component, ElementRef, signal, viewChild } from '@angular/core';

/**
 * Fullscreen image viewer on a native modal <dialog>: showModal() gives the
 * top layer, inert background and Esc for free. Closes on Esc, "Fechar" and
 * backdrop click; locks page scroll and returns focus to the opener.
 */
@Component({
  selector: 'app-image-viewer',
  template: `
    <dialog #dialog class="iv-dialog" [attr.aria-label]="alt()"
      (click)="onDialogClick($event)" (close)="onClose()">
      <button type="button" class="iv-close" (click)="close()">Fechar</button>
      @if (src()) {
        <img class="iv-image" [src]="src()" [alt]="alt()" />
      }
    </dialog>
  `,
  styles: `
    .iv-dialog {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100dvh;
      max-width: none;
      max-height: none;
      margin: 0;
      padding: var(--space-7) var(--space-4) var(--space-4);
      box-sizing: border-box;
      border: 0;
      background: rgba(34, 20, 23, 0.92); /* --ga-floor at 92% */
      overflow: hidden;
    }

    .iv-dialog[open] {
      display: flex;
      align-items: center;
      justify-content: center;
      animation: iv-fade var(--dur-base) var(--ease-settle);
    }

    .iv-dialog::backdrop { background: transparent; }

    .iv-image {
      max-width: 100%;
      max-height: 100%;
      width: auto;
      height: auto;
      object-fit: contain;
      border-radius: var(--radius-xs);
      box-shadow: 0 0 0 6px var(--ga-paper), 0 18px 40px rgba(0, 0, 0, 0.4);
    }

    .iv-close {
      position: absolute;
      top: var(--space-3);
      right: var(--space-3);
      min-height: 44px;
      padding: 0.8rem 1.4rem 0.75rem;
      border: 0;
      border-radius: var(--radius-pill);
      background: var(--ga-cream);
      color: var(--ga-accent);
      font-family: var(--font-body);
      font-size: var(--text-sm);
      font-weight: 600;
      letter-spacing: 0.04em;
      line-height: 1;
      cursor: pointer;
      transition: background-color var(--dur-fast) var(--ease-settle), color var(--dur-fast) var(--ease-settle);
    }

    .iv-close:hover { background: var(--ga-paper-deep); color: var(--ga-accent-deep); }
    .iv-close:active { transform: translateY(1px); }
    .iv-close:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--ga-floor), 0 0 0 4px var(--ga-gold); }

    @keyframes iv-fade { from { opacity: 0; } }

    @media (prefers-reduced-motion: reduce) {
      .iv-dialog[open] { animation: none; }
    }
  `,
})
export class ImageViewer {
  src = signal('');
  alt = signal('');

  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private opener: HTMLElement | null = null;
  private prevOverflow = '';

  open(src: string, alt: string, opener?: HTMLElement | null): void {
    this.src.set(src);
    this.alt.set(alt);
    this.opener = opener ?? null;
    const el = this.dialog().nativeElement;
    if (el.open) return;
    this.prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    el.showModal();
    el.querySelector<HTMLButtonElement>('.iv-close')?.focus();
  }

  close(): void {
    const el = this.dialog().nativeElement;
    if (el.open) el.close();
  }

  /** Clicks on the dark area (the dialog box itself, not the image or button). */
  onDialogClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.close();
  }

  /** Fires for every close path (Esc, Fechar, backdrop). */
  onClose(): void {
    document.documentElement.style.overflow = this.prevOverflow;
    this.src.set('');
    this.opener?.focus();
    this.opener = null;
  }
}
