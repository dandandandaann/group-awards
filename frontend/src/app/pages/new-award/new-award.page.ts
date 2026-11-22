import { Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { apiErrorMessage } from '../../shared/api-error';

@Component({
  selector: 'app-new-award',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="new-award">
      <header class="title-card title-card--compact">
        <div class="crest" aria-hidden="true">
          <span class="ga-icon ga-star"></span><span class="ga-icon ga-star"></span><span class="ga-icon ga-star"></span>
        </div>
        <h1>Novo award</h1>
      </header>

      <div class="form-card">
        <form (ngSubmit)="submit()" novalidate>
          <div>
            <label class="field-label" for="award-title">Título</label>
            <input #titleInput class="input" type="text" id="award-title" [(ngModel)]="title" name="title" required
                   [attr.aria-invalid]="titleError() ? 'true' : null"
                   [attr.aria-describedby]="titleError() ? 'award-title-error' : null"
                   (ngModelChange)="titleError.set('')" />
            @if (titleError()) {
              <p class="field-error" id="award-title-error" data-testid="new-award-title-error">{{ titleError() }}</p>
            }
          </div>
          <div>
            <label class="field-label" for="award-description">Descrição</label>
            <textarea class="textarea" id="award-description" [(ngModel)]="description" name="description" rows="3"></textarea>
          </div>
          <div>
            <label class="field-label" for="award-slug">Link (slug) <span class="optional">opcional</span></label>
            <input class="input" type="text" id="award-slug" [(ngModel)]="slug" name="slug"
                   maxlength="60" autocapitalize="off" spellcheck="false" placeholder="ex.: oscar-da-familia"
                   aria-describedby="award-slug-hint" />
            <p class="hint" id="award-slug-hint" data-testid="new-award-slug-preview">
              @if (normalizedSlug()) {
                Link final: <code class="slug-preview">/awards/{{ normalizedSlug() }}</code>
              } @else {
                Deixe em branco para gerar a partir do título. Não pode ser alterado depois.
              }
            </p>
          </div>
          <p class="error" data-testid="new-award-error" aria-live="polite" [class.visible]="error()">{{ error() }}</p>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="busy()">
              {{ busy() ? 'Criando…' : 'Criar award' }}
            </button>
            <a routerLink="/" class="btn btn-ghost">Cancelar</a>
          </div>
        </form>
      </div>
    </section>
  `,
  styles: `
    .new-award { max-width: 35rem; margin: 0 auto; }

    .title-card--compact { position: relative; z-index: 1; }

    /* Cream form card tucked under the hotel sign */
    .form-card {
      position: relative;
      margin: -6px 0 0;
      padding: var(--space-6) var(--space-6) var(--space-5);
      background: var(--ga-paper);
      border: 1px solid var(--ga-line);
      border-top: 0;
      border-radius: 0 0 var(--radius-md) var(--radius-md);
      box-shadow: var(--shadow-paper);
    }

    form {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .optional {
      margin-left: var(--space-1);
      font-weight: 400;
      letter-spacing: 0.08em;
      text-transform: none;
      color: var(--ga-ink-soft);
      opacity: 0.8;
    }

    .hint {
      margin: var(--space-2) 0 0;
      font-size: var(--text-sm);
      line-height: 1.45;
      color: var(--ga-ink-soft);
      overflow-wrap: anywhere;
    }

    .slug-preview {
      font-family: var(--font-body);
      font-weight: 600;
      color: var(--ga-accent);
      background: var(--ga-paper-deep);
      padding: 0.1rem 0.4rem;
      border-radius: var(--radius-xs);
    }

    .error {
      margin: calc(var(--space-2) * -1) 0 calc(var(--space-3) * -1);
      min-height: 1.4em;
      font-size: var(--text-sm);
      line-height: 1.4;
      color: var(--ga-error);
      opacity: 0;
      transition: opacity var(--dur-base) var(--ease-settle);
    }

    .error.visible { opacity: 1; }

    .form-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding-top: var(--space-4);
      border-top: 1px solid var(--ga-gold);
    }

    .form-actions .btn-primary { flex: 1; }

    @media (max-width: 560px) {
      .form-card { padding: var(--space-5) var(--space-4) var(--space-4); }
      .form-actions { flex-direction: column; align-items: stretch; }
      .form-actions .btn { min-height: 2.75rem; }
    }
  `,
})
export class NewAwardPage {
  title = signal('');
  description = signal('');
  // Blank = automatic; the API trims/lowercases the same way and has the final say on validity.
  slug = signal('');
  normalizedSlug = computed(() => this.slug().trim().toLowerCase());
  error = signal('');
  titleError = signal('');
  busy = signal(false);

  private titleInput = viewChild<ElementRef<HTMLInputElement>>('titleInput');

  constructor(private api: ApiService, private router: Router) {}

  async submit(): Promise<void> {
    this.error.set('');
    if (!this.title().trim()) {
      this.titleError.set('Informe o título.');
      this.titleInput()?.nativeElement.focus();
      return;
    }
    this.titleError.set('');
    this.busy.set(true);
    this.api.createAward(this.title(), this.description() || null, this.normalizedSlug() || null).subscribe({
      next: (award) => this.router.navigate(['/awards', award.slug, 'gerenciar']),
      error: (err) => {
        this.error.set(apiErrorMessage(err, 'Não foi possível criar o award.'));
        this.busy.set(false);
      },
    });
  }
}
