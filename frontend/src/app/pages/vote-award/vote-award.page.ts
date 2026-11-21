import { Component, OnDestroy, OnInit, signal, viewChild } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, CategoryResult } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ManageAwardPage } from '../manage-award/manage-award.page';
import { ImageViewer } from '../../shared/image-viewer';

@Component({
  selector: 'app-vote-award',
  imports: [FormsModule, RouterLink, ManageAwardPage, ImageViewer],
  // anyComponentStyle warning budget is 8 kB (angular.json): the shared
  // envelope-liner / seal-crack / reveal primitives were extracted to
  // styles.css; what remains here is genuinely page-specific craft
  // (nominee radio cards, printed banners, vote bars) measured at 5.77 kB.
  templateUrl: './vote-award.page.html',
  styles: `
    .va-page {
      max-width: 46rem;
      margin: 0 auto;
      padding: var(--space-6) var(--space-4) var(--space-7);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    /* ---------- Header: letterpress title block ---------- */
    .va-header {
      text-align: center;
      padding: var(--space-5) var(--space-4) 0;
    }

    .va-kicker { color: var(--color-crimson); display: block; margin-bottom: var(--space-2); }

    .va-title {
      font-size: var(--text-display);
      color: var(--color-navy);
      margin-bottom: var(--space-2);
    }

    .va-description {
      color: var(--ink-soft);
      margin: 0 auto var(--space-4);
      max-width: 52ch;
    }

    .va-header .badge { margin-bottom: var(--space-2); }

    /* ---------- Envelopes: deckle-edged paper cards ---------- */
    .va-envelope-shelf {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .va-envelope {
      position: relative;
      overflow: hidden;
      border-radius: var(--radius-lg) var(--radius-lg) 18px 18px;
      /* deckled bottom edge */
      clip-path: polygon(
        0 0, 100% 0, 100% calc(100% - 6px),
        97% 100%, 94% calc(100% - 4px), 90% 100%, 86% calc(100% - 5px),
        81% 100%, 77% calc(100% - 3px), 72% 100%, 68% calc(100% - 5px),
        63% 100%, 59% calc(100% - 4px), 54% 100%, 50% calc(100% - 3px),
        45% 100%, 41% calc(100% - 5px), 36% 100%, 32% calc(100% - 4px),
        27% 100%, 23% calc(100% - 3px), 18% 100%, 14% calc(100% - 5px),
        10% 100%, 6% calc(100% - 4px), 3% 100%, 0 calc(100% - 6px));
    }

    /* navy liner pattern lives in styles.css (.envelope-liner);
       this card opens when its results are revealed */

    .va-envelope-head {
      display: flex;
      align-items: center;
      gap: var(--space-2) var(--space-3);
      flex-wrap: wrap;
      padding-bottom: var(--space-4);
      border-bottom: 1px dashed var(--color-paper-line-strong);
      margin-bottom: var(--space-4);
    }

    .va-category-name {
      flex: 1;
      margin: 0;
      font-size: var(--text-xl);
      color: var(--color-navy);
    }

    .va-voted-tag { color: var(--color-gold-ink); white-space: nowrap; }

    /* ---------- Wax seal stamp (category icon) ---------- */
    .va-wax-seal {
      flex: none;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 35% 30%, var(--color-crimson-lift), var(--color-crimson) 55%, var(--color-crimson-deep));
      color: var(--color-paper-raised);
      box-shadow: var(--shadow-seal), inset 0 -3px 5px rgba(0, 0, 0, 0.25), inset 0 2px 4px rgba(255, 255, 255, 0.2);
    }

    .va-wax-seal svg { width: 1.15rem; height: 1.15rem; }

    /* ---------- Voting: nominee radio cards ---------- */
    .va-nominees {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .va-nominee-option {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      background: var(--color-paper);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: border-color var(--dur-fast) var(--ease-settle),
        background-color var(--dur-fast) var(--ease-settle),
        box-shadow var(--dur-fast) var(--ease-settle),
        transform var(--dur-fast) var(--ease-tension);
    }

    .va-nominee-option:hover { border-color: var(--color-navy-line); }

    .va-nominee-option:active {
      transform: translateY(1px);
      box-shadow: none;
    }

    .va-nominee-selected {
      border-color: var(--color-crimson);
      background: var(--color-paper-raised);
      box-shadow: inset 3px 0 0 var(--color-crimson), var(--shadow-paper);
    }

    /* hidden native radio, focus ring carried on the option */
    .va-radio {
      position: absolute;
      opacity: 0;
      width: 1px;
      height: 1px;
    }

    .va-radio:focus-visible + .va-photo-wrap .va-nominee-photo,
    .va-radio:focus-visible ~ .va-nominee-info {
      box-shadow: var(--focus-ring);
    }

    .va-nominee-option:has(.va-radio:focus-visible) {
      box-shadow: var(--focus-ring), var(--shadow-paper);
    }

    /* stamped check dot replacing the radio */
    .va-nominee-selected::before {
      content: '';
      flex: none;
      width: 1rem;
      height: 1rem;
      border-radius: 50%;
      background: var(--color-crimson);
      box-shadow: inset 0 0 0 3px var(--color-paper-raised), inset 0 0 0 6px var(--color-crimson);
    }

    .va-nominee-option:not(.va-nominee-selected)::before {
      content: '';
      flex: none;
      width: 1rem;
      height: 1rem;
      border-radius: 50%;
      border: 1.5px solid var(--ink-faint);
    }

    .va-nominee-photo {
      width: 48px;
      height: 48px;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--color-paper-line);
      flex: none;
    }

    /* expand button: always visible (touch), corner of the photo */
    .va-photo-wrap { position: relative; flex: none; display: flex; }

    .va-expand {
      position: absolute;
      top: -6px;
      right: -6px;
      width: 22px;
      height: 22px;
      padding: 0;
      display: grid;
      place-items: center;
      border: 1px solid var(--color-paper-line);
      border-radius: 50%;
      background: var(--color-paper-raised);
      color: var(--color-navy);
      box-shadow: var(--shadow-paper);
      cursor: zoom-in;
    }

    /* 34px hit area; bigger would swallow taps meant to vote */
    .va-expand::after { content: ''; position: absolute; inset: -6px; }

    .va-expand:hover { border-color: var(--color-navy-line); }

    .va-expand:focus-visible { outline: none; box-shadow: var(--focus-ring); }

    .va-expand svg { width: 12px; height: 12px; }

    .va-nominee-info { display: flex; flex-direction: column; min-width: 0; }

    .va-nominee-name { color: var(--ink); }

    .va-nominee-desc { color: var(--ink-soft); font-size: var(--text-sm); }

    /* ---------- Banners: printed notices ---------- */
    .va-banner {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-md);
      border: 1px solid var(--color-paper-line);
      background: var(--color-paper-raised);
      font-size: var(--text-sm);
    }

    .va-banner-auth {
      justify-content: space-between;
    }

    .va-banner-actions { display: flex; gap: var(--space-2); }

    /* "Voto salvo!" toast: fixed overlay, out of flow, so nothing shifts.
       Sits just below the app header so it never covers Sair; no actions,
       so pointer-events: none lets clicks pass through. */
    .va-toast {
      position: fixed;
      top: 4.75rem;
      right: var(--space-4);
      z-index: 1000;
      max-width: calc(100vw - 2 * var(--space-4));
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-md);
      border: 1px solid var(--color-paper-line);
      background: var(--state-success-bg);
      color: var(--state-success);
      font-size: var(--text-sm);
      font-weight: 600;
      box-shadow: var(--shadow-paper);
      pointer-events: none;
      opacity: 0;
      transform: translateY(-8px);
      transition: opacity var(--dur-base) var(--ease-settle),
        transform var(--dur-base) var(--ease-settle);
    }

    .va-toast-visible {
      opacity: 1;
      transform: none;
    }

    @media (max-width: 480px) {
      .va-toast {
        right: var(--space-3);
        max-width: calc(100vw - 2 * var(--space-3));
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .va-toast,
      .va-toast-visible {
        transform: none;
        transition: none;
      }
    }

    .va-seal-dot {
      width: 0.55em;
      height: 0.55em;
      border-radius: 50%;
      background: var(--state-success);
    }

    .va-banner-error {
      background: var(--state-error-bg);
      color: var(--state-error);
      font-weight: 600;
    }

    .va-banner-waiting {
      justify-content: center;
      color: var(--ink-soft);
      letter-spacing: 0.04em;
    }

    /* ---------- Results: the reveal ----------
       Orchestration (unfold, row rise, gold rise) lives in styles.css
       (.reveal-unfold / .reveal-row / .reveal-gold). */

    .va-results {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      position: relative;
    }

    .va-result-row {
      position: relative; /* paints above the absolute .envelope-liner--interior */
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      border: 1px solid var(--color-paper-line);
      border-radius: var(--radius-md);
      background: var(--color-paper);
    }

    .va-result-winner {
      border-color: var(--color-gold);
    }

    .va-result-body { flex: 1; display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }

    .va-result-line {
      display: flex;
      align-items: baseline;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .va-result-name { color: var(--ink); font-size: var(--text-md); }

    .va-result-winner .va-result-name {
      font-family: var(--font-display);
      font-size: var(--text-lg);
      color: var(--color-gold-ink);
    }

    .va-bar-track {
      height: 10px;
      width: 100%;
      border-radius: 999px;
      background: var(--color-paper-deep);
      overflow: hidden;
    }

    .va-bar-fill {
      height: 100%;
      border-radius: 999px;
      background: var(--color-navy-soft);
      transition: width var(--dur-slow) var(--ease-settle);
    }

    .va-bar-fill-gold { background: linear-gradient(90deg, var(--color-gold-deep), var(--color-gold-soft)); }

    .va-result-count { font-size: var(--text-xs); color: var(--ink-soft); }

    .va-no-votes {
      position: relative; /* paints above the absolute .envelope-liner--interior */
      color: var(--ink-soft);
      font-style: italic;
      margin: 0;
      text-align: center;
      padding: var(--space-3);
      background: var(--color-paper);
      border: 1px solid var(--color-paper-line-faint);
      border-radius: var(--radius-md);
    }

    /* ---------- Unavailable state ---------- */
    .va-unavailable { max-width: 30rem; margin: var(--space-7) auto; }

    .va-unavailable-text { margin: 0; font-size: var(--text-md); }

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

  constructor(private api: ApiService, private route: ActivatedRoute, private auth: AuthService) {}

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
