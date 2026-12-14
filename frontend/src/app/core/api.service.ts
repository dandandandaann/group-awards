import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Award {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string | null;
  status: number; // 0 Draft, 1 Open, 2 Closed
  categoryCount: number;
  isHidden: boolean;
}

export interface VotedAward {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string | null;
  status: number; // 0 Draft, 1 Open, 2 Closed
  votedCategoryCount: number;
  categoryCount: number;
  isHidden: boolean;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
  revealedAt: string | null;
  nominees: Nominee[];
}

export interface Nominee {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
}

export interface AwardDetail extends Omit<Award, 'categoryCount'> {
  categories: Category[];
}

export interface Voter {
  userId: string;
  displayName: string;
  votedCategoryCount: number;
}

export interface NomineeResult {
  id: string;
  name: string;
  imageUrl: string | null;
  voteCount: number;
}

export interface CategoryResult {
  categoryId: string;
  categoryName: string;
  nominees: NomineeResult[];
  winnerIds: string[];
}

export interface SiteInfo {
  contactEmail: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getSiteInfo(): Observable<SiteInfo> {
    return this.http.get<SiteInfo>('/api/site-info');
  }

  // ----- auth -----
  me(): Observable<{ id: string; email: string; displayName: string; isGlobalAdmin: boolean }> {
    return this.http.get('/api/users/me') as Observable<{
      id: string; email: string; displayName: string; isGlobalAdmin: boolean;
    }>;
  }

  // ----- awards -----
  createAward(title: string, description: string | null, slug: string | null = null): Observable<Award> {
    return this.http.post<Award>('/api/awards', { title, description, slug });
  }

  myAwards(): Observable<Award[]> {
    return this.http.get<Award[]>('/api/awards/mine');
  }

  votedAwards(): Observable<VotedAward[]> {
    return this.http.get<VotedAward[]>('/api/awards/voted');
  }

  getAwardBySlug(slug: string): Observable<AwardDetail> {
    return this.http.get<AwardDetail>(`/api/awards/${slug}`);
  }

  updateAward(id: string, title: string, description: string | null): Observable<Award> {
    return this.http.put<Award>(`/api/awards/${id}`, { title, description });
  }

  deleteAward(id: string): Observable<void> {
    return this.http.delete<void>(`/api/awards/${id}`);
  }

  openAward(id: string): Observable<Award> {
    return this.http.post<Award>(`/api/awards/${id}/open`, {});
  }

  setAwardVisibility(id: string, isHidden: boolean): Observable<Award> {
    return this.http.put<Award>(`/api/awards/${id}/visibility`, { isHidden });
  }

  closeAward(id: string): Observable<Award> {
    return this.http.post<Award>(`/api/awards/${id}/close`, {});
  }

  voters(id: string): Observable<Voter[]> {
    return this.http.get<Voter[]>(`/api/awards/${id}/voters`);
  }

  // ----- categories -----
  addCategory(awardId: string, name: string): Observable<Category> {
    return this.http.post<Category>(`/api/awards/${awardId}/categories`, { name });
  }

  /** Copies the category with its description and nominees; the copy's name ends in " - Duplicado". */
  duplicateCategory(id: string): Observable<Category> {
    return this.http.post<Category>(`/api/categories/${id}/duplicate`, null);
  }

  updateCategory(id: string, name: string, description?: string, displayOrder?: number): Observable<Category> {
    return this.http.put<Category>(`/api/categories/${id}`, { name, description, displayOrder });
  }

  deleteCategory(id: string): Observable<void> {
    return this.http.delete<void>(`/api/categories/${id}`);
  }

  // ----- nominees -----
  addNominee(categoryId: string, name: string, description: string | null): Observable<Nominee> {
    return this.http.post<Nominee>(`/api/categories/${categoryId}/nominees`, { name, description });
  }

  updateNominee(id: string, name: string | null, description: string | null,
    displayOrder?: number): Observable<Nominee> {
    return this.http.put<Nominee>(`/api/nominees/${id}`, { name, description, displayOrder });
  }

  deleteNominee(id: string): Observable<void> {
    return this.http.delete<void>(`/api/nominees/${id}`);
  }

  uploadNomineeImage(id: string, file: File): Observable<{ imageUrl: string }> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.http.post<{ imageUrl: string }>(`/api/nominees/${id}/image`, form);
  }

  // ----- votes -----
  vote(categoryId: string, nomineeId: string): Observable<void> {
    return this.http.put<void>(`/api/categories/${categoryId}/vote`, { nomineeId });
  }

  myVotes(slug: string): Observable<{ votes: Record<string, string> }> {
    return this.http.get<{ votes: Record<string, string> }>(`/api/awards/${slug}/my-votes`);
  }

  // ----- reveal & results -----
  reveal(categoryId: string): Observable<void> {
    return this.http.post<void>(`/api/categories/${categoryId}/reveal`, {});
  }

  categoryResults(categoryId: string): Observable<CategoryResult> {
    return this.http.get<CategoryResult>(`/api/categories/${categoryId}/results`);
  }

  awardResults(slug: string): Observable<CategoryResult[]> {
    return this.http.get<CategoryResult[]>(`/api/awards/${slug}/results`);
  }

  // ----- admin -----
  adminUsers(): Observable<{
    id: string; email: string; displayName: string;
    isBanned: boolean; isGlobalAdmin: boolean; createdAt: string; awardCount: number;
  }[]> {
    return this.http.get<{
      id: string; email: string; displayName: string;
      isBanned: boolean; isGlobalAdmin: boolean; createdAt: string; awardCount: number;
    }[]>('/api/admin/users');
  }

  banUser(id: string): Observable<void> {
    return this.http.put<void>(`/api/admin/users/${id}/ban`, {});
  }

  unbanUser(id: string): Observable<void> {
    return this.http.put<void>(`/api/admin/users/${id}/unban`, {});
  }

  resetPassword(id: string, newPassword: string): Observable<void> {
    return this.http.put<void>(`/api/admin/users/${id}/password`, { newPassword });
  }

  setGlobalAdmin(id: string, isGlobalAdmin: boolean): Observable<void> {
    return this.http.put<void>(`/api/admin/users/${id}/global-admin`, { isGlobalAdmin });
  }
}
