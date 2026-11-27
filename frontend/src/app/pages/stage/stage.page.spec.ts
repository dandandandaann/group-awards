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
    const confirm = vi.spyOn(ConfirmDialog, 'open');
    await setup('o1', data);
    http.expectOne('/api/categories/c1/results').flush(single);
    fixture.detectChanges();

    expect(confirm).not.toHaveBeenCalled();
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
});
