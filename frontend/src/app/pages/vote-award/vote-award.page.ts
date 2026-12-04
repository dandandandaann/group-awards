import { Component, ElementRef, OnDestroy, OnInit, effect, signal, viewChild, viewChildren } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, CategoryResult } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ManageAwardPage } from '../manage-award/manage-award.page';
import { ImageViewer } from '../../shared/image-viewer';
import { nomineeInitial, portraitVars } from '../../shared/nominee-look';
import { apiErrorMessage } from '../../shared/api-error';

@Component({
  selector: 'app-vote-award',
  imports: [FormsModule, RouterLink, ManageAwardPage, ImageViewer],
  // anyComponentStyle budget is 12 kB warning / 16 kB error (angular.json): shared pieces
  // (tiles, portraits, stamp, title card, plaque) live in styles.css; the global reduced-motion
  // block there also neutralizes the transitions below.
  templateUrl: './vote-award.page.html',
  styles: `
    .va-page { padding-bottom: 2.5rem; }
    .va-page--narrow { max-width: 36rem; margin: 0 auto; padding-inline: 24px; display: grid; gap: 28px; }
    .va-hero { max-width: 61rem; margin: 0 auto; }
    .va-hero .title-card { background: linear-gradient(90deg, var(--ga-accent) 48%, rgb(77 17 28 / 36%)), var(--ga-curtain-image) center right / auto 240% no-repeat, var(--ga-accent); }
    .va-unavailable h1 { font-size: clamp(1.75rem, 5vw, 2.25rem); }
    .va-unavailable-back { margin: 0; max-width: none; text-align: center; }

    .va-status-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 16px; }
    .va-progress { font-size: var(--text-sm); color: var(--ga-ink-soft); font-variant-numeric: tabular-nums; }
    .va-progress b { color: var(--ga-ink); font-weight: 600; }
    .va-notice {
      position: relative; max-width: 560px; margin: 28px auto 0; padding: 20px 28px; box-sizing: border-box;
      display: flex; align-items: center; justify-content: space-between; gap: 12px 20px; flex-wrap: wrap;
      background: var(--ga-paper); border-radius: var(--radius-xs); box-shadow: var(--shadow-paper);
    }
    .va-notice-text { margin: 0; font-family: var(--font-display); font-style: italic; font-size: 1.125rem; color: var(--ga-accent); }
    .va-notice-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .va-page--narrow .va-notice { margin: 0; }

    .va-error {
      max-width: 560px; margin: 20px auto 0; padding: 12px 18px; box-sizing: border-box; text-align: center;
      background: var(--ga-error-bg); color: var(--ga-error); font-weight: 600; font-size: var(--text-sm);
      border: 1px solid currentColor; border-radius: var(--radius-xs);
    }
    .va-toast {
      position: fixed; top: 5rem; right: 16px; z-index: 1000; max-width: calc(100vw - 32px);
      display: flex; align-items: center; gap: 8px; padding: 11px 18px 10px;
      background: var(--ga-success-bg); color: var(--ga-success); font-size: var(--text-sm); font-weight: 600;
      border-radius: var(--radius-pill); box-shadow: var(--shadow-paper); pointer-events: none;
      opacity: 0; transform: translateY(-8px);
      transition: .28s var(--ease-settle);
    }
    .va-toast-visible { opacity: 1; transform: none; }
    .va-shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
      gap: 10px; max-width: 61rem; margin: 1.25rem auto 0; padding: 0; list-style: none; }
    .va-shelf .env-tile { width: 100%; height: 100%; }
    .va-shelf .tile-name { overflow-wrap: anywhere; text-wrap: pretty; }

    .va-ballot { max-width: 61rem; margin: 2.4rem auto 0; padding: 1.75rem 0 0; border-top: 1px solid var(--ga-line);
      scroll-margin-top: 20px; }
    .va-ballot-title { margin: 0; font-size: clamp(1.65rem, 4vw, 2.4rem); font-weight: 600; text-align: left; overflow-wrap: anywhere; }
    .va-ballot-desc { margin: 10px 0 0; max-width: 56ch; font-family: var(--font-display); font-style: italic; font-size: 1.0625rem; line-height: 1.45; color: var(--ga-ink); white-space: pre-line; text-wrap: pretty; }
    .va-ballot-hint { margin: 10px auto 0; color: var(--ga-ink-soft); max-width: none; }

    .va-nominees { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; margin-top: 30px; }
    .va-nominee {
      position: relative; display: flex; flex-direction: column; align-items: center; padding: 24px 16px 22px; cursor: pointer;
      background: var(--ga-paper); border: 1px solid var(--ga-line); border-radius: var(--radius-md);
      transition: border-color var(--dur-fast), background-color var(--dur-fast);
    }
    .va-nominee:hover { border-color: var(--ga-gold-deep); }
    .va-nominee.is-selected { border-color: var(--ga-accent); background: var(--ga-gold-tint); }
    .va-nominee:has(.va-radio:focus-visible) { box-shadow: var(--focus-ring), var(--shadow-paper); }
    .va-nominee .stamp { z-index: 1; }
    .va-radio { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
    .va-portrait-wrap { position: relative; margin-bottom: 16px; }
    .va-nominee-copy { display: grid; min-width: 0; text-align: center; }
    .va-nominee-name { font-family: var(--font-display); font-variation-settings: var(--wonk); font-weight: 600; font-size: 1.1875rem; line-height: 1.2; text-wrap: pretty; overflow-wrap: anywhere; }
    .va-nominee-desc { margin-top: 6px; font-size: .875rem; line-height: 1.45; color: var(--ga-ink-soft); overflow-wrap: anywhere; }
    .va-expand {
      position: absolute; right: -8px; top: -4px; width: 26px; height: 26px; padding: 0; display: grid; place-items: center;
      border: 1px solid var(--ga-line-strong); border-radius: 50%; background: var(--ga-paper); color: var(--ga-accent);
      box-shadow: var(--shadow-paper); cursor: zoom-in;
    }
    .va-expand::after { content: ''; position: absolute; inset: -7px; }
    .va-expand:focus-visible { border-radius: 50%; }
    .va-expand svg { width: 12px; height: 12px; }

    .va-secret { margin: 26px auto 0; padding: 0 24px; font-size: .875rem; color: var(--ga-ink-soft); text-align: center; text-wrap: balance; max-width: none; }
    .va-secret .ga-icon { width: 16px; height: 16px; margin-right: 7px; vertical-align: -3px; color: var(--ga-accent); }
    .va-foot { padding: 52px 24px 0; }
    .va-sealed {
      position: relative; max-width: 460px; margin: 26px auto 0; padding: 112px 24px 28px;
      background: var(--ga-paper); border: 1px solid var(--ga-line); border-radius: var(--radius-sm); box-shadow: var(--shadow-paper);
    }
    .va-sealed-flap { position: absolute; inset: 0 0 auto; height: 84px; background: var(--ga-paper-deep); clip-path: polygon(0 0, 100% 0, 50% 100%); }
    .va-sealed-seal { position: absolute; left: 50%; top: 84px; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; display: grid; place-items: center; background: var(--ga-seal); color: var(--ga-cream); box-shadow: var(--shadow-seal); }
    .va-sealed-seal .ga-icon { width: 20px; height: 20px; }
    .va-sealed-text { margin: 12px 0 0; max-width: none; font-size: .75rem; font-weight: 500; letter-spacing: .2em; text-transform: uppercase; color: var(--ga-ink-soft); }
    .va-results { position: relative; max-width: 640px; margin: 26px auto 0; }
    .va-winner { text-align: center; padding: 22px 24px 24px; border: 1px solid var(--ga-gold); border-radius: var(--radius-md); }
    .va-winner .ga-icon { width: 11px; height: 11px; }
    .va-winner-names { margin: 12px auto 0; max-width: none; display: flex; flex-direction: column; gap: 4px; }
    .va-winner-name { font-family: var(--font-display); font-variation-settings: var(--wonk); font-weight: 650; font-size: clamp(1.5rem, 3.4vw, 2rem); line-height: 1.12; color: var(--ga-gold-ink); text-wrap: balance; }
    .va-bars { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; text-align: left; }
    .va-result-row { display: flex; align-items: center; gap: 14px; padding: 12px 16px; background: var(--ga-paper); border: 1px solid var(--ga-line); border-radius: var(--radius-sm); }
    .va-result-row.is-winner { border-color: var(--ga-gold); }
    .va-portrait-wrap--sm { margin: 0; }
    .va-portrait-sm { width: 40px; height: 50px; font-size: 1.125rem; box-shadow: 0 0 0 2px var(--ga-paper), 0 0 0 3px var(--ga-accent); }
    .va-result-body { flex: 1; min-width: 0; display: grid; gap: 7px; }
    .va-result-line { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
    .va-result-row.is-winner .va-result-name { font-family: var(--font-display); font-weight: 600; color: var(--ga-gold-ink); }
    .va-result-count { flex: none; font-size: .8125rem; color: var(--ga-ink-soft); font-variant-numeric: tabular-nums; }
    .va-bar-track { height: 8px; border-radius: var(--radius-pill); background: var(--ga-paper-deep); overflow: hidden; }
    .va-bar-fill { height: 100%; border-radius: inherit; background: var(--ga-accent); }
    .va-result-row.is-winner .va-bar-fill { background: var(--ga-gold); }
    .va-no-votes { margin: 0 auto; max-width: none; padding: 18px; font-family: var(--font-display); font-style: italic; font-size: 1.125rem; color: var(--ga-ink-soft); border: 1px dashed var(--ga-line-strong); border-radius: var(--radius-md); }
    .va-verdict { margin: 20px auto 0; font-size: 1.125rem; color: var(--ga-accent); }

    @media (max-width: 560px) {
      .va-notice { margin-inline: 16px; padding: 18px 20px; justify-content: center; text-align: center; }
      .va-shelf { grid-template-columns: repeat(2, minmax(0, 1fr)); margin-top: 1rem; }
      .va-ballot { margin-top: 1.75rem; padding-top: 1.25rem; }
      .va-nominees { grid-template-columns: minmax(0, 1fr); gap: 8px; margin-top: 1rem; }
      .va-nominee { display: grid; grid-template-columns: 48px minmax(0, 1fr) 16px; gap: .8rem; padding: .65rem .8rem; }
      .va-nominee-copy { text-align: left; }
      .va-nominee::after { content: ''; width: 14px; height: 14px; grid-column: 3; grid-row: 1;
        border: 1px solid var(--ga-gold-deep); border-radius: 50%; }
      .va-nominee.is-selected::after { background: var(--ga-accent); box-shadow: inset 0 0 0 3px var(--ga-gold-tint); border-color: var(--ga-accent); }
      .va-portrait-wrap { margin: 0; }
      .va-nominee .portrait { width: 46px; height: 55px; font-size: 1.35rem; border-radius: var(--radius-sm); }
      .va-nominee .stamp { position: static; grid-column: 2; justify-self: start; transform: none; display: none;
        padding: 0; border: 0; box-shadow: none; font-size: .68rem; letter-spacing: .07em; }
      .va-nominee .stamp.is-stamped { display: block; animation: none; margin-top: -.5rem; }

      .va-nominee-name { font-size: 1rem; }
      .va-nominee-desc { font-size: .8125rem; }
      .va-result-row { padding: 10px 12px; }
    }
  `,
})
export class VoteAwardPage implements OnInit, OnDestroy {
  award = signal<AwardDetail | null>(null);
  results = signal<Map<string, CategoryResult>>(new Map());
  myVotes = signal<Record<string, string>>({});
  selection = signal<Record<string, string>>({});
  loading = signal(true);
  unavailable = signal(false);
  error = signal('');
  /** Drives the toast's visibility. */
  saved = signal(false);
  /** Live-region content; cleared only after the fade-out so it doesn't empty mid-fade. */
  savedText = signal('');

  /** categoryId → nomineeId currently being sent (latest-wins queue). */
  private inFlight = new Map<string, string>();
  /** categoryId → nomineeId desired while a PUT is in flight. */
  private pending = new Map<string, string>();
  private savedTimer: ReturnType<typeof setTimeout> | undefined;
  private savedClearTimer: ReturnType<typeof setTimeout> | undefined;
  protected slug = '';

  constructor(private api: ApiService, private route: ActivatedRoute, protected auth: AuthService) {
    // Marks the tile of the ballot in view ("Votando agora"); re-observes when ballots re-render.
    effect((onCleanup) => {
      const els = this.ballots().map((r) => r.nativeElement);
      if (!els.length || typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver((entries) => {
        const hit = entries.filter((e) => e.isIntersecting)
          .sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top)[0];
        const id = hit?.target.getAttribute('data-category-id');
        if (id) this.inView.set(id);
      }, { rootMargin: '-30% 0px -60% 0px' });
      els.forEach((el) => io.observe(el));
      onCleanup(() => io.disconnect());
    });
  }

  protected readonly deadpanDefault = 'Uma cerimônia muito séria para assuntos que não são.';
  private ballots = viewChildren<ElementRef<HTMLElement>>('ballot');
  private inView = signal<string | null>(null);

  protected readonly nomineeInitial = nomineeInitial;
  protected readonly portraitVars = portraitVars;

  /** Category whose ballot is in view (the first one until the reader scrolls); none when signed out. */
  currentId(): string | null {
    if (!this.auth.currentUser()) return null;
    return this.inView() ?? this.award()?.categories[0]?.id ?? null;
  }

  factsLine(a: AwardDetail): string {
    const c = a.categories.length;
    const n = a.categories.reduce((sum, cat) => sum + cat.nominees.length, 0);
    return `${c} ${c === 1 ? 'categoria' : 'categorias'} · ${n} ${n === 1 ? 'indicado' : 'indicados'}`;
  }

  votedCount(a: AwardDetail): number {
    const votes = this.myVotes();
    return a.categories.filter((c) => votes[c.id]).length;
  }

  allSealed(a: AwardDetail): boolean {
    return a.categories.every((c) => !c.revealedAt && !this.results().has(c.id));
  }


  winnerNames(result: CategoryResult): string[] {
    return result.nominees.filter((n) => result.winnerIds.includes(n.id)).map((n) => n.name);
  }

  /** Tile click: scroll to that category's ballot (smooth unless reduced motion). */
  goTo(categoryId: string): void {
    const el = document.getElementById('ballot-' + categoryId);
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    this.inView.set(categoryId);
    const radio = el.querySelector<HTMLInputElement>('.va-radio:checked') ?? el.querySelector<HTMLInputElement>('.va-radio');
    radio?.focus({ preventScroll: true });
  }

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.load();
  }

  /** (Re)loads the award; also called when the embedded draft editor opens voting. */
  load(): void {
    this.api.getAwardBySlug(this.slug).subscribe({
      next: (award) => {
        this.award.set(award);
        if (this.auth.currentUser()) {
          this.loadMyVotes(this.slug);
        }
        this.loadResults(this.slug);
        this.loading.set(false);
      },
      error: () => {
        this.unavailable.set(true);
        this.loading.set(false);
      },
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.savedTimer);
    clearTimeout(this.savedClearTimer);
  }

  /** Shows the toast for 2s; a new vote restarts the timer instead of stacking. */
  private showSaved(): void {
    clearTimeout(this.savedTimer);
    clearTimeout(this.savedClearTimer);
    this.savedText.set('Voto salvo!');
    this.saved.set(true);
    this.savedTimer = setTimeout(() => {
      this.saved.set(false);
      this.savedClearTimer = setTimeout(() => this.savedText.set(''), 300);
    }, 2000);
  }

  private loadMyVotes(slug: string): void {
    this.api.myVotes(slug).subscribe({
      next: (res) => {
        this.myVotes.set(res.votes);
        this.selection.update((s) => ({ ...s, ...res.votes }));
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

  /** Instant voting: optimistic update + immediate per-category upsert (latest-wins). */
  vote(categoryId: string, nomineeId: string): void {
    this.selection.update((s) => ({ ...s, [categoryId]: nomineeId }));
    if (this.inFlight.has(categoryId)) {
      this.pending.set(categoryId, nomineeId);
      return;
    }
    this.sendVote(categoryId, nomineeId);
  }

  private sendVote(categoryId: string, nomineeId: string): void {
    this.inFlight.set(categoryId, nomineeId);
    this.api.vote(categoryId, nomineeId).subscribe({
      next: () => {
        this.inFlight.delete(categoryId);
        this.myVotes.update((v) => ({ ...v, [categoryId]: nomineeId }));
        const next = this.pending.get(categoryId);
        this.pending.delete(categoryId);
        if (next && next !== nomineeId) {
          this.sendVote(categoryId, next);
          return;
        }
        this.error.set('');
        this.showSaved();
      },
      error: (err) => {
        this.inFlight.delete(categoryId);
        const queued = this.pending.get(categoryId);
        this.pending.delete(categoryId);
        if (queued) {
          // the user's latest click must still be sent; its own failure
          // (e.g. 409 "Votação encerrada.") surfaces via the normal path
          this.sendVote(categoryId, queued);
          return;
        }
        this.error.set(apiErrorMessage(err, err.status === 409 ? 'Votação encerrada.' : 'Não foi possível salvar o voto.'));
        // revert the optimistic selection to the last confirmed vote
        this.selection.update((s) => {
          const reverted = { ...s };
          const confirmed = this.myVotes()[categoryId];
          if (confirmed) {
            reverted[categoryId] = confirmed;
          } else {
            delete reverted[categoryId];
          }
          return reverted;
        });
        // re-fetch so the page morphs to closed/results if truly closed
        this.api.getAwardBySlug(this.slug).subscribe({
          next: (award) => {
            this.award.set(award);
            if (this.auth.currentUser()) {
              this.loadMyVotes(this.slug);
            }
            this.loadResults(this.slug);
          },
        });
      },
    });
  }

  private viewer = viewChild(ImageViewer);

  /** Opens the photo fullscreen; the button sits inside the radio label, so never vote. */
  expand(event: MouseEvent, src: string, alt: string): void {
    event.preventDefault();
    event.stopPropagation();
    this.viewer()?.open(src, alt, event.currentTarget as HTMLElement);
  }

  maxVotes(result: CategoryResult): number {
    return Math.max(1, ...result.nominees.map((n) => n.voteCount));
  }

}
