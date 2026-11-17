import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="auth-card">
      <h1>Criar conta</h1>
      <p class="error" data-testid="register-error">{{ error() }}</p>
      <form (ngSubmit)="submit()">
        <label>Nome de exibição
          <input type="text" [(ngModel)]="displayName" name="displayName" required />
        </label>
        <label>E-mail
          <input type="email" [(ngModel)]="email" name="email" required />
        </label>
        <label>Senha
          <input type="password" [(ngModel)]="password" name="password" required minlength="6" />
        </label>
        <button type="submit" [disabled]="busy()">Criar conta</button>
      </form>
      <p>Já tem conta? <a routerLink="/login" [queryParams]="{ redirect: route.snapshot.queryParamMap.get('redirect') ?? null }">Entrar</a></p>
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
export class RegisterPage {
  displayName = signal('');
  email = signal('');
  password = signal('');
  error = signal('');
  busy = signal(false);

  constructor(private auth: AuthService, private router: Router, public route: ActivatedRoute) {}

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.auth.register(this.email(), this.password(), this.displayName()).subscribe({
      next: () => this.navigateAfterAuth(),
      error: (err) => {
        this.error.set(err.status === 409
          ? 'Este e-mail já está cadastrado.'
          : err.error?.error ?? 'Não foi possível criar a conta.');
        this.busy.set(false);
      },
    });
  }

  private navigateAfterAuth(): void {
    const redirect = this.route.snapshot.queryParamMap.get('redirect');
    if (redirect && redirect.startsWith('/')) {
      this.router.navigateByUrl(redirect);
    } else {
      this.router.navigate(['/']);
    }
  }
}
