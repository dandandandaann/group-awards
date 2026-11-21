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
      background: rgba(10, 13, 24, 0.92);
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
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow-lifted);
    }

    .iv-close {
      position: absolute;
      top: var(--space-3);
      right: var(--space-3);
      min-height: 44px;
      padding: var(--space-2) var(--space-4);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-md);
      background: var(--color-paper-raised);
      color: var(--ink);
      font: inherit;
      font-size: var(--text-sm);
      font-weight: 600;
      cursor: pointer;
    }

    .iv-close:focus-visible { outline: none; box-shadow: var(--focus-ring); }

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
