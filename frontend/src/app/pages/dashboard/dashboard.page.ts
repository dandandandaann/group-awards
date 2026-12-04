import { Component, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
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
    <header class="dashboard-hero">
      <div class="hero-content">
        <h1>Meus <em>Awards</em></h1>
        <p>Crie uma premiação, convide a turma para votar e revele os vencedores no palco.</p>
        <a routerLink="/awards/novo" class="btn hero-action">
          <span class="action-icon plus" aria-hidden="true"></span>Criar award
        </a>
      </div>
    </header>

    <section class="award-section" aria-labelledby="owned-title">
      <div class="section-heading">
        <h2 id="owned-title">Suas premiações</h2>
        @if (!loading() && !loadError() && awards().length > 0) {
          <span class="award-count">{{ awards().length }} {{ awards().length === 1 ? 'award' : 'awards' }}</span>
        }
      </div>
      @if (loading()) {
        <div class="loading-state" data-testid="dashboard-loading" role="status">
          <div class="spinner"></div>
          <p>Carregando…</p>
        </div>
      } @else if (loadError()) {
        <div class="empty-state" role="alert">
          <p>Não foi possível carregar suas premiações.</p>
          <button class="btn btn-secondary" type="button" (click)="loadAwards()">Tentar novamente</button>
        </div>
      } @else if (awards().length === 0) {
        <div class="empty-state" data-testid="dashboard-empty">
          <p>Você ainda não criou nenhum award.</p>
          <a routerLink="/awards/novo" class="btn btn-secondary">Criar o primeiro award</a>
        </div>
      } @else {
        <ul class="award-grid">
          @for (award of awards(); track award.id) {
            <li class="award-card">
              <div class="award-card-body">
                <span class="ticket" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
                <h3>{{ award.title }}</h3>
                @if (award.description) { <p>{{ award.description }}</p> }
              </div>
              <div class="card-actions">
                <span class="award-meta">{{ award.categoryCount }} {{ award.categoryCount === 1 ? 'categoria' : 'categorias' }}</span>
                <a class="secondary-action" [routerLink]="['/awards', award.slug, 'gerenciar']">Gerenciar</a>
                <a class="card-open" [routerLink]="['/awards', award.slug]">Ver <span class="action-icon arrow" aria-hidden="true"></span></a>
              </div>
            </li>
          }
        </ul>
      }
    </section>

    @if (votedAwards().length > 0) {
      <section class="award-section" aria-labelledby="voted-title">
        <div class="section-heading"><h2 id="voted-title">Awards que você votou</h2></div>
        <ul class="award-grid">
          @for (award of votedAwards(); track award.id) {
            <li class="award-card">
              <div class="award-card-body">
                <span class="ticket" [attr.data-status]="statusKey(award.status)">{{ statusLabel(award.status) }}</span>
                <h3>{{ award.title }}</h3>
                @if (award.description) { <p>{{ award.description }}</p> }
              </div>
              <div class="card-actions">
                <span class="award-meta">{{ award.votedCategoryCount }} de {{ award.categoryCount }} categorias votadas</span>
                <a class="card-open" [routerLink]="['/awards', award.slug]">Ver <span class="action-icon arrow" aria-hidden="true"></span></a>
              </div>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styleUrl: './dashboard.page.css',
})
export class DashboardPage implements OnInit {
  awards = signal<Award[]>([]);
  votedAwards = signal<VotedAward[]>([]);
  loading = signal(true);
  loadError = signal(false);

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadAwards();
    this.api.votedAwards().subscribe({ next: (awards) => this.votedAwards.set(awards), error: () => this.votedAwards.set([]) });
  }

  loadAwards(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api.myAwards().subscribe({
      next: (awards) => {
        this.awards.set(awards);
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  statusLabel(status: number): string {
    return StatusLabels[status] ?? '—';
  }

  statusKey(status: number): string {
    return StatusKeys[status] ?? 'draft';
  }
}
