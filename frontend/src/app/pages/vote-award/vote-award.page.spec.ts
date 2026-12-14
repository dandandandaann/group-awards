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
  isHidden: false,
  ownerId: 'o1',
  slug: 'test-award',
  title: 'Test Award',
  description: null,
  status: 1,
  categories: [
    {
      id: 'c1',
      name: 'Best Picture',
      description: null,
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
      description: null,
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

  describe('image viewer', () => {
    // jsdom has no showModal(); a minimal stand-in that keeps open + close event semantics
    beforeAll(() => {
      const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
      proto['showModal'] ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
      proto['close'] ??= function (this: HTMLDialogElement) {
        if (!this.hasAttribute('open')) return;
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      };
    });

    const withImages = (status: number): AwardDetail => ({
      ...award,
      status,
      categories: [{
        ...award.categories[0],
        nominees: [
          { id: 'n1', name: 'Movie A', description: null, imageUrl: '/img/a.png', displayOrder: 0 },
          { id: 'n2', name: 'Movie B', description: null, imageUrl: null, displayOrder: 1 },
        ],
      }],
    });
    const q = (sel: string) => fixture.nativeElement.querySelector(sel);

    it('expand opens the viewer without voting; Fechar closes it and returns focus', () => {
      component.award.set(withImages(1));
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.va-expand');
      expect(buttons.length).toBe(1); // no button for the nominee without imageUrl
      const expand = buttons[0] as HTMLButtonElement;
      expect(expand.type).toBe('button');
      expect(expand.getAttribute('aria-label')).toBe('Ver imagem de Movie A em tela cheia');

      expand.focus();
      expand.click();
      fixture.detectChanges();

      http.expectNone('/api/categories/c1/vote');
      expect(component.selection()['c1']).toBeUndefined();
      expect((q('.va-radio') as HTMLInputElement).checked).toBe(false);

      const dialog = q('dialog.iv-dialog') as HTMLDialogElement;
      expect(dialog.open).toBe(true);
      expect((q('.iv-image') as HTMLImageElement).getAttribute('src')).toBe('/img/a.png');
      expect(document.activeElement).toBe(q('.iv-close'));
      expect(document.documentElement.style.overflow).toBe('hidden');

      (q('.iv-close') as HTMLButtonElement).click();
      fixture.detectChanges();
      expect(dialog.open).toBe(false);
      expect(document.activeElement).toBe(expand);
      expect(document.documentElement.style.overflow).toBe('');
    });

    it('opens from the results view and closes on backdrop click', () => {
      component.award.set(withImages(2));
      component.results.set(new Map([['c1', {
        categoryId: 'c1', winnerIds: ['n1'],
        nominees: [
          { id: 'n1', name: 'Movie A', imageUrl: '/img/a.png', voteCount: 2 },
          { id: 'n2', name: 'Movie B', imageUrl: null, voteCount: 0 },
        ],
      } as never]]));
      fixture.detectChanges();

      const expand = q('.va-result-row .va-expand') as HTMLButtonElement;
      expand.click();
      fixture.detectChanges();
      const dialog = q('dialog.iv-dialog') as HTMLDialogElement;
      expect(dialog.open).toBe(true);

      (q('.iv-image') as HTMLElement).click(); // clicks on the image keep it open
      expect(dialog.open).toBe(true);

      dialog.click(); // target === dialog: the dark area
      fixture.detectChanges();
      expect(dialog.open).toBe(false);
      expect(document.activeElement).toBe(expand);
    });
  });

  it('shows facts, deadpan default, progress and tile states', () => {
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.facts')?.textContent).toContain('2 categorias · 3 indicados');
    expect(el.querySelector('.deadpan')?.textContent)
      .toContain('Uma cerimônia muito séria para assuntos que não são.');
    expect(el.querySelector('[data-testid="vote-progress"]')?.textContent?.replace(/\s+/g, ' ').trim())
      .toBe('Você votou em 0 de 2');

    component.vote('c2', 'n3');
    http.expectOne('/api/categories/c2/vote').flush(null);
    fixture.detectChanges();
    const states = [...el.querySelectorAll('.tile-state')].map((s) => s.textContent?.trim());
    expect(states).toEqual(['Votando agora', 'Votado']);
    expect(el.querySelector('[data-testid="vote-progress"]')?.textContent).toContain('1');
    expect(el.querySelectorAll('.stamp.is-stamped').length).toBe(1);

    component.award.set({ ...award, categories: [{ ...award.categories[1] }] });
    fixture.detectChanges();
    expect(el.querySelector('.facts')?.textContent).toContain('1 categoria · 1 indicado');
  });

  it('shows Lacrado/Revelado and the sealed envelope when closed', () => {
    component.award.set({ ...award, status: 2 });
    component.results.set(new Map([['c1', {
      categoryId: 'c1', categoryName: 'Best Picture', winnerIds: ['n1', 'n2'],
      nominees: [
        { id: 'n1', name: 'Movie A', imageUrl: null, voteCount: 1 },
        { id: 'n2', name: 'Movie B', imageUrl: null, voteCount: 1 },
      ],
    }]]));
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect([...el.querySelectorAll('.tile-state')].map((s) => s.textContent?.trim()))
      .toEqual(['Revelado', 'Lacrado']);
    expect(el.querySelectorAll('.va-winner-name').length).toBe(2);
    expect(el.textContent).toContain('A Academia decidiu. Não cabe recurso.');
    expect(el.querySelector('.va-sealed')?.textContent).toContain('Aguardando revelação dos resultados');
  });

  it('does not render a save button', () => {
    fixture.detectChanges();
    const saveButton = fixture.nativeElement.querySelector('.va-save-btn');
    expect(saveButton).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Salvar voto');
  });
});
