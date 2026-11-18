import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-new-award',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="form-card">
      <span class="caps-label">Nova correspondência</span>
      <h1>Novo award</h1>
      <p class="error" data-testid="new-award-error">{{ error() }}</p>
      <form (ngSubmit)="submit()">
        <div>
          <label class="field-label" for="award-title">Título</label>
          <input class="input" type="text" id="award-title" [(ngModel)]="title" name="title" required />
        </div>
        <div>
          <label class="field-label" for="award-description">Descrição</label>
          <textarea class="textarea" id="award-description" [(ngModel)]="description" name="description" rows="3"></textarea>
        </div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary" [disabled]="busy()">Criar</button>
          <a routerLink="/" class="btn btn-ghost">Cancelar</a>
        </div>
      </form>
    </section>
  `,
  styles: `
    .form-card {
      max-width: 30rem;
      margin: var(--space-7) auto;
      padding: var(--space-6);
      background: var(--color-paper-raised);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lifted);
    }

    .form-card .caps-label { display: block; margin-bottom: var(--space-2); }

    .form-card h1 { font-size: var(--text-2xl); margin-bottom: var(--space-3); }

    .error {
      color: var(--state-error);
      font-size: var(--text-sm);
      min-height: 1.2em;
      margin-bottom: var(--space-3);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .form-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin-top: var(--space-2);
    }
  `,
})
export class NewAwardPage {
  title = signal('');
  description = signal('');
  error = signal('');
  busy = signal(false);

  constructor(private api: ApiService, private router: Router) {}

  async submit(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    this.api.createAward(this.title(), this.description() || null).subscribe({
      next: (award) => this.router.navigate(['/awards', award.slug, 'gerenciar']),
      error: (err) => {
        this.error.set(err.error?.error ?? 'Não foi possível criar o award.');
        this.busy.set(false);
      },
    });
  }
}
