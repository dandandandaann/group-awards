import { Component, Injector, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, Award, VotedAward } from '../../core/api.service';
import { awardTone } from '../../shared/nominee-look';
import { openTutorial } from '../../shared/tutorial-dialog';

const StatusLabels: Record<number, string> = {
  0: 'Rascunho',
  1: 'Votação aberta',
  2: 'Votação encerrada',
};

const StatusKeys: Record<number, string> = {
  0: 'draft',
  1: 'open',
  2: 'closed',
};

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <section class="dashboard">
      <header class="letterhead">
        <h1>Meus Awards</h1>
        <a routerLink="/awards/novo" class="btn btn-primary">Criar award</a>
      </header>

      @if (loading()) {
        <div class="loading-state" data-testid="dashboard-loading">
          <div class="spinner"></div>
          <p class="loading-text">Carregando…</p>
        </div>
      } @else if (awards().length === 0) {
        <div class="empty-state" data-testid="dashboard-empty">
          <span class="empty-seal" aria-hidden="true"><span class="ga-icon ga-star"></span></span>
          <span class="caps-label">O envelope está vazio</span>
          <p class="deadpan">Você ainda não criou nenhum award.</p>
          @if (!failed()) {
            <button type="button" class="btn btn-secondary tutorial-btn" data-testid="tutorial-btn" (click)="openTutorial($event)">Como usar</button>
          }
        </div>
      } @else {
        <ul class="shelf">
          @for (award of awards(); track award.id) {
            <li [class]="'env-tile ' + tone(award.id)" [attr.data-status]="statusKey(award.status)">
              <span class="tile-seal" aria-hidden="true"><span class="ga-icon ga-star"></span></span>
              <h2 class="tile-name">{{ award.title }}</h2>
              <span class="ticket" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
              @if (award.isHidden) { <span class="ticket ticket--hidden" data-testid="hidden-badge">Oculto</span> }
              <div class="tile-actions">
                <a class="btn btn-ghost btn-sm" [routerLink]="['/awards', award.slug, 'gerenciar']">Gerenciar</a>
                <a class="btn btn-secondary btn-sm" [routerLink]="['/awards', award.slug]">Ver</a>
              </div>
            </li>
          }
        </ul>
      }

      @if (votedAwards().length > 0) {
        <section class="voted-section" aria-labelledby="voted-title">
          <h2 id="voted-title">Awards que você votou</h2>
          <ul class="shelf">
            @for (award of votedAwards(); track award.id) {
              <li [class]="'env-tile ' + tone(award.id)" [attr.data-status]="statusKey(award.status)">
                <span class="tile-seal" aria-hidden="true"><span class="ga-icon ga-star"></span></span>
                <h3 class="tile-name">{{ award.title }}</h3>
                <span class="ticket" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
                @if (award.isHidden) { <span class="ticket ticket--hidden" data-testid="hidden-badge">Oculto</span> }
                <span class="voted-meta">{{ award.votedCategoryCount }} de {{ award.categoryCount }} categorias votadas</span>
                <div class="tile-actions">
                  <a class="btn btn-secondary btn-sm" [routerLink]="['/awards', award.slug]">Ver</a>
                </div>
              </li>
            }
          </ul>
        </section>
      }
    </section>
  `,
  styles: `
    .dashboard { max-width: 62rem; margin: 0 auto; }

    /* Letterhead: title and the main action over a double red rule */
    .letterhead {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-4);
      padding-bottom: var(--space-4);
      margin-bottom: var(--space-6);
      border-bottom: 5px double var(--ga-accent);
    }

    .letterhead h1 {
      margin: 0;
      font-size: clamp(2.25rem, 5vw, 3.25rem);
    }

    .letterhead .btn { flex: none; }

    /* Shelf of pastel envelopes */
    .shelf {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr));
      gap: 22px;
    }

    .env-tile {
      min-height: 15rem;
      gap: var(--space-2);
      padding-left: var(--space-4);
      padding-right: var(--space-4);
      transition: transform var(--dur-slow) var(--ease-settle), box-shadow var(--dur-slow) var(--ease-settle);
    }

    .env-tile:hover {
      transform: translateY(-3px);
      box-shadow: 0 2px 4px rgba(43, 26, 28, 0.12), 0 16px 28px rgba(43, 26, 28, 0.16);
    }

    .tile-name {
      max-width: 100%;
      overflow-wrap: anywhere;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .env-tile .ticket {
      margin-top: var(--space-1);
      background: var(--ga-paper);
      color: var(--t-ink);
    }

    .env-tile .ticket[data-status='open'] { background: var(--ga-paper); color: var(--ga-mint-ink); }
    .env-tile .ticket[data-status='closed'] { background: var(--ga-accent); color: var(--ga-cream); }

    .env-tile .ticket--hidden { background: var(--ga-ink-soft); color: var(--ga-cream); }

    .voted-meta {
      font-size: var(--text-sm);
      line-height: 1.3;
      color: var(--ga-ink);
      font-variant-numeric: tabular-nums;
    }

    .tile-actions {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--space-2);
      margin-top: var(--space-2);
    }

    .tile-actions .btn { height: 2.25rem; padding-top: 0; padding-bottom: 0; }
    .tile-actions .btn-secondary { min-width: 5rem; }
    .tile-actions .btn-ghost { color: var(--ga-ink); }
    .tile-actions .btn-ghost:hover { background: rgba(43, 26, 28, 0.08); color: var(--ga-ink); }

    .loading-text { margin: 0; }

    .voted-section { margin-top: var(--space-8); }

    .voted-section h2 {
      font-size: clamp(1.625rem, 4vw, 2.25rem);
      margin: 0 0 var(--space-5);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--ga-gold);
    }

    /* Empty: a sealed, blank envelope */
    .empty-state {
      position: relative;
      padding-top: var(--space-8);
    }

    .empty-seal {
      position: absolute;
      top: var(--space-5);
      left: 50%;
      width: 34px;
      height: 34px;
      margin-left: -17px;
      border-radius: 50%;
      background: var(--ga-seal);
      color: var(--ga-cream);
      display: grid;
      place-items: center;
      box-shadow: var(--shadow-seal);
    }

    .empty-seal .ga-icon { width: 16px; height: 16px; }

    .tutorial-btn { margin-top: var(--space-5); }

    .empty-state .deadpan { margin: 0 auto; font-size: var(--text-lg); color: var(--ga-ink-soft); }

    @media (prefers-reduced-motion: reduce) {
      .env-tile, .env-tile:hover { transition: none; transform: none; }
    }

    @media (max-width: 560px) {
      .letterhead { flex-wrap: wrap; align-items: center; margin-bottom: var(--space-5); }
      .shelf { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .env-tile { min-height: 14rem; padding-left: 16px; padding-right: 16px; }
      /* Ticket inside a narrow tile: tighter tracking and padding so it clears the tile edges */
      .env-tile .ticket {
        max-width: 100%;
        padding-left: 0.7rem;
        padding-right: 0.7rem;
        letter-spacing: 0.06em;
        font-size: 0.5625rem;
      }
      /* Actions stack: Ver on top, Gerenciar below, both full width */
      .tile-actions { flex-direction: column; flex-wrap: nowrap; align-items: stretch; width: 100%; gap: 8px; }
      .tile-actions .btn { box-sizing: border-box; width: 100%; height: auto; min-height: 40px; padding-left: 0.6rem; padding-right: 0.6rem; }
      .tile-actions .btn-secondary { order: 1; min-width: 0; }
      .tile-actions .btn-ghost { order: 2; background: rgba(43, 26, 28, 0.06); }
      .voted-meta { font-size: var(--text-xs); }
      .voted-section { margin-top: var(--space-7); }
    }
  `,
})
export class DashboardPage implements OnInit {
  awards = signal<Award[]>([]);
  votedAwards = signal<VotedAward[]>([]);
  loading = signal(true);
  failed = signal(false);
  private injector = inject(Injector);

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.myAwards().subscribe({
      next: (awards) => {
        this.awards.set(awards);
        this.loading.set(false);
      },
      error: () => {
        this.failed.set(true);
        this.loading.set(false);
      },
    });
    // Voted section is supplementary: on failure it stays empty, never breaks the owned shelf.
    this.api.votedAwards().subscribe({
      next: (voted) => this.votedAwards.set(voted),
      error: () => this.votedAwards.set([]),
    });
  }

  openTutorial(event: Event): void {
    void openTutorial(this.injector, event.currentTarget as HTMLElement);
  }

  statusLabel(status: number): string {
    return StatusLabels[status] ?? '—';
  }

  /** One pastel per award id: the same award has the same color in both lists and for every user. */
  tone(id: string): string {
    return 'is-' + awardTone(id);
  }

  statusKey(status: number): string {
    return StatusKeys[status] ?? 'draft';
  }
}
