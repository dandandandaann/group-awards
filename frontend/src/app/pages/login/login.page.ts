import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { apiErrorMessage } from '../../shared/api-error';
import { DESK_STYLES } from './desk-styles';

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="envelope-card" aria-labelledby="login-title">
      <div class="desk-crest" aria-hidden="true">
        <span class="ga-icon ga-star"></span><span class="ga-icon ga-star"></span><span class="ga-icon ga-star"></span>
      </div>
      <h1 id="login-title">Entrar</h1>
      <p class="deadpan desk-line">A recepção funciona 24 horas.</p>
      <form (ngSubmit)="submit()">
        <label>
          <span class="field-label">E-mail</span>
          <input class="input" type="email" [(ngModel)]="email" name="email" autocomplete="email" required />
        </label>
        <label>
          <span class="field-label">Senha</span>
          <input class="input" type="password" [(ngModel)]="password" name="password" autocomplete="current-password" required />
        </label>
        <button class="btn btn-primary" type="submit" [disabled]="busy()">
          {{ busy() ? 'Entrando…' : 'Entrar' }}
        </button>
        <p class="error" data-testid="login-error" aria-live="polite" [class.visible]="error()">{{ error() }}</p>
      </form>
      <p class="switch-line">
        Não tem conta?
        <a routerLink="/registrar" [queryParams]="{ redirect: route.snapshot.queryParamMap.get('redirect') ?? null }">Criar conta</a>
      </p>
    </section>
    <p class="privacy-link"><a routerLink="/sobre">Política de privacidade</a></p>
  `,
  styles: DESK_STYLES + `
    .envelope-card { margin-bottom: var(--space-3); }
    .privacy-link { display: block; max-width: none; margin: 0 auto var(--space-6); text-align: center; }
    .privacy-link a { font-size: 0.8125rem; color: var(--ga-ink-soft); }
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
          : err.status === 429
            ? apiErrorMessage(err, 'Muitas tentativas. Tente novamente em alguns minutos.')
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
