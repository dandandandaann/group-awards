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
    <h2>Usuários</h2>
    @if (error()) {
      <p class="error">{{ error() }}</p>
    }
    <table data-testid="users-table">
      <thead>
        <tr>
          <th>E-mail</th><th>Nome</th><th>Status</th><th>Awards</th><th>Ações</th>
        </tr>
      </thead>
      <tbody>
        @for (user of users(); track user.id) {
          <tr>
            <td>{{ user.email }}</td>
            <td>{{ user.displayName }}</td>
            <td>
              @if (user.isBanned) { Banido }
              @if (user.isGlobalAdmin) { Admin }
              @if (!user.isBanned && !user.isGlobalAdmin) { Ativo }
            </td>
            <td>{{ user.awardCount }}</td>
            <td class="actions">
              @if (user.isBanned) {
                <button class="btn" (click)="unban(user)">Desbanir</button>
              } @else {
                <button class="btn danger" (click)="ban(user)">Banir</button>
              }
              <button class="btn" (click)="resetPassword(user)">Resetar senha</button>
              @if (user.isGlobalAdmin) {
                <button class="btn" (click)="setAdmin(user, false)">Remover admin</button>
              } @else {
                <button class="btn" (click)="setAdmin(user, true)">Promover a admin</button>
              }
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  styles: `
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 0.5rem 0.75rem; text-align: left; }
    .actions { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .btn { padding: 0.25rem 0.6rem; border: 1px solid #ddd; border-radius: 6px;
      background: #f8f8f8; cursor: pointer; }
    .btn.danger { background: #dc2626; color: white; border-color: #dc2626; }
    .error { color: #c0392b; }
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
