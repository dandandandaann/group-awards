import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { VoteAwardPage } from './vote-award.page';
import { AwardDetail } from '../../core/api.service';

const award: AwardDetail = {
  id: 'a1',
  ownerId: 'o1',
  slug: 'test-award',
  title: 'Test Award',
  description: null,
  status: 1,
  categories: [
    {
      id: 'c1',
      name: 'Best Picture',
      displayOrder: 0,
      revealedAt: null,
      nominees: [
        { id: 'n1', name: 'Movie A', description: null, imageUrl: null, displayOrder: 0 },
        { id: 'n2', name: 'Movie B', description: null, imageUrl: null, displayOrder: 1 },
      ],
    },
    {
      id: 'c2',
      name: 'Best Actor',
      displayOrder: 1,
      revealedAt: null,
      nominees: [
        { id: 'n3', name: 'Actor A', description: null, imageUrl: null, displayOrder: 0 },
      ],
    },
  ],
};

describe('VoteAwardPage', () => {
  let fixture: ComponentFixture<VoteAwardPage>;
  let component: VoteAwardPage;
  let http: HttpTestingController;

  beforeEach(async () => {
    const fakeAuth = {
      currentUser: signal({
        id: 'u1', email: 'v@e.x', displayName: 'Voter', isGlobalAdmin: false,
      }),
    } as never;
    await TestBed.configureTestingModule({
      imports: [VoteAwardPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'test-award' }) } } },
        { provide: AuthService, useValue: fakeAuth },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VoteAwardPage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/awards/test-award').flush(award);
    http.expectOne('/api/awards/test-award/my-votes').flush({ votes: {} });
    http.expectOne('/api/awards/test-award/results').flush([]);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('issues PUT immediately on selection', () => {
    component.vote('c1', 'n1');

    const req = http.expectOne('/api/categories/c1/vote');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nomineeId: 'n1' });
    req.flush(null);

    expect(component.myVotes()['c1']).toBe('n1');
    expect(component.selection()['c1']).toBe('n1');
  });

  it('converges rapid re-selections: both PUTs issued, last payload wins', () => {
    component.vote('c1', 'n1');
    component.vote('c1', 'n2');

    const first = http.expectOne('/api/categories/c1/vote');
    expect(first.request.body).toEqual({ nomineeId: 'n1' });
    first.flush(null);

    const second = http.expectOne('/api/categories/c1/vote');
    expect(second.request.body).toEqual({ nomineeId: 'n2' });
    second.flush(null);

    expect(component.selection()['c1']).toBe('n2');
    expect(component.myVotes()['c1']).toBe('n2');
  });

  it('on 409 reverts selection, shows alert banner and re-fetches award', () => {
    component.vote('c1', 'n1');
    const req = http.expectOne('/api/categories/c1/vote');
    req.flush({ error: 'Votação encerrada.' }, { status: 409, statusText: 'Conflict' });

    expect(component.selection()['c1']).toBeUndefined();
    expect(component.error()).toBe('Votação encerrada.');

    // award re-fetch after failure (page reloads votes + results too)
    const refetch = http.expectOne('/api/awards/test-award');
    refetch.flush({ ...award });
    http.expectOne('/api/awards/test-award/my-votes').flush({ votes: {} });
    http.expectOne('/api/awards/test-award/results').flush([]);

    fixture.detectChanges();
    const banner = fixture.nativeElement.querySelector('[role="alert"]');
    expect(banner?.textContent).toContain('Votação encerrada.');
  });

  it('retries the queued selection when an in-flight PUT fails', () => {
    component.vote('c1', 'n1');
    component.vote('c1', 'n2'); // queued while first PUT is in flight

    const first = http.expectOne('/api/categories/c1/vote');
    expect(first.request.body).toEqual({ nomineeId: 'n1' });
    first.flush({ error: 'boom' }, { status: 500, statusText: 'Server Error' });

    // queued click is retried instead of being discarded
    const retry = http.expectOne('/api/categories/c1/vote');
    expect(retry.request.body).toEqual({ nomineeId: 'n2' });
    retry.flush(null);

    expect(component.selection()['c1']).toBe('n2');
    expect(component.myVotes()['c1']).toBe('n2');
    expect(component.error()).toBe('');
  });

  it('shows one mounted "Voto salvo!" toast and restarts its 2s timer on re-vote', () => {
    vi.useFakeTimers();
    try {
      const toasts = () => fixture.nativeElement.querySelectorAll('[role="status"]');
      expect(toasts().length).toBe(1); // live region mounted before any vote
      expect(toasts()[0].textContent.trim()).toBe('');

      component.vote('c1', 'n1');
      http.expectOne('/api/categories/c1/vote').flush(null);
      fixture.detectChanges();
      expect(component.saved()).toBe(true);
      expect(toasts()[0].textContent).toContain('Voto salvo!');

      vi.advanceTimersByTime(1500);
      component.vote('c2', 'n3');
      http.expectOne('/api/categories/c2/vote').flush(null);
      fixture.detectChanges();
      expect(toasts().length).toBe(1);

      vi.advanceTimersByTime(1500); // 3s after first vote, 1.5s after second
      expect(component.saved()).toBe(true);

      vi.advanceTimersByTime(500 + 300);
      fixture.detectChanges();
      expect(component.saved()).toBe(false);
      expect(toasts().length).toBe(1);
      expect(toasts()[0].textContent.trim()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('does not render a save button', () => {
    fixture.detectChanges();
    const saveButton = fixture.nativeElement.querySelector('.va-save-btn');
    expect(saveButton).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Salvar voto');
  });
});
