import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1>Entrar</h1>
      <p class="error" data-testid="login-error">{{ error() }}</p>
      <form (ngSubmit)="submit()">
        <label>E-mail
          <input type="email" [(ngModel)]="email" name="email" required />
        </label>
        <label>Senha
          <input type="password" [(ngModel)]="password" name="password" required />
        </label>
        <button type="submit" [disabled]="busy()">Entrar</button>
      </form>
      <p>Não tem conta? <a routerLink="/registrar">Criar conta</a></p>
    </section>
  `,
  styles: `
    .auth-card { max-width: 24rem; margin: 3rem auto; padding: 2rem;
      border: 1px solid #ddd; border-radius: 8px; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: 0.25rem; }
    .error { color: #c0392b; min-height: 1.2em; }
  `,
})
export class LoginPage {
  email = signal('');
  password = signal('');
  error = signal('');
  busy = signal(false);

  constructor(private auth: AuthService, private router: Router) {}

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email(), this.password()).subscribe({
      next: () => this.router.navigate(['/']),
      error: (err) => {
        this.error.set(err.status === 403
          ? 'Esta conta está banida.'
          : 'Credenciais inválidas.');
        this.busy.set(false);
      },
    });
  }
}
