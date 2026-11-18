import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-register',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="envelope-card" aria-labelledby="register-title">
      <span class="caps-label" aria-hidden="true">Cerimônia privada</span>
      <h1 id="register-title">Criar conta</h1>
      <p class="error" data-testid="register-error" [class.visible]="error()">
        {{ error() }}
      </p>
      <form (ngSubmit)="submit()">
        <label>
          <span class="caps-label">Nome de exibição</span>
          <input class="input" type="text" [(ngModel)]="displayName" name="displayName" required />
        </label>
        <label>
          <span class="caps-label">E-mail</span>
          <input class="input" type="email" [(ngModel)]="email" name="email" required />
        </label>
        <label>
          <span class="caps-label">Senha</span>
          <input class="input" type="password" [(ngModel)]="password" name="password" required minlength="6" />
        </label>
        <button class="btn btn-primary" type="submit" [disabled]="busy()">
          {{ busy() ? 'Criando…' : 'Criar conta' }}
        </button>
      </form>
      <p class="switch-line">
        Já tem conta?
        <a routerLink="/login" [queryParams]="{ redirect: route.snapshot.queryParamMap.get('redirect') ?? null }">Entrar</a>
      </p>
    </section>
  `,
  styles: `
    .envelope-card {
      max-width: 24rem;
      margin: 4rem auto;
      padding: var(--space-7) var(--space-6) var(--space-6);
      background:
        linear-gradient(180deg, rgba(201, 162, 39, 0.07) 0%, transparent 38%),
        var(--color-paper-raised);
      border: 1px solid #ddd5c4;
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lifted);
      animation: card-settle var(--dur-slow) var(--ease-settle) both;
    }

    @keyframes card-settle {
      from {
        opacity: 0;
        transform: translateY(14px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .envelope-card {
        animation: none;
      }
    }

    h1 {
      font-size: var(--text-2xl);
      margin-bottom: var(--space-2);
    }

    .caps-label + h1 {
      margin-top: 0;
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      margin-top: var(--space-5);
    }

    label {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    label .caps-label {
      margin-bottom: 0;
    }

    .btn {
      margin-top: var(--space-2);
      width: 100%;
    }

    .error {
      color: var(--state-error);
      font-size: var(--text-sm);
      margin: 0;
      min-height: 1.4em;
      opacity: 0;
      transition: opacity var(--dur-base) var(--ease-settle);
    }

    .error.visible {
      opacity: 1;
    }

    .switch-line {
      margin: var(--space-5) 0 0;
      font-size: var(--text-sm);
      color: var(--ink-soft);
      text-align: center;
    }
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
