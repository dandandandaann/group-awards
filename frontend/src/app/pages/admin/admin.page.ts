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
    <h1>Administração</h1>
    <h2 class="caps-label section-label">Usuários</h2>
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <div class="ma-table-scroll">
      <table data-testid="users-table">
      <thead>
        <tr>
          <th><span class="caps-label">E-mail</span></th><th><span class="caps-label">Nome</span></th><th><span class="caps-label">Status</span></th><th><span class="caps-label">Awards</span></th><th><span class="caps-label">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        @for (user of users(); track user.id) {
          <tr>
            <td class="email">{{ user.email }}</td>
            <td>{{ user.displayName }}</td>
            <td>
              @if (user.isBanned) { <span class="badge" data-status="banned">Banido</span> }
              @if (user.isGlobalAdmin) { <span class="badge" data-status="admin">Admin</span> }
              @if (!user.isBanned && !user.isGlobalAdmin) { <span class="badge" data-status="active">Ativo</span> }
            </td>
            <td class="awards">{{ user.awardCount }}</td>
            <td class="actions">
              @if (user.isBanned) {
                <button class="btn btn-ghost" (click)="unban(user)">Desbanir</button>
              } @else {
                <button class="btn btn-danger" (click)="ban(user)">Banir</button>
              }
              <button class="btn btn-ghost" (click)="resetPassword(user)">Resetar senha</button>
              @if (user.isGlobalAdmin) {
                <button class="btn btn-ghost" (click)="setAdmin(user, false)">Remover admin</button>
              } @else {
                <button class="btn btn-ghost" (click)="setAdmin(user, true)">Promover a admin</button>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
    </div>
  `,
  styles: `
    /* Scroll container keeps a wide table from forcing the page itself to
       scroll horizontally on small viewports. */
    .ma-table-scroll {
      overflow-x: auto;
      border-radius: var(--radius-md);
    }
    .ma-table-scroll::-webkit-scrollbar { height: 8px; }
    .ma-table-scroll::-webkit-scrollbar-track { background: var(--color-paper-deep); }
    .ma-table-scroll::-webkit-scrollbar-thumb {
      background: var(--color-navy-soft);
      border-radius: 999px;
    }
    .ma-table-scroll {
      scrollbar-width: thin;
      scrollbar-color: var(--color-navy-soft) var(--color-paper-deep);
    }

    .section-label { font-family: var(--font-body); font-size: var(--text-xs); font-weight: 600;
      letter-spacing: var(--tracking-caps); text-transform: uppercase; color: var(--ink-soft);
      margin-bottom: var(--space-4); }

    table { border-collapse: collapse; width: 100%; background: var(--color-paper-raised);
      border: 1px solid var(--color-navy-line); border-radius: var(--radius-md);
      overflow: hidden; box-shadow: var(--shadow-paper); }

    th { text-align: left; padding: var(--space-2) var(--space-4);
      border-bottom: 2px solid var(--color-navy); background: var(--color-paper-deep); }

    td { padding: var(--space-3) var(--space-4); text-align: left;
      border-bottom: 1px solid rgba(27, 36, 64, 0.12); vertical-align: middle; }
    tbody tr:last-child td { border-bottom: none; }
    tbody tr { transition: background-color var(--dur-fast) var(--ease-settle); }
    tbody tr:hover { background-color: rgba(27, 36, 64, 0.03); }

    .email { font-size: var(--text-sm); color: var(--ink-soft); }
    .awards { font-variant-numeric: tabular-nums; }

    .badge { display: inline-flex; align-items: center; gap: var(--space-1);
      font-size: var(--text-xs); font-weight: 600; letter-spacing: 0.06em;
      text-transform: uppercase; padding: 0.15rem 0.55rem;
      border-radius: var(--radius-sm); border: 1px solid currentColor; }
    .badge::before { content: ''; width: 6px; height: 6px; border-radius: 50%;
      background: currentColor; }
    .badge[data-status='banned'] { color: var(--state-error); background: var(--state-error-bg); }
    .badge[data-status='admin'] { color: var(--color-gold-ink); background: var(--color-paper); }
    .badge[data-status='active'] { color: var(--state-success); background: var(--state-success-bg); }

    .actions { display: flex; gap: var(--space-1); flex-wrap: wrap; }
    .actions .btn { padding: 0.25rem 0.6rem; font-size: var(--text-xs); }

    .error { color: var(--state-error); background: var(--state-error-bg);
      border: 1px solid var(--color-crimson); border-radius: var(--radius-md);
      padding: var(--space-2) var(--space-4); }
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
