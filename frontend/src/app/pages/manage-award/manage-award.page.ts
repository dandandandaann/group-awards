import { Component, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, Category, CategoryResult, Nominee, Voter } from '../../core/api.service';

@Component({
  selector: 'app-manage-award',
  imports: [FormsModule],
  templateUrl: './manage-award.page.html',
  styles: `
    .status-panel { display: flex; gap: 1rem; align-items: center; padding: 1rem;
      border: 1px solid #ddd; border-radius: 8px; margin: 1rem 0; }
    .category-card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin: 1rem 0; }
    .nominee-row { display: flex; gap: 0.75rem; align-items: center; margin: 0.5rem 0; }
    .nominee-row img { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; }
    .muted { color: #666; font-size: 0.85rem; }
    .btn { padding: 0.3rem 0.8rem; border: 1px solid #ddd; border-radius: 6px;
      background: #f8f8f8; cursor: pointer; }
    .btn.primary { background: #2563eb; color: white; border-color: #2563eb; }
    .btn.danger { background: #dc2626; color: white; border-color: #dc2626; }
    .btn.warn { background: #d97706; color: white; border-color: #d97706; }
    .new-form { display: flex; gap: 0.5rem; margin-top: 0.75rem; }
    .new-form input, .new-form textarea { padding: 0.4rem; border: 1px solid #ccc;
      border-radius: 6px; }
    .share-box { background: #f0f7ff; border: 1px solid #bfdbfe; padding: 0.75rem 1rem;
      border-radius: 8px; margin: 1rem 0; word-break: break-all; }
  `,
})
export class ManageAwardPage implements OnInit {
  award = signal<AwardDetail | null>(null);
  voters = signal<Voter[]>([]);
  results = signal<Map<string, CategoryResult>>(new Map());
  loading = signal(true);
  notFound = signal(false);
  error = signal('');

  newCategoryName = '';
  newNomineeNames: Record<string, string> = {};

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
        if (award.status !== 0) {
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

  copyLink(): void {
    navigator.clipboard.writeText(this.shareUrl());
  }

  // ----- status transitions -----
  openVoting(): void {
    if (!confirm('Abrir a votação trava a estrutura do award (categorias e indicados não poderão mais ser editados). Continuar?')) {
      return;
    }
    this.withAward((a) =>
      this.api.openAward(a.id).subscribe({
        next: () => this.refresh(),
        error: (err) => this.error.set(err.error?.error ?? 'Erro ao abrir a votação.'),
      }));
  }

  closeVoting(): void {
    if (!confirm('Fechar a votação impede novos votos e edições. Continuar?')) {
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

  deleteCategory(category: Category): void {
    if (!confirm('Excluir esta categoria e todos os seus indicados?')) return;
    this.api.deleteCategory(category.id).subscribe({ next: () => this.refresh() });
  }

  // ----- nominees -----
  addNominee(category: Category): void {
    const name = this.newNomineeNames[category.id]?.trim();
    if (!name) return;
    this.api.addNominee(category.id, name, null).subscribe({
      next: () => {
        this.newNomineeNames[category.id] = '';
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

  deleteNominee(nominee: Nominee): void {
    if (!confirm(`Excluir o indicado "${nominee.name}"?`)) return;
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
  reveal(category: Category): void {
    if (!confirm('Revelar é permanente: os resultados desta categoria ficarão visíveis para todos. Continuar?')) {
      return;
    }
    this.api.reveal(category.id).subscribe({
      next: () => this.refresh(),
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
