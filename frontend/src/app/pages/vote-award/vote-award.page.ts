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
    .category-card { border: 1px solid #ddd; border-radius: 8px; padding: 1rem; margin: 1rem 0; }
    .nominee-option { display: flex; gap: 0.75rem; align-items: center; margin: 0.5rem 0; }
    .nominee-option img { width: 48px; height: 48px; object-fit: cover; border-radius: 4px; }
    .muted { color: #666; font-size: 0.85rem; }
    .btn { padding: 0.3rem 0.8rem; border: 1px solid #ddd; border-radius: 6px;
      background: #f8f8f8; cursor: pointer; }
    .btn.primary { background: #2563eb; color: white; border-color: #2563eb; }
    .bar-track { background: #eee; border-radius: 999px; height: 10px; width: 100%; }
    .bar-fill { background: #2563eb; height: 10px; border-radius: 999px; }
    .winner { color: #15803d; font-weight: 700; }
    .banner { background: #fef3c7; border: 1px solid #fcd34d; padding: 0.75rem 1rem;
      border-radius: 8px; margin: 1rem 0; }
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
