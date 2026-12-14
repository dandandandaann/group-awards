import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AwardDetail, CategoryResult } from '../../core/api.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { StagePage, STAGE_TEXT, buildCard } from './stage.page';

const award = (over: Partial<AwardDetail> = {}): AwardDetail => ({
  id: 'a1',
  isHidden: false,
  ownerId: 'o1',
  slug: 'oscar',
  title: 'Oscar da Firma',
  description: null,
  status: 2,
  categories: [
    {
      id: 'c2', name: 'Melhor Desculpa', description: null, displayOrder: 1, revealedAt: null,
      nominees: [{ id: 'n3', name: 'Gato doente', description: null, imageUrl: null, displayOrder: 0 }],
    },
    {
      id: 'c1', name: 'Rainha do Café', description: null, displayOrder: 0, revealedAt: null,
      nominees: [
        { id: 'n1', name: 'Carla', description: null, imageUrl: null, displayOrder: 0 },
        { id: 'n2', name: 'Diego', description: null, imageUrl: null, displayOrder: 1 },
      ],
    },
  ],
  ...over,
});

const single: CategoryResult = {
  categoryId: 'c1', categoryName: 'Rainha do Café', winnerIds: ['n1'],
  nominees: [
    { id: 'n1', name: 'Carla', imageUrl: null, voteCount: 5 },
    { id: 'n2', name: 'Diego', imageUrl: null, voteCount: 2 },
  ],
};

const tie: CategoryResult = {
  categoryId: 'c1', categoryName: 'Rainha do Café', winnerIds: ['n1', 'n2'],
  nominees: [
    { id: 'n1', name: 'Carla', imageUrl: null, voteCount: 3 },
    { id: 'n2', name: 'Diego', imageUrl: null, voteCount: 3 },
  ],
};

const zero: CategoryResult = {
  categoryId: 'c1', categoryName: 'Rainha do Café', winnerIds: [],
  nominees: [
    { id: 'n1', name: 'Carla', imageUrl: null, voteCount: 0 },
    { id: 'n2', name: 'Diego', imageUrl: null, voteCount: 0 },
  ],
};

describe('StagePage', () => {
  let fixture: ComponentFixture<StagePage>;
  let component: StagePage;
  let http: HttpTestingController;
  let router: Router;
  let navigate: ReturnType<typeof vi.spyOn>;

  async function setup(userId = 'o1', data: AwardDetail = award(), isGlobalAdmin = false) {
    const fakeAuth = {
      currentUser: signal({ id: userId, email: 'x@e.x', displayName: 'X', isGlobalAdmin }),
    } as never;
    await TestBed.configureTestingModule({
      imports: [StagePage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ slug: 'oscar' }) } } },
        { provide: AuthService, useValue: fakeAuth },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(StagePage);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/awards/oscar').flush(data);
    fixture.detectChanges();
  }

  const q = (id: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(`[data-testid="${id}"]`);

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('shows the owner envelope 1, in displayOrder, sealed', async () => {
    await setup();
    expect(q('stage-title')?.textContent).toContain('Rainha do Café');
    expect(q('stage-envelope-of')?.textContent).toContain('Envelope 1 de 2');
    expect(q('stage-pill')?.textContent).toContain(STAGE_TEXT.open);
    expect(q('stage')?.classList.contains('is-open')).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('2 indicados');
  });

  it('opening an unrevealed envelope asks to confirm, then reveals and fetches results', async () => {
    await setup();
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);

    await component.press();

    expect(confirm).toHaveBeenCalledWith(expect.anything(), STAGE_TEXT.revealConfirm);
    const reveal = http.expectOne('/api/categories/c1/reveal');
    expect(reveal.request.method).toBe('POST');
    reveal.flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();

    expect(component.phase()).toBe('open');
    expect(q('stage')?.classList.contains('is-open')).toBe(true);
    expect(q('stage-winner')?.textContent).toContain('Carla');
    expect(q('stage-byline')?.textContent).toContain('5 de 7 votos');
    expect(q('stage-live')?.textContent).toContain('Vencedor: Carla, com 5 de 7 votos.');
    expect(q('stage-pill')?.textContent).toContain(STAGE_TEXT.next);
    expect(q('stage-again')).not.toBeNull();
  });

  it('cancelling the confirm does nothing', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(false);

    await component.press();
    fixture.detectChanges();

    http.expectNone('/api/categories/c1/reveal');
    expect(component.phase()).toBe('sealed');
    expect(component.busy()).toBe(false);
  });

  it('"Fechar e ver de novo" reseals; opening again replays with no confirm', async () => {
    await setup();
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);

    component.closeAgain();
    expect(component.phase()).toBe('sealed');
    await component.press();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(component.phase()).toBe('open');
  });

  it('a tie card lists every winner with "votos cada"', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(tie);
    fixture.detectChanges();

    expect(q('stage-tie')?.textContent).toContain('Empate');
    const names = [...fixture.nativeElement.querySelectorAll('.card-line')].map((n) => n.textContent.trim());
    expect(names).toEqual(['Carla', 'Diego']);
    expect(q('stage-byline')?.textContent).toContain('3 votos cada');
    expect(q('stage-live')?.textContent).toContain('Empate: Carla e Diego, com 3 votos cada.');
  });

  it('a winner with a photo gets the portrait with the medal pinned to it', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush({
      ...single, nominees: [{ ...single.nominees[0], imageUrl: '/uploads/carla.webp' }, single.nominees[1]],
    });
    fixture.detectChanges();

    const photo = q('stage-photo');
    expect(photo?.querySelector('img')?.getAttribute('src')).toBe('/uploads/carla.webp');
    expect(photo?.querySelector('.medal')).not.toBeNull();
    expect(q('stage-winner')?.textContent).toContain('Carla');
    expect(q('stage-byline')?.textContent).toContain('5 de 7 votos');
  });

  it('a tie with a winner missing a photo keeps the text-only card', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush({
      ...tie, nominees: [{ ...tie.nominees[0], imageUrl: '/uploads/carla.webp' }, tie.nominees[1]],
    });
    fixture.detectChanges();

    expect(q('stage-photo')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.medal').length).toBe(1);
    expect(q('stage-tie')?.textContent).toContain('Empate');
  });

  it('a tie where everyone has a photo shows a portrait and a medal per winner', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush({
      ...tie, nominees: tie.nominees.map((n) => ({ ...n, imageUrl: `/uploads/${n.id}.webp` })),
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="stage-photo"]').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.card-photo .medal').length).toBe(2);
    const names = [...fixture.nativeElement.querySelectorAll('.card-line')].map((n) => n.textContent.trim());
    expect(names).toEqual(['Carla', 'Diego']);
    expect(q('stage-byline')?.textContent).toContain('3 votos cada');
  });

  it('a tie of five or more runs the names on, separated by a middle dot', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    const names = ['Ana', 'Bia', 'Caio', 'Davi', 'Eva'];
    http.expectOne('/api/categories/c1/results').flush({
      categoryId: 'c1', categoryName: 'Rainha do Café', winnerIds: names,
      nominees: names.map((n) => ({ id: n, name: n, imageUrl: null, voteCount: 1 })),
    });
    fixture.detectChanges();

    const winner = q('stage-winner')!;
    expect(winner.classList.contains('is-run')).toBe(true);
    expect(winner.textContent!.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()).toBe('Ana · Bia · Caio · Davi · Eva');
    expect(winner.querySelectorAll('.card-sep').length).toBe(4);
  });

  it('a tie of four keeps one name per line', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    const names = ['Ana', 'Bia', 'Caio', 'Davi'];
    http.expectOne('/api/categories/c1/results').flush({
      categoryId: 'c1', categoryName: 'Rainha do Café', winnerIds: names,
      nominees: names.map((n) => ({ id: n, name: n, imageUrl: null, voteCount: 1 })),
    });
    fixture.detectChanges();

    expect(q('stage-winner')!.classList.contains('is-run')).toBe(false);
    expect(fixture.nativeElement.querySelector('.card-sep')).toBeNull();
  });

  it('a zero-vote card says so, with no medal', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(zero);
    fixture.detectChanges();

    expect(q('stage-winner')?.textContent).toContain('Sem votos nesta categoria');
    expect(fixture.nativeElement.querySelector('.medal')).toBeNull();
    expect(q('stage-byline')).toBeNull();
  });

  it('a failed reveal shows the overlay toast and restores the pill', async () => {
    await setup();
    vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush({ error: 'x' }, { status: 500, statusText: 'Err' });
    fixture.detectChanges();

    expect(q('stage-toast')?.textContent).toContain(STAGE_TEXT.revealError);
    expect(component.phase()).toBe('sealed');
    expect(component.pillBusy()).toBe(false);
  });

  it('reveal ok but results failed: says so, and the retry fetches results only', async () => {
    await setup();
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush({ error: 'x' }, { status: 500, statusText: 'Err' });
    fixture.detectChanges();

    expect(q('stage-toast')?.textContent).toContain(STAGE_TEXT.resultsError);
    expect(component.pillBusy()).toBe(false);

    await component.press();
    http.expectNone('/api/categories/c1/reveal');
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(component.phase()).toBe('open');
  });

  it('a double click on the pill opens one confirm and sends one reveal', async () => {
    await setup();
    let answer!: (v: boolean) => void;
    const confirm = vi.spyOn(ConfirmDialog, 'open')
      .mockReturnValue(new Promise<boolean>((r) => (answer = r)));
    const pill = q('stage-pill')!;

    pill.click();
    pill.click();
    answer(true);
    await new Promise((r) => setTimeout(r));

    expect(confirm).toHaveBeenCalledTimes(1);
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);
  });

  it('a held Enter opens one confirm and sends one reveal', async () => {
    await setup();
    let answer!: (v: boolean) => void;
    const confirm = vi.spyOn(ConfirmDialog, 'open')
      .mockReturnValue(new Promise<boolean>((r) => (answer = r)));

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    for (let i = 0; i < 5; i++) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }));
    }
    answer(true);
    await new Promise((r) => setTimeout(r));
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);
    // still held after the card is out: the repeats must not press on to the next envelope
    for (let i = 0; i < 3; i++) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true }));
    }
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(q('stage-envelope-of')?.textContent).toContain('Envelope 1 de 2');
  });

  it('a held Enter on the focused pill does not re-click it', async () => {
    await setup();
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, cancelable: true, bubbles: true });
    q('stage-pill')!.dispatchEvent(held);
    expect(held.defaultPrevented).toBe(true);
  });

  it('an already revealed envelope opens at once, without a confirm', async () => {
    const data = award();
    data.categories[1].revealedAt = '2026-01-01T00:00:00Z';
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await setup('o1', data);
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();

    expect(confirm).not.toHaveBeenCalled();
    expect(component.phase()).toBe('open');
  });

  it('revealing skips the confirm once another category of the award is revealed', async () => {
    const data = award();
    data.categories.find((c) => c.id === 'c2')!.revealedAt = '2026-01-01T00:00:00Z';
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);
    await setup('o1', data);
    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();

    expect(confirm).not.toHaveBeenCalled();
    expect(component.phase()).toBe('open');
  });

  it('asks the confirm for the first reveal only, not for the next one in the same session', async () => {
    await setup();
    const confirm = vi.spyOn(ConfirmDialog, 'open').mockResolvedValue(true);

    await component.press();
    http.expectOne('/api/categories/c1/reveal').flush(null);
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();
    expect(confirm).toHaveBeenCalledTimes(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    await component.press();
    http.expectOne('/api/categories/c2/reveal').flush(null);
    http.expectOne('/api/categories/c2/results').flush(single);
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(component.phase()).toBe('open');
  });

  it('arrow keys move between envelopes', async () => {
    await setup();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(q('stage-envelope-of')?.textContent).toContain('Envelope 2 de 2');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(q('stage-envelope-of')?.textContent).toContain('Envelope 1 de 2');
  });

  it('redirects anyone but the owner or a global admin', async () => {
    await setup('someone-else');
    expect(navigate).toHaveBeenCalledWith(['/awards', 'oscar'], { replaceUrl: true });
    expect(q('stage-envelope')).toBeNull();
  });

  it('lets a global admin in', async () => {
    await setup('admin', award(), true);
    expect(navigate).not.toHaveBeenCalled();
    expect(q('stage-envelope')).not.toBeNull();
  });

  it('before voting closes shows the award title and the not-closed caption, no envelope', async () => {
    await setup('o1', award({ status: 1 }));
    expect(q('stage-title')?.textContent).toContain('Oscar da Firma');
    expect(q('stage-not-closed')?.textContent).toContain(STAGE_TEXT.notClosed);
    expect(q('stage-envelope')).toBeNull();
    expect(q('stage-pill')).toBeNull();
  });
});

describe('buildCard', () => {
  it('uses singular vote words', () => {
    const r: CategoryResult = {
      categoryId: 'c', categoryName: 'C', winnerIds: ['a'],
      nominees: [{ id: 'a', name: 'A', imageUrl: null, voteCount: 1 }],
    };
    expect(buildCard(r).byline).toBe('1 de 1 voto');
  });

  const tieOf = (n: number, withPhoto: (i: number) => boolean): CategoryResult => ({
    categoryId: 'c', categoryName: 'C', winnerIds: [...Array(n).keys()].map((i) => `w${i}`),
    nominees: [...Array(n).keys()].map((i) => ({
      id: `w${i}`, name: `W${i}`, imageUrl: withPhoto(i) ? `/uploads/w${i}.webp` : null, voteCount: 1,
    })),
  });

  it('carries the photos when every winner has one, up to four', () => {
    expect(buildCard({ ...single, nominees: [{ ...single.nominees[0], imageUrl: '/uploads/c.webp' }, single.nominees[1]] }).photos)
      .toEqual(['/uploads/c.webp']);
    expect(buildCard(tieOf(4, () => true)).photos).toEqual(['/uploads/w0.webp', '/uploads/w1.webp', '/uploads/w2.webp', '/uploads/w3.webp']);
  });

  it('keeps the text-only card when a winner has no photo or the tie is over four', () => {
    expect(buildCard(single).photos).toEqual([]);
    expect(buildCard(tieOf(2, (i) => i === 0)).photos).toEqual([]);
    expect(buildCard(tieOf(5, () => true)).photos).toEqual([]);
    expect(buildCard(zero).photos).toEqual([]);
  });
});
