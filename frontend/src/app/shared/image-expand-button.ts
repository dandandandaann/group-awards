import { Component, input } from '@angular/core';
import { ImageViewer } from './image-viewer';

/**
 * Round "expand" button that opens a photo in the shared ImageViewer.
 * It is often placed inside a label (radio card), so the click never
 * reaches the parent. Positions itself absolutely in the nearest
 * positioned ancestor.
 */
@Component({
  selector: 'app-image-expand-button',
  host: { style: 'display: contents' },
  template: `
    <button type="button" class="va-expand" [attr.aria-label]="'Ver imagem de ' + alt() + ' em tela cheia'"
      (click)="expand($event)">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9 7M2.5 13.5 7 9" />
      </svg>
    </button>
  `,
  styles: `
    .va-expand {
      position: absolute; right: -8px; top: -4px; width: 26px; height: 26px; padding: 0; display: grid; place-items: center;
      border: 1px solid var(--ga-line-strong); border-radius: 50%; background: var(--ga-paper); color: var(--ga-accent);
      box-shadow: var(--shadow-paper); cursor: zoom-in;
    }
    .va-expand::after { content: ''; position: absolute; inset: -7px; }
    .va-expand:focus-visible { border-radius: 50%; }
    .va-expand svg { width: 12px; height: 12px; }
  `,
})
export class ImageExpandButton {
  readonly src = input.required<string>();
  readonly alt = input.required<string>();
  readonly viewer = input.required<ImageViewer | undefined>();

  expand(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.viewer()?.open(this.src(), this.alt(), event.currentTarget as HTMLElement);
  }
}
