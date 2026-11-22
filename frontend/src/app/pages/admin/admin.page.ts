import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  isBanned: boolean;
  isGlobalAdmin: boolean;
  createdAt: string;
  awardCount: number;
}

@Component({
  selector: 'app-admin',
  imports: [FormsModule],
  template: `
    <section class="admin">
      <header class="letterhead">
        <h1>Administração</h1>
      </header>
      <h2 class="register-title">Usuários</h2>

      <div class="admin-toast" role="alert" [class.visible]="error()">{{ error() }}</div>

      <div class="ma-table-scroll">
        <table class="register" data-testid="users-table">
          <thead>
            <tr>
              <th scope="col">E-mail</th>
              <th scope="col">Nome</th>
              <th scope="col">Status</th>
              <th scope="col" class="num">Awards</th>
              <th scope="col" class="num">Cadastro</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr>
                <td class="email">{{ user.email }}</td>
                <td class="name">{{ user.displayName }}</td>
                <td class="status">
                  @if (user.isBanned) { <span class="ticket" data-status="banned">Banido</span> }
                  @if (user.isGlobalAdmin) { <span class="ticket" data-status="admin">Admin</span> }
                  @if (!user.isBanned && !user.isGlobalAdmin) { <span class="ticket" data-status="active">Ativo</span> }
                </td>
                <td class="num">{{ user.awardCount }}</td>
                <td class="num date">{{ formatDate(user.createdAt) }}</td>
                <td>
                  <div class="actions">
                    @if (user.isBanned) {
                      <button class="btn btn-secondary btn-sm" (click)="unban(user)">Desbanir</button>
                    } @else {
                      <button class="btn btn-danger btn-sm" (click)="ban(user)">Banir</button>
                    }
                    <button class="btn btn-ghost btn-sm" (click)="resetPassword(user)">Resetar senha</button>
                    @if (user.isGlobalAdmin) {
                      <button class="btn btn-ghost btn-sm" (click)="setAdmin(user, false)">Remover admin</button>
                    } @else {
                      <button class="btn btn-ghost btn-sm" (click)="setAdmin(user, true)">Promover a admin</button>
                    }
                  </div>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: `
    .admin { max-width: 62rem; margin: 0 auto; }

    .letterhead {
      padding-bottom: var(--space-4);
      margin-bottom: var(--space-6);
      border-bottom: 5px double var(--ga-accent);
    }

    .letterhead h1 { margin: 0; font-size: clamp(2.25rem, 5vw, 3.25rem); }

    .register-title {
      font-size: clamp(1.625rem, 4vw, 2.25rem);
      margin: 0 0 var(--space-4);
    }

    /* The hotel register: a ruled ledger on cream stock.
       The scroll container keeps a wide table from scrolling the page. */
    .ma-table-scroll {
      overflow-x: auto;
      background: var(--ga-paper);
      border: 1px solid var(--ga-line);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-paper);
    }

    .register {
      width: 100%;
      min-width: 56rem;
      border-collapse: collapse;
    }

    th {
      text-align: left;
      padding: var(--space-4) var(--space-4) var(--space-3);
      font-family: var(--font-body);
      font-size: var(--text-xs);
      font-weight: 600;
      line-height: 1.2;
      letter-spacing: var(--tracking-caps);
      text-transform: uppercase;
      color: var(--ga-accent);
      border-bottom: 4px double var(--ga-accent);
      white-space: nowrap;
    }

    td {
      padding: var(--space-3) var(--space-4);
      text-align: left;
      vertical-align: middle;
      border-bottom: 1px solid var(--ga-line);
    }

    tbody tr:last-child td { border-bottom: 0; }
    tbody tr { transition: background-color var(--dur-fast) var(--ease-settle); }
    tbody tr:hover { background-color: var(--ga-paper-deep); }

    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .email { font-size: var(--text-sm); color: var(--ga-ink-soft); white-space: nowrap; }
    .name { font-family: var(--font-display); font-variation-settings: var(--wonk); font-weight: 600; font-size: var(--text-md); white-space: nowrap; }
    .date { font-size: var(--text-sm); color: var(--ga-ink-soft); }

    .status { white-space: nowrap; }
    .status .ticket { padding: 0.45rem 0.95rem 0.4rem; font-size: 0.625rem; letter-spacing: 0.16em; }
    .status .ticket + .ticket { margin-left: var(--space-1); }
    .ticket[data-status='banned'] { background: var(--ga-accent); color: var(--ga-cream); }
    .ticket[data-status='admin'] { background: var(--ga-mustard); color: var(--ga-mustard-ink); }
    .ticket[data-status='active'] { background: var(--ga-mint); color: var(--ga-mint-ink); }

    .actions { display: flex; gap: var(--space-1); flex-wrap: nowrap; }
    .actions .btn { white-space: nowrap; }

    /* Action errors float over the page instead of pushing the register down */
    .admin-toast {
      position: fixed;
      top: var(--space-5);
      right: var(--space-5);
      z-index: 50;
      max-width: min(24rem, calc(100vw - 2 * var(--space-4)));
      padding: var(--space-3) var(--space-5);
      background: var(--ga-accent);
      color: var(--ga-cream);
      font-size: var(--text-sm);
      border-radius: var(--radius-xs);
      box-shadow: var(--shadow-lifted);
      opacity: 0;
      transform: translateY(-6px);
      pointer-events: none;
      transition: opacity var(--dur-base) var(--ease-settle), transform var(--dur-base) var(--ease-settle);
    }

    .admin-toast.visible { opacity: 1; transform: none; }

    @media (prefers-reduced-motion: reduce) {
      .admin-toast { transition: none; transform: none; }
    }

    @media (max-width: 560px) {
      .letterhead { margin-bottom: var(--space-5); }
      .admin-toast { top: var(--space-3); right: var(--space-4); }
      .actions .btn { min-height: 2.5rem; }
    }
  `,
})
export class AdminPage implements OnInit {
  users = signal<AdminUser[]>([]);
  error = signal('');

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.api.adminUsers().subscribe({
      next: (users) => this.users.set(users),
      error: (err) => this.error.set(err.error?.error ?? 'Erro ao carregar usuários.'),
    });
  }

  formatDate(iso: string): string {
    const date = new Date(iso);
    return isNaN(date.getTime()) ? '—' : date.toLocaleDateString('pt-BR');
  }

  ban(user: AdminUser): void {
    this.api.banUser(user.id).subscribe({ next: () => this.refresh() });
  }

  unban(user: AdminUser): void {
    this.api.unbanUser(user.id).subscribe({ next: () => this.refresh() });
  }

  resetPassword(user: AdminUser): void {
    const newPassword = prompt(`Nova senha para ${user.email}:`);
    if (!newPassword) return;
    this.api.resetPassword(user.id, newPassword).subscribe({
      next: () => this.error.set(''),
      error: (err) => this.error.set(err.error?.error ?? 'Erro ao resetar senha (mín. 6 caracteres).'),
    });
  }

  setAdmin(user: AdminUser, isGlobalAdmin: boolean): void {
    this.api.setGlobalAdmin(user.id, isGlobalAdmin).subscribe({
      next: () => this.refresh(),
      error: (err) => this.error.set(err.error?.error ?? 'Erro ao alterar admin.'),
    });
  }
}
