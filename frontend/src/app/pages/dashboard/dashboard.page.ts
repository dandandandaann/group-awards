import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, Award, VotedAward } from '../../core/api.service';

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
      <div class="header-row">
        <div class="heading">
          <span class="caps-label">A cerimônia</span>
          <h1>Meus Awards</h1>
        </div>
        <a routerLink="/awards/novo" class="btn btn-primary">Criar award</a>
      </div>

      @if (loading()) {
        <div class="loading-state" data-testid="dashboard-loading">
          <div class="spinner"></div>
          <p class="loading-text">Carregando…</p>
        </div>
      } @else if (awards().length === 0) {
        <div class="empty-state" data-testid="dashboard-empty">
          <span class="caps-label">O envelope está vazio</span>
          <p>Você ainda não criou nenhum award.</p>
        </div>
      } @else {
        <ul class="award-shelf">
          @for (award of awards(); track award.id) {
            <li class="envelope" [attr.data-status]="statusKey(award.status)">
              <div class="envelope-liner envelope-liner--throat" aria-hidden="true"></div>
              <div class="envelope-flap" aria-hidden="true"></div>
              <div class="envelope-body">
                <div class="envelope-info">
                  <strong class="envelope-title">{{ award.title }}</strong>
                  <span class="badge" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
                </div>
                <div class="actions">
                  <a class="btn btn-ghost" [routerLink]="['/awards', award.slug, 'gerenciar']">Gerenciar</a>
                  <a class="btn btn-secondary" [routerLink]="['/awards', award.slug]">Ver</a>
                </div>
              </div>
            </li>
          }
        </ul>
      }

      @if (votedAwards().length > 0) {
        <div class="voted-section">
          <span class="caps-label">Sua cédula</span>
          <h2>Awards que você votou</h2>
          <ul class="award-shelf">
            @for (award of votedAwards(); track award.id) {
              <li class="envelope" [attr.data-status]="statusKey(award.status)">
                <div class="envelope-liner envelope-liner--throat" aria-hidden="true"></div>
                <div class="envelope-flap" aria-hidden="true"></div>
                <div class="envelope-body">
                  <div class="envelope-info">
                    <strong class="envelope-title">{{ award.title }}</strong>
                    <span class="badge" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
                    <span class="voted-meta">{{ award.votedCategoryCount }} de {{ award.categoryCount }} categorias votadas</span>
                  </div>
                  <div class="actions">
                    <a class="btn btn-secondary" [routerLink]="['/awards', award.slug]">Ver</a>
                  </div>
                </div>
              </li>
            }
          </ul>
        </div>
      }
    </section>
  `,
  styles: `
    .dashboard { max-width: 46rem; margin: 0 auto; padding: var(--space-7) var(--space-5); }

    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
    }

    .heading .caps-label { display: block; margin-bottom: var(--space-1); }
    .heading h1 { margin-bottom: 0; }

    /* --- Shelf of sealed envelopes --- */
    .award-shelf {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .envelope {
      position: relative;
      background: var(--color-paper-raised);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-paper);
      padding: var(--space-5);
      padding-top: calc(var(--space-5) + 1.5rem);
      overflow: hidden;
      transition: box-shadow var(--dur-base) var(--ease-settle),
        transform var(--dur-base) var(--ease-settle);
    }

    .envelope:hover {
      box-shadow: var(--shadow-lifted);
      transform: translateY(-2px);
    }

    /* Navy liner peeking from the throat; base pattern/positioning comes
       from styles.css (.envelope-liner--throat). Custom diagonal pattern: */
    .envelope-liner {
      background: var(--color-navy);
      background-image: repeating-linear-gradient(
        -45deg,
        var(--color-navy-soft) 0px, var(--color-navy-soft) 6px,
        var(--color-navy) 6px, var(--color-navy) 12px
      );
    }

    /* Paper flap folded down over the liner */
    .envelope-flap {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 1.5rem;
      background: var(--color-paper-raised);
      border-bottom: 1px solid var(--color-paper-line);
      clip-path: polygon(0 0, 100% 0, 100% 55%, 50% 100%, 0 55%);
    }

    /* Wax seal: crimson when sealed shut (draft / closed), gold foil when open */
    .envelope::after {
      content: '';
      position: absolute;
      top: 0.95rem;
      left: 50%;
      transform: translateX(-50%);
      width: 1.4rem;
      height: 1.4rem;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, var(--color-crimson), var(--color-crimson-deep));
      box-shadow: var(--shadow-seal);
      transition: background var(--dur-base) var(--ease-settle);
    }

    .envelope[data-status='open']::after {
      background: radial-gradient(circle at 35% 30%, var(--color-gold-soft), var(--color-gold-deep));
      box-shadow: 0 1px 2px rgba(27, 36, 64, 0.12), 0 6px 16px rgba(201, 162, 39, 0.3);
    }

    .envelope-body {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .envelope-info {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-2);
      min-width: 0;
    }

    .envelope-title {
      font-family: var(--font-display);
      font-weight: 400;
      font-size: var(--text-lg);
      color: var(--color-navy);
      line-height: var(--leading-tight);
      overflow-wrap: anywhere;
    }

    .actions {
      display: flex;
      gap: var(--space-2);
      flex-shrink: 0;
    }

    .loading-text { margin: 0; }

    .voted-section { margin-top: var(--space-7); }
    .voted-section .caps-label { display: block; margin-bottom: var(--space-1); }
    .voted-section h2 { margin: 0 0 var(--space-5); }

    .voted-meta {
      font-size: var(--text-sm);
      color: var(--ink-soft);
    }

    .empty-state p { margin: 0; }

    @media (max-width: 34rem) {
      .header-row { flex-direction: column; align-items: stretch; }
      .header-row .btn { justify-content: center; }
    }
  `,
})
export class DashboardPage implements OnInit {
  awards = signal<Award[]>([]);
  votedAwards = signal<VotedAward[]>([]);
  loading = signal(true);

  constructor(private api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.myAwards().subscribe({
      next: (awards) => {
        this.awards.set(awards);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    // Voted section is supplementary: on failure it stays empty, never breaks the owned shelf.
    this.api.votedAwards().subscribe({
      next: (voted) => this.votedAwards.set(voted),
      error: () => this.votedAwards.set([]),
    });
  }

  statusLabel(status: number): string {
    return StatusLabels[status] ?? '—';
  }

  statusKey(status: number): string {
    return StatusKeys[status] ?? 'draft';
  }
}
