import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, AwardDetail, CategoryResult } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-vote-award',
  imports: [FormsModule, RouterLink],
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

    /* navy liner pattern, visible only at the fold under the content */
    .va-envelope-liner {
      position: absolute;
      inset: auto 0 0 0;
      height: 42%;
      background:
        repeating-linear-gradient(45deg,
          rgba(52, 63, 99, 0.55) 0 10px,
          rgba(27, 36, 64, 0.55) 10px 20px),
        var(--color-navy);
      opacity: 0;
      pointer-events: none;
    }

    .va-envelope:has(.va-results-revealed) .va-envelope-liner { opacity: 1; }

    /* wax seal has cracked — torn crimson edge across the card head */
    .va-seal-crack {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg,
        var(--color-crimson-deep) 0 12%, transparent 12% 18%,
        var(--color-crimson) 18% 34%, transparent 34% 40%,
        var(--color-crimson-deep) 40% 62%, transparent 62% 68%,
        var(--color-crimson) 68% 86%, transparent 86% 92%,
        var(--color-crimson-deep) 92% 100%);
      animation: va-crack-snap 420ms var(--ease-tension) both;
    }

    .va-envelope-head {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding-bottom: var(--space-4);
      border-bottom: 1px dashed #c9c2b2;
      margin-bottom: var(--space-4);
    }

    .va-category-name {
      flex: 1;
      margin: 0;
      font-size: var(--text-xl);
      color: var(--color-navy);
    }

    .va-voted-tag { color: var(--color-gold-deep); white-space: nowrap; }

    /* ---------- Wax seal stamp (category icon) ---------- */
    .va-wax-seal {
      flex: none;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 35% 30%, #c8434e, var(--color-crimson) 55%, var(--color-crimson-deep));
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
      border: 1px solid #ddd5c4;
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

    .va-radio:focus-visible + .va-nominee-photo,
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
      border: 1.5px solid #c9c2b2;
    }

    .va-nominee-photo {
      width: 48px;
      height: 48px;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid #ddd5c4;
      flex: none;
    }

    .va-nominee-info { display: flex; flex-direction: column; min-width: 0; }

    .va-nominee-name { color: var(--ink); }

    .va-nominee-desc { color: var(--ink-soft); font-size: var(--text-sm); }

    .va-save-btn { align-self: flex-start; margin-top: var(--space-3); }

    /* ---------- Banners: printed notices ---------- */
    .va-banner {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-md);
      border: 1px solid #ddd5c4;
      background: var(--color-paper-raised);
      font-size: var(--text-sm);
    }

    .va-banner-auth {
      border-left: 3px solid var(--color-navy);
      justify-content: space-between;
    }

    .va-banner-actions { display: flex; gap: var(--space-2); }

    .va-banner-saved {
      border-left: 3px solid var(--state-success);
      background: var(--state-success-bg);
      color: var(--state-success);
      font-weight: 600;
    }

    .va-seal-dot {
      width: 0.55em;
      height: 0.55em;
      border-radius: 50%;
      background: var(--state-success);
    }

    .va-banner-error {
      border-left: 3px solid var(--state-error);
      background: var(--state-error-bg);
      color: var(--state-error);
      font-weight: 600;
    }

    .va-banner-waiting {
      justify-content: center;
      border-left: 3px solid var(--color-gold);
      color: var(--ink-soft);
      letter-spacing: 0.04em;
    }

    /* ---------- Results: the reveal ---------- */
    .va-results {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    /* THE REVEAL — orchestrated sequence on .va-results-revealed:
       1) card unfolds (rotateX from the fold) with exponential settle,
       2) result rows rise staggered from the fold,
       3) winner names rise in gold. */

    .va-results-revealed {
      transform-origin: top center;
      animation: va-unfold 640ms var(--ease-settle) 120ms both;
    }

    @keyframes va-unfold {
      from {
        opacity: 0;
        transform: perspective(800px) rotateX(-14deg) translateY(14px) scale(0.97);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }

    .va-results-revealed .va-result-row {
      animation: va-rise 480ms var(--ease-settle) both;
      animation-delay: calc(420ms + var(--row-index, 0) * 90ms);
    }

    @keyframes va-rise {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: none; }
    }

    .va-results-revealed .va-winner-tag {
      animation: va-gold-rise 560ms var(--ease-settle) both;
      animation-delay: calc(520ms + var(--row-index, 0) * 90ms);
    }

    @keyframes va-gold-rise {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: none; }
    }

    /* results only re-animate when the reveal actually lands */
    .va-results:not(.va-results-revealed) .va-result-row { animation: none; }

    .va-result-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      border: 1px solid #ddd5c4;
      border-radius: var(--radius-md);
      background: var(--color-paper);
    }

    .va-result-winner {
      background: linear-gradient(180deg, var(--color-paper-raised), #f7efdb);
      border-color: var(--color-gold);
      box-shadow: inset 3px 0 0 var(--color-gold), var(--shadow-paper);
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
      color: var(--color-gold-deep);
    }

    .va-winner-tag {
      font-size: var(--text-xs);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: var(--tracking-caps);
      color: var(--color-navy);
      background: var(--color-gold);
      padding: 0.15rem 0.55rem;
      border-radius: 999px;
      white-space: nowrap;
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
      color: var(--ink-soft);
      font-style: italic;
      margin: 0;
      text-align: center;
      padding: var(--space-3);
    }

    /* ---------- Unavailable state ---------- */
    .va-unavailable { max-width: 30rem; margin: var(--space-7) auto; }

    .va-unavailable-text { margin: 0; font-size: var(--text-md); }

    /* ---------- Reduced motion: everything appears, nothing animates ---------- */
    @media (prefers-reduced-motion: reduce) {
      .va-seal-crack,
      .va-results-revealed,
      .va-results-revealed .va-result-row,
      .va-results-revealed .va-winner-tag {
        animation: none !important;
      }
    }
  `,
})
export class VoteAwardPage implements OnInit {
  award = signal<AwardDetail | null>(null);
  results = signal<Map<string, CategoryResult>>(new Map());
  myVotes = signal<Record<string, string>>({});
  selection = signal<Record<string, string>>({});
  loading = signal(true);
  unavailable = signal(false);
  error = signal('');
  saved = signal(false);

  constructor(private api: ApiService, private route: ActivatedRoute, private auth: AuthService) {}

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.api.getAwardBySlug(slug).subscribe({
      next: (award) => {
        this.award.set(award);
        if (this.auth.currentUser()) {
          this.loadMyVotes(slug);
        }
        this.loadResults(slug);
        this.loading.set(false);
      },
      error: () => {
        this.unavailable.set(true);
        this.loading.set(false);
      },
    });
  }

  private loadMyVotes(slug: string): void {
    this.api.myVotes(slug).subscribe({
      next: (res) => {
        this.myVotes.set(res.votes);
        this.selection.set({ ...res.votes });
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

  setSelection(categoryId: string, nomineeId: string): void {
    this.selection.update((s) => ({ ...s, [categoryId]: nomineeId }));
  }

  saveVote(categoryId: string): void {
    const nomineeId = this.selection()[categoryId];
    if (!nomineeId) return;
    this.api.vote(categoryId, nomineeId).subscribe({
      next: () => {
        this.saved.set(true);
        this.error.set('');
        setTimeout(() => this.saved.set(false), 2000);
      },
      error: (err) => this.error.set(err.error?.error ?? 'Não foi possível salvar o voto.'),
    });
  }

  maxVotes(result: CategoryResult): number {
    return Math.max(1, ...result.nominees.map((n) => n.voteCount));
  }

}
