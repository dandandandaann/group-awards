import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="envelope-card" aria-labelledby="login-title">
      <span class="caps-label" aria-hidden="true">Cerimônia privada</span>
      <h1 id="login-title">Entrar</h1>
      <p class="error" data-testid="login-error" [class.visible]="error()">
        {{ error() }}
      </p>
      <form (ngSubmit)="submit()">
        <label>
          <span class="caps-label">E-mail</span>
          <input class="input" type="email" [(ngModel)]="email" name="email" required />
        </label>
        <label>
          <span class="caps-label">Senha</span>
          <input class="input" type="password" [(ngModel)]="password" name="password" required />
        </label>
        <button class="btn btn-primary" type="submit" [disabled]="busy()">
          {{ busy() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
      <p class="switch-line">
        Não tem conta?
        <a routerLink="/registrar" [queryParams]="{ redirect: route.snapshot.queryParamMap.get('redirect') ?? null }">Criar conta</a>
      </p>
    </section>
  `,
})
export class LoginPage {
  email = signal('');
  password = signal('');
  error = signal('');
  busy = signal(false);

  constructor(private auth: AuthService, private router: Router, public route: ActivatedRoute) {}

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email(), this.password()).subscribe({
      next: () => this.navigateAfterAuth(),
      error: (err) => {
        this.error.set(err.status === 403
          ? 'Esta conta está banida.'
          : 'Credenciais inválidas.');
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
