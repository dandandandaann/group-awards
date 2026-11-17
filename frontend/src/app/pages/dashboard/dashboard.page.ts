import { Component, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, Award } from '../../core/api.service';

const StatusLabels: Record<number, string> = {
  0: 'Rascunho',
  1: 'Votação aberta',
  2: 'Votação encerrada',
};

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  template: `
    <section>
      <div class="header-row">
        <h1>Meus Awards</h1>
        <a routerLink="/awards/novo" class="btn primary">Criar award</a>
      </div>
      @if (loading()) {
        <p>Carregando…</p>
      } @else if (awards().length === 0) {
        <p>Você ainda não criou nenhum award.</p>
      } @else {
        <ul class="award-list">
          @for (award of awards(); track award.id) {
            <li>
              <div>
                <strong>{{ award.title }}</strong>
                <span class="badge" [attr.data-status]="award.status">{{ statusLabel(award.status) }}</span>
              </div>
              <div class="actions">
                <a [routerLink]="['/awards', award.slug, 'gerenciar']">Gerenciar</a>
                <a [routerLink]="['/awards', award.slug]">Ver</a>
              </div>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    .header-row { display: flex; justify-content: space-between; align-items: center; }
    .award-list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 0.75rem; }
    .award-list li { border: 1px solid #ddd; border-radius: 8px; padding: 1rem;
      display: flex; justify-content: space-between; align-items: center; }
    .badge { margin-left: 0.5rem; padding: 0.15rem 0.5rem; border-radius: 999px;
      background: #eee; font-size: 0.8rem; }
    .btn { text-decoration: none; padding: 0.4rem 0.9rem; border-radius: 6px;
      border: 1px solid #ddd; }
    .btn.primary { background: #2563eb; color: white; border-color: #2563eb; }
  `,
})
export class DashboardPage implements OnInit {
  awards = signal<Award[]>([]);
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
  }

  statusLabel(status: number): string {
    return StatusLabels[status] ?? '—';
  }
}
