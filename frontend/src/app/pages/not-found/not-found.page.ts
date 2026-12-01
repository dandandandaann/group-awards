import { Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="envelope-card" aria-labelledby="not-found-title">
      <img class="lost-seal" src="wax-seal.svg" alt="" width="72" height="72" />
      <p class="label">Erro 404</p>
      <h1 id="not-found-title">Envelope extraviado</h1>
      <p class="deadpan lost-line">A categoria que você procura não foi indicada este ano.</p>
      <a class="btn btn-primary" routerLink="/">Voltar ao salão</a>
    </section>
  `,
  styles: `
    .envelope-card { text-align: center; }
    .lost-seal {
      position: relative;
      z-index: 1;
      display: block;
      margin: 0 auto var(--space-3);
      transform: rotate(-8deg);
      animation: seal-drop 600ms var(--ease-settle) both;
    }
    .label, h1 { position: relative; z-index: 1; }
    .lost-line {
      position: relative;
      z-index: 1;
      margin: 0 auto var(--space-6);
      max-width: 30ch;
      color: var(--ga-ink-soft);
    }
    .btn { position: relative; z-index: 1; width: auto; margin-top: 0; }
    @keyframes seal-drop {
      from { opacity: 0; transform: translateY(-16px) rotate(-20deg); }
      to { opacity: 1; transform: translateY(0) rotate(-8deg); }
    }
    @media (prefers-reduced-motion: reduce) {
      .lost-seal { animation: none; }
    }
  `,
})
export class NotFoundPage {
  constructor() {
    inject(Title).setTitle('Página não encontrada · Group Awards');
  }
}
