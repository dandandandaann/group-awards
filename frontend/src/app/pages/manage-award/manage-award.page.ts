import { Component, ElementRef, Injector, OnInit, QueryList, ViewChildren, computed, inject, output, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, Category, CategoryResult, Nominee, Voter } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { EditDialog } from '../../shared/edit-dialog';
import { confettiBurst } from '../../shared/confetti-burst';
import { envelopeTone, nomineeInitial, portraitVars } from '../../shared/nominee-look';
import { ImageViewer } from '../../shared/image-viewer';
import { ImageExpandButton } from '../../shared/image-expand-button';
import { apiErrorMessage } from '../../shared/api-error';

@Component({
  selector: 'app-manage-award',
  imports: [FormsModule, RouterLink, ImageViewer, ImageExpandButton],
  templateUrl: './manage-award.page.html',
  // Owner console in the Hotel system: hotel sign, key card, envelopes, guest register.
  styles: `
    :host { display: block; }
    .ma-page { max-width: 50rem; margin: 0 auto; padding: var(--space-6) var(--space-5) var(--space-8); }
    .ma-header { margin-bottom: var(--space-6); }
    .ma-page--narrow { max-width: 36rem; display: grid; justify-items: center; gap: 28px; }
    .ma-page--narrow .title-card { width: 100%; box-sizing: border-box; }
    .ma-unavailable h1 { font-size: clamp(1.75rem, 5vw, 2.25rem); }
    .ma-status { display: flex; flex-direction: column; align-items: center; gap: var(--space-3); margin-top: var(--space-5); text-align: center; }
    .ticket--hidden { background: var(--ga-ink-soft); color: var(--ga-cream); }
    .ma-visibility { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); }
    .ma-switch { display: inline-flex; align-items: center; gap: var(--space-3); padding: var(--space-1) 0; background: none; border: 0;
      font: inherit; color: var(--ga-ink); cursor: pointer; }
    .ma-switch-track { position: relative; width: 2.5rem; height: 1.4rem; border-radius: 999px; background: var(--ga-paper-deep);
      box-shadow: inset 0 0 0 1.5px var(--ga-ink-soft); transition: background 0.15s; }
    .ma-switch-knob { position: absolute; top: 3px; left: 3px; width: 1rem; height: 1rem; border-radius: 50%; background: var(--ga-ink-soft);
      transition: transform 0.15s, background 0.15s; }
    .ma-switch[aria-checked='true'] .ma-switch-track { background: var(--ga-accent); box-shadow: none; }
    .ma-switch[aria-checked='true'] .ma-switch-knob { transform: translateX(1.1rem); background: var(--ga-cream); }
    .ma-switch:focus-visible { outline: 2px solid var(--ga-accent); outline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) { .ma-switch-track, .ma-switch-knob { transition: none; } }
    .ma-note { margin: 0; color: var(--ga-ink-soft); font-size: var(--text-sm); }
    .ma-owner-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-3); }

    /* Stage card: cream card framed by a gold rule */
    .ma-stage { position: relative; text-align: center; padding: var(--space-6) var(--space-5); margin: 0 0 var(--space-5);
      background: var(--ga-paper); border-radius: var(--radius-xs); box-shadow: var(--shadow-lifted); }
    .ma-stage::before { content: ''; position: absolute; inset: 8px; border: 1.5px solid var(--ga-gold); border-radius: 2px; pointer-events: none; }
    .ma-stage-btn { position: relative; font-size: var(--text-md); padding: 1rem 2rem 0.95rem; }
    .ma-stage-hint { position: relative; margin: 0 auto var(--space-4); color: var(--ga-accent); font-size: var(--text-lg); }
    .ma-stage-note { position: relative; margin: var(--space-4) auto 0; }

    /* Key card: notched ticket with a perforated stub */
    .ma-key { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-3) var(--space-4);
      margin: 0 0 var(--space-6); padding: var(--space-4) var(--space-6); background: var(--ga-gold-tint);
      -webkit-mask: radial-gradient(circle 10px at 0 50%, #0000 97%, #000) left / 51% 100% no-repeat,
        radial-gradient(circle 10px at 100% 50%, #0000 97%, #000) right / 51% 100% no-repeat;
      mask: radial-gradient(circle 10px at 0 50%, #0000 97%, #000) left / 51% 100% no-repeat,
        radial-gradient(circle 10px at 100% 50%, #0000 97%, #000) right / 51% 100% no-repeat; }
    .ma-key .caps-label { color: var(--ga-gold-ink); padding-right: var(--space-4); border-right: 1px dashed var(--ga-gold-deep); }
    .ma-key-url { flex: 1; min-width: 0; font-size: var(--text-sm); font-variant-numeric: tabular-nums; letter-spacing: 0.02em; overflow-wrap: anywhere; }
    .ma-copy { min-width: 7.5rem; }
    .ma-copy .ga-icon { width: 12px; height: 12px; }

    .ma-toast { position: fixed; top: var(--space-4); left: 50%; transform: translateX(-50%); z-index: 200;
      box-sizing: border-box; overflow-wrap: anywhere; width: max-content; max-width: calc(100vw - 2 * var(--space-4)); padding: var(--space-3) var(--space-5);
      border-radius: var(--radius-xs); box-shadow: var(--shadow-lifted); font-size: var(--text-sm);
      background: var(--ga-accent); color: var(--ga-cream); }
    .ma-toast[data-kind='success'] { background: var(--ga-mint); color: var(--ga-mint-ink); }
    .ma-upload[aria-disabled='true'] { opacity: 0.6; pointer-events: none; }

    .ma-error { margin: 0 0 var(--space-5); padding: var(--space-3) var(--space-4); background: var(--ga-error-bg);
      color: var(--ga-error); border-radius: var(--radius-sm); font-size: var(--text-sm); }

    /* Category envelope: pastel flap strip with a red seal */
    .ma-env { --e-bg: var(--ga-pink); --e-flap: var(--ga-pink-flap); position: relative; overflow: hidden;
      background: var(--ga-paper); border: 1px solid var(--ga-line); border-radius: var(--radius-md); box-shadow: var(--shadow-paper);
      padding: calc(48px + var(--space-4)) var(--space-5) var(--space-5); margin: 0 0 var(--space-5); }
    .ma-env[data-tone='mint'] { --e-bg: var(--ga-mint); --e-flap: var(--ga-mint-flap); }
    .ma-env[data-tone='mustard'] { --e-bg: var(--ga-mustard-env); --e-flap: var(--ga-mustard-flap); }
    .ma-env[data-tone='blue'] { --e-bg: var(--ga-blue); --e-flap: var(--ga-blue-flap); }
    .ma-flap { position: absolute; inset: 0 0 auto; height: 20px; background: var(--e-bg); }
    .ma-flap::before { content: ''; position: absolute; inset: 0 0 auto; height: 34px; background: var(--e-flap); clip-path: polygon(0 0, 100% 0, 50% 100%); }
    .ma-seal { position: absolute; left: 50%; top: 34px; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%;
      background: var(--ga-seal); color: var(--ga-cream); display: grid; place-items: center; box-shadow: var(--shadow-seal); }
    .ma-seal .ga-icon { width: 12px; height: 12px; }
    .envelope-opened .ma-seal { background: var(--ga-mustard); color: var(--ga-ink); }
    .seal-crack { z-index: 1; }
    .ma-env-head { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-2) var(--space-3);
      padding-bottom: var(--space-3); margin-bottom: var(--space-2); border-bottom: 1px solid var(--ga-gold); }
    .ma-env-head h2 { flex: 1; min-width: 12rem; margin: 0; font-size: var(--text-xl); }
    .ma-state { color: var(--ga-ink-soft); }
    .ma-cat-desc { margin: var(--space-1) 0 var(--space-3); white-space: pre-line; text-wrap: pretty; }
    .ma-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1); }
    .ma-actions .btn { white-space: nowrap; }
    .ma-upload:has(:focus-visible) { box-shadow: var(--focus-ring); }

    /* Roster and result rows */
    .ma-roster, .ma-results { display: flex; flex-direction: column; }
    .ma-row { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-3) var(--space-2); border-bottom: 1px solid var(--ga-line); }
    .ma-row:last-child { border-bottom: 0; }
    .ma-row.winner-gold { border: 1px solid var(--ga-gold); border-radius: var(--radius-sm); padding: var(--space-3) var(--space-4); margin: var(--space-1) 0; }
    .portrait.ma-portrait { width: 44px; height: 56px; font-size: 1.25rem; box-shadow: 0 0 0 2px var(--ga-paper), 0 0 0 3px var(--ga-accent); }
    .ma-portrait-wrap { position: relative; flex: none; display: inline-flex; margin-right: var(--space-2); }
    .ma-row-body { flex: 1; min-width: 0; }
    .ma-row-name { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1) var(--space-2); font-family: var(--font-display);
      font-variation-settings: var(--wonk); font-weight: 600; font-size: var(--text-lg); line-height: 1.2; overflow-wrap: anywhere; }
    .ma-row-name .winner-tag { font-family: var(--font-body); font-variation-settings: normal; }
    .ma-row-desc { font-size: var(--text-sm); color: var(--ga-ink-soft); }
    .ma-count { font-variant-numeric: tabular-nums; font-size: var(--text-sm); color: var(--ga-ink-soft); white-space: nowrap; }
    .winner-gold .ma-count { color: var(--ga-gold-ink); font-weight: 600; }
    .ma-bar { height: 4px; margin-top: 6px; background: var(--ga-paper-deep); border-radius: 2px; overflow: hidden; }
    .ma-bar i { display: block; height: 100%; background: var(--ga-accent); }
    .winner-gold .ma-bar i { background: var(--ga-gold); }
    .ma-tie { color: var(--ga-gold-ink); margin: var(--space-2) 0 var(--space-1); }
    .ma-novotes { font-family: var(--font-display); font-style: italic; font-size: var(--text-lg); margin: var(--space-2) 0; }

    /* Inline forms */
    .ma-form, .ma-foot { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--space-3);
      margin-top: var(--space-4); padding-top: var(--space-4); border-top: 1px dashed var(--ga-line-strong); }
    .ma-foot { align-items: center; justify-content: space-between; }
    .ma-field { flex: 1 1 12rem; min-width: 0; }
    .ma-env.ma-blank { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--space-3); padding: var(--space-5);
      background: transparent; box-shadow: none; border: 1.5px dashed var(--ga-line-strong); }

    /* Guest register */
    .ma-register { margin-top: var(--space-7); text-align: center; }
    .ma-ledger { list-style: none; margin: 0; padding: var(--space-2) var(--space-5); text-align: left; background: var(--ga-paper);
      border: 1px solid var(--ga-line); border-top: 3px double var(--ga-gold); border-radius: var(--radius-xs); box-shadow: var(--shadow-paper); }
    .ma-ledger li { display: flex; align-items: baseline; gap: var(--space-3); padding: var(--space-3) 0; border-bottom: 1px solid var(--ga-line); }
    .ma-ledger li:last-child { border-bottom: 0; }
    .ma-ledger-no { font-variant-numeric: tabular-nums; font-size: var(--text-xs); letter-spacing: 0.1em; color: var(--ga-gold-ink); }
    .ma-ledger-name { font-family: var(--font-display); font-style: italic; font-variation-settings: var(--wonk-italic); font-size: var(--text-lg); min-width: 0; overflow-wrap: anywhere; }
    .ma-ledger-dots { flex: 1; min-width: var(--space-4); border-bottom: 1px dotted var(--ga-line-strong); }

    @media (max-width: 560px) {
      .ma-page { padding: var(--space-5) var(--space-4) var(--space-7); }
      .ma-env { padding-left: var(--space-4); padding-right: var(--space-4); }
      .ma-env-head h2 { flex-basis: 100%; min-width: 0; }
      .ma-row { flex-wrap: wrap; }
      .ma-actions { flex-basis: 100%; gap: 8px; }
      .ma-row { row-gap: var(--space-2); }
      .ma-key { padding: var(--space-4) var(--space-5); }
      .ma-key .caps-label, .ma-key-url { flex-basis: 100%; padding: 0; border: 0; }
      .ma-form .btn, .ma-blank .btn, .ma-stage-btn { box-sizing: border-box; width: 100%; }
      .ma-ledger { padding: var(--space-1) var(--space-4); }
    }
  `,
})
export class ManageAwardPage implements OnInit {
  award = signal<AwardDetail | null>(null);
  voters = signal<Voter[]>([]);
  results = signal<Map<string, CategoryResult>>(new Map());
  loading = signal(true);
  notFound = signal(false);
  error = signal('');
  toast = signal<{ kind: 'success' | 'error'; text: string } | null>(null);
  uploadingId = signal<string | null>(null);
  protected viewer = viewChild(ImageViewer);
  private toastTimer: ReturnType<typeof setTimeout> | undefined;
  copied = signal(false);
  savingVisibility = signal(false);
  justRevealedId = signal<string | null>(null);

  private readonly injector = inject(Injector);
  @ViewChildren('categoryCard') categoryCards!: QueryList<ElementRef<HTMLElement>>;

  newCategoryName = '';
  duplicateCategoryId = '';
  duplicating = signal(false);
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

  readonly facts = computed(() => {
    const a = this.award();
    if (!a) return '';
    const c = a.categories.length;
    const n = a.categories.reduce((sum, cat) => sum + cat.nominees.length, 0);
    return `${c} ${c === 1 ? 'categoria' : 'categorias'} · ${n} ${n === 1 ? 'indicado' : 'indicados'}`;
  });

  readonly envelopeTone = envelopeTone;
  readonly nomineeInitial = nomineeInitial;
  readonly portraitVars = portraitVars;

  totalVotes(result: CategoryResult): number {
    return result.nominees.reduce((sum, n) => sum + n.voteCount, 0);
  }

  /** Bar width relative to the leader, so the winner always fills the row. */
  share(result: CategoryResult, votes: number): number {
    const max = Math.max(0, ...result.nominees.map((n) => n.voteCount));
    return max ? Math.round((votes / max) * 100) : 0;
  }

  async copyLink(): Promise<void> {
    await navigator.clipboard.writeText(this.shareUrl());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  // ----- award -----
  /** Owner or global admin edits title and description while the award is a draft. */
  async editAward(): Promise<void> {
    const award = this.award();
    if (!award) return;
    const edit = await EditDialog.open(this.injector, {
      heading: 'Editar award', nameLabel: 'Título', name: award.title, description: award.description,
    });
    if (!edit) return;
    this.api.updateAward(award.id, edit.name, edit.description || null).subscribe({
      next: () => this.refresh(),
      error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao salvar o award.')),
    });
  }

  // ----- status transitions -----
  /** Optimistic public/hidden switch; reverts and shows an error toast on failure. */
  toggleHidden(): void {
    if (this.savingVisibility()) return;
    this.withAward((a) => {
      const previous = a.isHidden;
      const next = !previous;
      this.savingVisibility.set(true);
      this.award.set({ ...a, isHidden: next });
      this.api.setAwardVisibility(a.id, next).subscribe({
        next: () => {
          this.savingVisibility.set(false);
          this.showToast('success', next ? 'Award oculto' : 'Award visível de novo');
        },
        error: (err) => {
          this.savingVisibility.set(false);
          this.award.update((cur) => (cur ? { ...cur, isHidden: previous } : cur));
          this.showToast('error', apiErrorMessage(err, 'Não foi possível alterar a visibilidade. Tente novamente.'));
        },
      });
    });
  }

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
        error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao abrir a votação.')),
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
        error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao fechar a votação.')),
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
        error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao adicionar categoria.')),
      }));
  }

  duplicateCategory(): void {
    const id = this.duplicateCategoryId;
    if (!id || this.duplicating()) return;
    this.duplicating.set(true);
    this.api.duplicateCategory(id).subscribe({
      next: () => {
        this.duplicating.set(false);
        this.duplicateCategoryId = '';
        this.refresh();
      },
      error: (err) => {
        this.duplicating.set(false);
        this.error.set(apiErrorMessage(err, 'Erro ao duplicar a categoria.'));
      },
    });
  }

  async editCategory(category: Category): Promise<void> {
    const edit = await EditDialog.open(this.injector, {
      heading: 'Editar categoria', name: category.name, description: category.description,
    });
    if (!edit) return;
    this.api.updateCategory(category.id, edit.name, edit.description).subscribe({
      next: () => this.refresh(),
      error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao salvar a categoria.')),
    });
  }

  async deleteCategory(category: Category): Promise<void> {
    if (!(await ConfirmDialog.open(this.injector,
      'Excluir esta categoria e todos os seus indicados?'))) {
      return;
    }
    if (this.duplicateCategoryId === category.id) this.duplicateCategoryId = '';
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
      error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao adicionar indicado.')),
    });
  }

  async editNominee(nominee: Nominee): Promise<void> {
    const edit = await EditDialog.open(this.injector, {
      heading: 'Editar indicado', name: nominee.name, description: nominee.description,
    });
    if (!edit) return;
    // A blank description is sent as '' so the API clears it (null would leave it unchanged).
    this.api.updateNominee(nominee.id, edit.name, edit.description).subscribe({
      next: () => this.refresh(),
      error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao salvar o indicado.')),
    });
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
    input.value = ''; // lets the same file be picked again after a failure
    if (!file || this.uploadingId()) return;
    this.uploadingId.set(nominee.id);
    this.api.uploadNomineeImage(nominee.id, file).subscribe({
      next: () => {
        this.uploadingId.set(null);
        this.showToast('success', 'Foto enviada.');
        this.refresh();
      },
      error: (err) => {
        this.uploadingId.set(null);
        this.showToast('error', apiErrorMessage(err, 'Não foi possível enviar a foto. Tente novamente.'));
      },
    });
  }

  /** Floating toast (never shifts the layout); clears itself after ~4 s. */
  private showToast(kind: 'success' | 'error', text: string): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ kind, text });
    this.toastTimer = setTimeout(() => this.toast.set(null), 4000);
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
      error: (err) => this.error.set(apiErrorMessage(err, 'Erro ao revelar.')),
    });
  }

  private withAward(action: (award: AwardDetail) => void): void {
    const award = this.award();
    if (award) {
      action(award);
    }
  }
}
