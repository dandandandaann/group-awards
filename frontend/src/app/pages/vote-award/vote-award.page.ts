import { Component, ElementRef, OnDestroy, OnInit, effect, signal, viewChild, viewChildren } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, CategoryResult } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ManageAwardPage } from '../manage-award/manage-award.page';
import { ImageViewer } from '../../shared/image-viewer';

@Component({
  selector: 'app-vote-award',
  imports: [FormsModule, RouterLink, ManageAwardPage, ImageViewer],
  // anyComponentStyle budget is a hard 8 kB (angular.json): shared pieces (tiles,
  // portraits, stamp, title card, plaque) live in styles.css; the global reduced-motion
  // block there also neutralizes the transitions below.
  templateUrl: './vote-award.page.html',
  styles: `
    .va-page { padding: 48px 0 52px; }
    .va-page--narrow { max-width: 36rem; margin: 0 auto; padding-inline: 24px; display: grid; gap: 28px; }
    .va-hero { padding: 0 24px; text-align: center; }
    .va-unavailable h1 { font-size: clamp(1.75rem, 5vw, 2.25rem); }

    .va-status-row { display: flex; justify-content: center; align-items: center; gap: 16px; flex-wrap: wrap; margin-top: 28px; }
    .va-progress { font-size: var(--text-sm); color: var(--ga-ink-soft); font-variant-numeric: tabular-nums; }
    .va-progress b { color: var(--ga-ink); font-weight: 600; }
    .va-notice {
      position: relative; max-width: 560px; margin: 28px auto 0; padding: 20px 28px; box-sizing: border-box;
      display: flex; align-items: center; justify-content: space-between; gap: 12px 20px; flex-wrap: wrap;
      background: var(--ga-paper); border-radius: var(--radius-xs); box-shadow: var(--shadow-paper);
    }
    .va-notice::before { content: ''; position: absolute; inset: 5px; border: 1px solid var(--ga-accent); border-radius: 2px; opacity: .5; pointer-events: none; }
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
    .va-shelf { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 22px; max-width: 1000px; margin: 44px auto 0; padding: 0 28px; list-style: none; box-sizing: border-box; }
    .va-shelf .env-tile { width: 100%; height: 100%; }

    .va-ballot { max-width: 1000px; margin: 60px auto 0; padding: 0 28px; text-align: center; scroll-margin-top: 24px; overflow-x: clip; }
    .va-ballot-title { margin: 0; font-size: clamp(1.875rem, 4vw, 2.625rem); font-weight: 600; line-height: 1.08; }
    .va-ballot-hint { margin: 10px auto 0; color: var(--ga-ink-soft); max-width: none; }
    .va-voted-tag { display: inline-flex; align-items: center; gap: 5px; margin-left: 10px; font-size: .6875rem; font-weight: 500; letter-spacing: .16em; text-transform: uppercase; color: var(--ga-mint-ink); white-space: nowrap; }
    .va-voted-tag .ga-icon { width: 12px; height: 12px; }

    .va-nominees { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; margin-top: 30px; }
    .va-nominee {
      position: relative; display: flex; flex-direction: column; align-items: center; padding: 24px 16px 22px; cursor: pointer;
      background: var(--ga-paper); border: 1px solid var(--ga-line); border-radius: var(--radius-md); box-shadow: var(--shadow-paper);
      transition: .4s var(--ease-settle);
    }
    .va-nominee:hover { transform: translateY(-3px) rotate(.7deg); box-shadow: var(--shadow-lifted); }
    .va-nominee:nth-child(even):hover { transform: translateY(-3px) rotate(-.7deg); }
    .va-nominee:active { transform: translateY(1px); }
    .va-nominee.is-selected { border-color: var(--ga-accent); box-shadow: 0 0 0 1px var(--ga-accent), var(--shadow-lifted); }
    .va-nominee:has(.va-radio:focus-visible) { box-shadow: var(--focus-ring), var(--shadow-paper); }
    .va-nominee .stamp { z-index: 1; }
    .va-radio { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
    .va-portrait-wrap { position: relative; margin-bottom: 16px; }
    .va-nominee-name { font-family: var(--font-display); font-variation-settings: var(--wonk); font-weight: 600; font-size: 1.1875rem; line-height: 1.2; text-wrap: balance; }
    .va-nominee-desc { margin-top: 6px; font-size: .875rem; line-height: 1.45; color: var(--ga-ink-soft); }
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
    .va-winner { padding: 22px 24px 24px; border: 1px solid var(--ga-gold); border-radius: var(--radius-md); }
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
      .va-page { padding-top: 28px; }
      .va-hero { padding: 0 14px; }
      .va-notice { margin-inline: 16px; padding: 18px 20px; justify-content: center; text-align: center; }
      .va-shelf {
        display: flex; gap: 12px; margin: 28px -1rem 0; padding: 8px 16px 14px; scroll-padding-inline: 16px; overflow-x: auto; contain: paint;
        scroll-snap-type: x mandatory; scrollbar-width: none;
      }
      .va-shelf > li { flex: 0 0 9.5rem; scroll-snap-align: start; }
      .va-shelf .env-tile { --t-flap-h: 56px; min-height: 132px; padding: calc(var(--t-flap-h) + 22px) 10px 12px; }
      .va-shelf .tile-seal { width: 28px; height: 28px; margin: -14px 0 0 -14px; }
      .va-ballot { padding: 0 16px; margin-top: 36px; }
      .va-nominees { grid-template-columns: 1fr 1fr; gap: 12px; }
      .va-nominee { padding: 18px 10px 16px; }
      .va-portrait-wrap { margin-bottom: 12px; }
      .va-nominee-name { font-size: 1rem; }
      .va-nominee-desc { font-size: .8125rem; }
      .va-voted-tag { display: flex; justify-content: center; margin: 6px 0 0; }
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
  private static readonly colors = ['pink', 'mint', 'mustard', 'blue'];
  private ballots = viewChildren<ElementRef<HTMLElement>>('ballot');
  private inView = signal<string | null>(null);

  /** Category whose ballot is in view; the first one until the reader scrolls. */
  currentId(): string | null {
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

  tileColor(i: number): string {
    return 'env-tile is-' + VoteAwardPage.colors[i % 4];
  }

  portraitStyle(i: number): Record<string, string> {
    const c = ['mustard', 'mint', 'blue', 'pink'][i % 4];
    return { '--p-bg': `var(--ga-${c === 'mustard' ? 'mustard-env' : c})`, '--p-ink': `var(--ga-${c}-ink)` };
  }

  /** First letter or digit of the name, skipping quotes and a leading article. */
  initial(name: string): string {
    const rest = name.replace(/^\P{L}*(?:os?|as?|um|uma)\s+(?=\S)/iu, '');
    return (rest.match(/\p{L}|\p{N}/u)?.[0] ?? '?').toUpperCase();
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
    el.querySelector<HTMLInputElement>('.va-radio:checked, .va-radio')?.focus({ preventScroll: true });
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
        if (err.status === 409) {
          this.error.set(err.error?.error ?? 'Votação encerrada.');
        } else {
          this.error.set(err.error?.error ?? 'Não foi possível salvar o voto.');
        }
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
