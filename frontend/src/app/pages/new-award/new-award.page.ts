import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';

@Component({
  selector: 'app-new-award',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="form-card">
      <h1>Novo award</h1>
      <p class="error">{{ error() }}</p>
      <form (ngSubmit)="submit()">
        <label>Título
          <input type="text" [(ngModel)]="title" name="title" required />
        </label>
        <label>Descrição
          <textarea [(ngModel)]="description" name="description" rows="3"></textarea>
        </label>
        <button type="submit" [disabled]="busy()">Criar</button>
        <a routerLink="/">Cancelar</a>
      </form>
    </section>
  `,
  styles: `
    .form-card { max-width: 28rem; margin: 3rem auto; padding: 2rem;
      border: 1px solid #ddd; border-radius: 8px; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: 0.25rem; }
    .error { color: #c0392b; min-height: 1.2em; }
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
