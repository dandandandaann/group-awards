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
