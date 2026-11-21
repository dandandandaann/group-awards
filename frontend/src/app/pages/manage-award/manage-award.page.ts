import { Component, ElementRef, Injector, OnInit, QueryList, ViewChildren, computed, inject, output, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, Category, CategoryResult, Nominee, Voter } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { confettiBurst } from '../../shared/confetti-burst';

@Component({
  selector: 'app-manage-award',
  imports: [FormsModule],
  // Note: shared envelope/reveal primitives live in styles.css; this
  // component keeps only owner-console-specific styles (now under the
  // 4 kB anyComponentStyle budget).
  templateUrl: './manage-award.page.html',
  styles: `
    .ma-page { max-width: 46rem; margin: 0 auto; padding: var(--space-7) var(--space-5); }

    /* ---------- Award header: the call sheet ---------- */
    .ma-header { margin-bottom: var(--space-6); }
    .ma-title {
      font-family: var(--font-display);
      font-size: var(--text-display);
      color: var(--color-navy);
      margin: 0 0 var(--space-1);
      line-height: var(--leading-tight);
    }
    .ma-description { color: var(--ink-soft); margin: 0 0 var(--space-4); }
    .ma-status-row { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; }

    .ma-backstage {
      display: flex; align-items: center; gap: var(--space-4);
      flex-wrap: wrap; margin-top: var(--space-5);
    }

    /* ---------- Share-link copy box ---------- */
    .ma-share {
      display: flex; align-items: center; gap: var(--space-3);
      flex-wrap: wrap;
      background: var(--color-paper-raised);
      border: 1px solid var(--color-gold);
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-paper);
      padding: var(--space-3) var(--space-4);
      margin: var(--space-4) 0 var(--space-5);
    }
    .ma-share-url {
      flex: 1; min-width: 12rem;
      font-size: var(--text-sm); color: var(--ink-soft);
      word-break: break-all;
    }
    .ma-copied { color: var(--color-gold-ink); font-weight: 600; font-size: var(--text-sm); }

    .ma-error {
      background: var(--state-error-bg);
      color: var(--state-error);
      border-radius: var(--radius-md);
      padding: var(--space-3) var(--space-4);
      margin: 0 0 var(--space-5);
      font-size: var(--text-sm);
    }

    /* ---------- Category cards as sealed envelopes ---------- */
    .ma-envelope {
      position: relative;
      background: var(--color-paper-raised);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-paper);
      padding: var(--space-5);
      margin-bottom: var(--space-5);
      overflow: hidden;
    }

    /* navy liner pattern lives in styles.css (.envelope-liner);
       this card opens when its category is revealed */

    /* wax seal has cracked — torn crimson edge lives in styles.css (.seal-crack) */

    .ma-envelope-head {
      display: flex; align-items: center; gap: var(--space-3);
      padding-bottom: var(--space-3);
      border-bottom: 1px dashed var(--color-paper-line-strong);
      margin-bottom: var(--space-4);
    }
    .ma-envelope-head h2 {
      flex: 1; margin: 0;
      font-family: var(--font-display);
      font-size: var(--text-xl);
      color: var(--color-navy);
    }
    .ma-envelope-actions { display: flex; gap: var(--space-2); }

    /* ---------- Nominee roster ---------- */
    .ma-roster { display: flex; flex-direction: column; gap: var(--space-2); position: relative; }
    .ma-nominee-row {
      display: flex; align-items: center; gap: var(--space-3);
      padding: var(--space-2) var(--space-3);
      border: 1px solid var(--color-paper-line-faint);
      border-radius: var(--radius-md);
      background: var(--color-paper);
    }
    .ma-nominee-row img {
      width: 44px; height: 44px;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-paper-line);
    }
    .ma-nominee-body { flex: 1; min-width: 5rem; }
    .ma-nominee-name { color: var(--ink); font-size: var(--text-md); }
    .ma-nominee-desc { color: var(--ink-soft); font-size: var(--text-xs); }
    .ma-nominee-actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }

    .ma-btn-sm { padding: 0.45rem 0.9rem; font-size: var(--text-xs); }

    .ma-roster-empty {
      color: var(--ink-faint);
      font-style: italic;
      margin: 0;
      font-size: var(--text-sm);
    }

    /* ---------- Add forms ---------- */
    .ma-new-form {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: var(--space-2);
      margin-top: var(--space-4);
    }
    .ma-new-form .input, .ma-new-form .textarea { width: 100%; }

    /* ---------- Reveal: the wax-seal action ----------
       Orchestration (unfold, row rise, gold rise) lives in styles.css
       (.reveal-unfold / .reveal-row / .reveal-gold). ---------- */
    .ma-seal-btn { position: relative; }

    .ma-seal-btn::before {
      content: '';
      width: 0.9rem; height: 0.9rem;
      border-radius: 50%;
      background: radial-gradient(circle at 38% 32%, var(--color-crimson-lift), var(--color-paper) 55%, var(--color-seal-porcelain));
      box-shadow: inset 0 -1px 2px rgba(0, 0, 0, 0.2);
    }

    /* ---------- Revealed winner display (Phase 4 grammar) ---------- */
    .ma-reveal-block { position: relative; }

    .ma-revealed-tag {
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: var(--tracking-caps);
      color: var(--color-gold-ink);
    }

    .ma-winner {
      position: relative; /* keeps the chip above the absolute .envelope-liner--interior */
      display: flex; align-items: center; gap: var(--space-3);
      margin-top: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border: 1px solid var(--color-gold);
      border-radius: var(--radius-md);
      background: var(--color-paper);
    }
    .ma-winner-name {
      font-family: var(--font-display);
      font-size: var(--text-lg);
      color: var(--color-gold-ink);
    }

    /* ---------- Voters panel ---------- */
    .ma-voters-note { color: var(--ink-soft); font-style: italic; margin: 0; }
    .ma-voter-count { color: var(--ink-soft); font-size: var(--text-xs); }

  `,
})
export class ManageAwardPage implements OnInit {
  award = signal<AwardDetail | null>(null);
  voters = signal<Voter[]>([]);
  results = signal<Map<string, CategoryResult>>(new Map());
  loading = signal(true);
  notFound = signal(false);
  error = signal('');
  copied = signal(false);
  justRevealedId = signal<string | null>(null);

  private readonly injector = inject(Injector);
  @ViewChildren('categoryCard') categoryCards!: QueryList<ElementRef<HTMLElement>>;

  newCategoryName = '';
  newNomineeNames: Record<string, string> = {};
  newNomineeDescriptions: Record<string, string> = {};

  readonly shareUrl = computed(() =>
    this.award() ? `${window.location.origin}/awards/${this.award()!.slug}` : '');
  readonly statusLabel = computed(() => {
    switch (this.award()?.status) {
      case 0: return 'Rascunho';
      case 1: return 'Votação aberta';
      case 2: return 'Votação encerrada';
      default: return '—';
    }
  });
  readonly statusKey = computed(() => {
    switch (this.award()?.status) {
      case 0: return 'draft';
      case 1: return 'open';
      case 2: return 'closed';
      default: return 'draft';
    }
  });

  readonly hasUnrevealed = computed(() =>
    !!this.award()?.categories.some((c) => !c.revealedAt));

  /** Owner or global admin controls status; other link holders only edit the structure. */
  readonly isOwner = computed(() => {
    const user = this.auth.currentUser();
    const award = this.award();
    return !!user && !!award && (user.id === award.ownerId || user.isGlobalAdmin);
  });

  private readonly auth = inject(AuthService);

  /** Fires after the owner opens voting, so a host page (the share link) can switch views. */
  readonly statusChanged = output<void>();

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.refresh(slug);
  }

  refresh(slug?: string): void {
    const target = slug ?? this.award()?.slug;
    if (!target) return;
    this.api.getAwardBySlug(target).subscribe({
      next: (award) => {
        this.award.set(award);
        this.loading.set(false);
        if (award.status !== 0 && this.isOwner()) {
          this.api.voters(award.id).subscribe((v) => this.voters.set(v));
          this.loadResults(award.slug);
        }
      },
      error: () => {
        this.notFound.set(true);
        this.loading.set(false);
      },
    });
  }

  private loadResults(slug: string): void {
    this.api.awardResults(slug).subscribe({
      next: (results) => {
        const map = new Map<string, CategoryResult>();
        for (const result of results) {
          map.set(result.categoryId, result);
        }
        this.results.set(map);
      },
    });
  }

  winnerNames(categoryId: string): string {
    const result = this.results().get(categoryId);
    if (!result) return '';
    return result.nominees
      .filter((n) => result.winnerIds.includes(n.id))
      .map((n) => n.name)
      .join(', ');
  }

  async copyLink(): Promise<void> {
    await navigator.clipboard.writeText(this.shareUrl());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  // ----- status transitions -----
  async openVoting(): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      'Abrir a votação trava a estrutura do award (categorias e indicados não poderão mais ser editados). Continuar?'))) {
      return;
    }
    this.withAward((a) =>
      this.api.openAward(a.id).subscribe({
        next: () => {
          this.refresh();
          this.statusChanged.emit();
        },
        error: (err) => this.error.set(err.error?.error ?? 'Erro ao abrir a votação.'),
      }));
  }

  async closeVoting(): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      'Fechar a votação impede novos votos e edições. Continuar?'))) {
      return;
    }
    this.withAward((a) =>
      this.api.closeAward(a.id).subscribe({
        next: () => this.refresh(),
        error: (err) => this.error.set(err.error?.error ?? 'Erro ao fechar a votação.'),
      }));
  }

  // ----- categories -----
  addCategory(): void {
    if (!this.newCategoryName.trim()) return;
    this.withAward((a) =>
      this.api.addCategory(a.id, this.newCategoryName).subscribe({
        next: () => {
          this.newCategoryName = '';
          this.refresh();
        },
        error: (err) => this.error.set(err.error?.error ?? 'Erro ao adicionar categoria.'),
      }));
  }

  renameCategory(category: Category): void {
    const name = prompt('Nome da categoria', category.name);
    if (!name?.trim()) return;
    this.api.updateCategory(category.id, name).subscribe({ next: () => this.refresh() });
  }

  async deleteCategory(category: Category): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      'Excluir esta categoria e todos os seus indicados?'))) {
      return;
    }
    this.api.deleteCategory(category.id).subscribe({ next: () => this.refresh() });
  }

  // ----- nominees -----
  addNominee(category: Category): void {
    const name = this.newNomineeNames[category.id]?.trim();
    if (!name) return;
    const description = this.newNomineeDescriptions[category.id]?.trim() || null;
    this.api.addNominee(category.id, name, description).subscribe({
      next: () => {
        this.newNomineeNames[category.id] = '';
        this.newNomineeDescriptions[category.id] = '';
        this.refresh();
      },
      error: (err) => this.error.set(err.error?.error ?? 'Erro ao adicionar indicado.'),
    });
  }

  editNominee(nominee: Nominee): void {
    const name = prompt('Nome do indicado', nominee.name);
    if (!name?.trim()) return;
    const description = prompt('Descrição (opcional)', nominee.description ?? '');
    this.api.updateNominee(nominee.id, name, description)
      .subscribe({ next: () => this.refresh() });
  }

  async deleteNominee(nominee: Nominee): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      `Excluir o indicado "${nominee.name}"?`))) {
      return;
    }
    this.api.deleteNominee(nominee.id).subscribe({ next: () => this.refresh() });
  }

  uploadImage(nominee: Nominee, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.api.uploadNomineeImage(nominee.id, file).subscribe({
      next: () => this.refresh(),
      error: (err) => this.error.set(err.error?.error ?? 'Erro no upload (jpg/png/webp, máx 2 MB).'),
    });
    input.value = '';
  }

  // ----- reveal -----
  async reveal(category: Category): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      'Revelar é permanente: os resultados desta categoria ficarão visíveis para todos. Continuar?'))) {
      return;
    }
    this.api.reveal(category.id).subscribe({
      next: () => {
        this.justRevealedId.set(category.id);
        const card = this.categoryCards?.find((el: ElementRef<HTMLElement>) =>
          el.nativeElement.getAttribute('data-category-id') === category.id);
        if (card) confettiBurst(card.nativeElement);
        this.refresh();
      },
      error: (err) => this.error.set(err.error?.error ?? 'Erro ao revelar.'),
    });
  }

  private withAward(action: (award: AwardDetail) => void): void {
    const award = this.award();
    if (award) {
      action(award);
    }
  }
}
