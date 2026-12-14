import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { ApiService, Nominee } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ManageAwardPage } from './manage-award.page';

describe('ManageAwardPage upload feedback', () => {
  let upload$: Subject<{ imageUrl: string }>;
  let page: ManageAwardPage;
  const nominee = { id: 'n1', name: 'Ana' } as Nominee;
  const input = { files: [new File(['x'], 'a.heic')], value: 'a.heic' } as unknown as HTMLInputElement;
  const pick = () => page.uploadImage(nominee, { target: input } as unknown as Event);

  beforeEach(() => {
    upload$ = new Subject();
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: { uploadNomineeImage: () => upload$, getAwardBySlug: () => new Subject() } },
        { provide: AuthService, useValue: { currentUser: () => null } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '' } } } },
      ],
    });
    page = TestBed.createComponent(ManageAwardPage).componentInstance;
  });

  it('shows an error toast with the pt-BR message on a 400 and resets the state', () => {
    pick();
    expect(page.uploadingId()).toBe('n1');
    upload$.error(new HttpErrorResponse({
      status: 400, error: { error: 'Only jpg, png, webp and heic images are allowed.' },
    }));
    expect(page.toast()).toEqual({
      kind: 'error', text: 'Formato de imagem não suportado. Use JPG, PNG, WebP ou HEIC.',
    });
    expect(page.uploadingId()).toBeNull();
    expect(input.value).toBe('');
  });

  it('shows the size message on a 413', () => {
    pick();
    upload$.error(new HttpErrorResponse({ status: 413, error: '<html></html>' }));
    expect(page.toast()).toEqual({ kind: 'error', text: 'Arquivo grande demais (máx 10 MB).' });
  });

  it('shows a generic pt-BR message on a network failure', () => {
    pick();
    upload$.error(new HttpErrorResponse({ status: 0 }));
    expect(page.toast()!.kind).toBe('error');
    expect(page.toast()!.text).toMatch(/conexão/);
  });

  it('shows a success toast and resets the state', () => {
    pick();
    upload$.next({ imageUrl: '/x.jpg' });
    expect(page.toast()).toEqual({ kind: 'success', text: 'Foto enviada.' });
    expect(page.uploadingId()).toBeNull();
  });

  it('ignores a second pick while one upload is in progress', () => {
    pick();
    pick();
    expect(page.uploadingId()).toBe('n1');
  });
});

describe('ManageAwardPage image viewer', () => {
  let fixture: ComponentFixture<ManageAwardPage>;
  let page: ManageAwardPage;
  const q = (sel: string) => fixture.nativeElement.querySelector(sel);

  beforeAll(() => {
    // jsdom has no showModal(); minimal stand-in that keeps open + close event semantics
    const proto = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
    proto['showModal'] ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
    proto['close'] ??= function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: { getAwardBySlug: () => new Subject(), voters: () => new Subject() } },
        { provide: AuthService, useValue: { currentUser: () => ({ id: 'o1', isGlobalAdmin: false }) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '' } } } },
      ],
    });
    fixture = TestBed.createComponent(ManageAwardPage);
    page = fixture.componentInstance;
  });

  const withImages = (status: number) => ({
    id: 'a1', ownerId: 'o1', slug: 's', title: 'T', description: null, status,
    categories: [{
      id: 'c1', name: 'Cat', description: null, displayOrder: 0,
      revealedAt: status === 2 ? '2026-01-01T00:00:00Z' : null,
      nominees: [
        { id: 'n1', name: 'Movie A', description: null, imageUrl: '/img/a.png', displayOrder: 0 },
        { id: 'n2', name: 'Movie B', description: null, imageUrl: null, displayOrder: 1 },
      ],
    }],
  }) as never;

  it('opens the viewer from the draft roster; no button without an image', () => {
    page.award.set(withImages(0));
    page.loading.set(false);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.ma-roster .va-expand');
    expect(buttons.length).toBe(1);
    (buttons[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect((q('dialog.iv-dialog') as HTMLDialogElement).open).toBe(true);
    expect((q('.iv-image') as HTMLImageElement).getAttribute('src')).toBe('/img/a.png');
    expect((q('.iv-image') as HTMLImageElement).getAttribute('alt')).toBe('Movie A');
  });

  it('returns focus to the expand button when the viewer closes', () => {
    page.award.set(withImages(0));
    page.loading.set(false);
    fixture.detectChanges();

    const expand = fixture.nativeElement.querySelector('.ma-roster .va-expand') as HTMLButtonElement;
    expand.focus();
    expand.click();
    fixture.detectChanges();
    const dialog = q('dialog.iv-dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);

    (q('.iv-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(expand);
  });

  it('opens the viewer from revealed results; no button without an image', () => {
    page.award.set(withImages(2));
    page.results.set(new Map([['c1', {
      categoryId: 'c1', winnerIds: ['n1'],
      nominees: [
        { id: 'n1', name: 'Movie A', imageUrl: '/img/a.png', voteCount: 2 },
        { id: 'n2', name: 'Movie B', imageUrl: null, voteCount: 0 },
      ],
    } as never]]));
    page.loading.set(false);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('.ma-results .va-expand');
    expect(buttons.length).toBe(1);
    (buttons[0] as HTMLButtonElement).click();
    fixture.detectChanges();

    expect((q('dialog.iv-dialog') as HTMLDialogElement).open).toBe(true);
    expect((q('.iv-image') as HTMLImageElement).getAttribute('src')).toBe('/img/a.png');
  });
});

describe('ManageAwardPage visibility switch', () => {
  let fixture: ComponentFixture<ManageAwardPage>;
  let page: ManageAwardPage;
  let setVisibility: ReturnType<typeof vi.fn>;
  const q = (sel: string) => fixture.nativeElement.querySelector(sel) as HTMLElement | null;

  const setup = (user: { id: string; isGlobalAdmin: boolean }, status: number, isHidden = false) => {
    setVisibility = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: { getAwardBySlug: () => new Subject(), voters: () => new Subject(), setAwardVisibility: setVisibility } },
        { provide: AuthService, useValue: { currentUser: () => user } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '' } } } },
      ],
    });
    fixture = TestBed.createComponent(ManageAwardPage);
    page = fixture.componentInstance;
    page.award.set({ id: 'a1', ownerId: 'o1', slug: 's', title: 'T', description: null, status, isHidden, categories: [] } as never);
    page.loading.set(false);
    fixture.detectChanges();
  };

  for (const status of [0, 1, 2]) {
    it(`is shown to the owner when status is ${status}`, () => {
      setup({ id: 'o1', isGlobalAdmin: false }, status);
      const sw = q('[data-testid="visibility-switch"]')!;
      expect(sw.getAttribute('aria-checked')).toBe('false');
      expect(q('#ma-visibility-hint')!.textContent).toContain('Qualquer pessoa com o link');
    });
  }

  it('is shown to a global admin', () => {
    setup({ id: 'x', isGlobalAdmin: true }, 1);
    expect(q('[data-testid="visibility-switch"]')).not.toBeNull();
  });

  it('is hidden from other users', () => {
    setup({ id: 'x', isGlobalAdmin: false }, 0);
    expect(q('[data-testid="visibility-switch"]')).toBeNull();
  });

  it('calls the service, flips the switch and shows a floating toast', () => {
    setup({ id: 'o1', isGlobalAdmin: false }, 1);
    setVisibility.mockReturnValue(of({}));
    q('[data-testid="visibility-switch"]')!.click();
    fixture.detectChanges();
    expect(setVisibility).toHaveBeenCalledWith('a1', true);
    expect(q('[data-testid="visibility-switch"]')!.getAttribute('aria-checked')).toBe('true');
    expect(q('#ma-visibility-hint')!.textContent).toContain('Só você e administradores');
    expect(q('[data-testid="hidden-badge"]')!.textContent).toBe('Oculto');
    expect(page.toast()).toEqual({ kind: 'success', text: 'Award oculto' });
    expect(q('.ma-toast')).not.toBeNull();
  });

  it('reverts the switch and shows an error toast on failure', () => {
    setup({ id: 'o1', isGlobalAdmin: false }, 1, true);
    setVisibility.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    q('[data-testid="visibility-switch"]')!.click();
    fixture.detectChanges();
    expect(page.award()!.isHidden).toBe(true);
    expect(q('[data-testid="visibility-switch"]')!.getAttribute('aria-checked')).toBe('true');
    expect(page.toast()!.kind).toBe('error');
  });

  it('ignores a second toggle while saving and reverts to the original value on error', () => {
    setup({ id: 'o1', isGlobalAdmin: false }, 1, true);
    const put$ = new Subject<object>();
    setVisibility.mockReturnValue(put$);
    q('[data-testid="visibility-switch"]')!.click();
    fixture.detectChanges();
    expect((q('[data-testid="visibility-switch"]') as HTMLButtonElement).disabled).toBe(true);
    page.toggleHidden();
    expect(setVisibility).toHaveBeenCalledTimes(1);
    expect(page.award()!.isHidden).toBe(false);
    put$.error(new HttpErrorResponse({ status: 500 }));
    fixture.detectChanges();
    expect(page.award()!.isHidden).toBe(true);
    expect(page.savingVisibility()).toBe(false);
    expect((q('[data-testid="visibility-switch"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows no Oculto badge for a public award', () => {
    setup({ id: 'o1', isGlobalAdmin: false }, 0);
    expect(q('[data-testid="hidden-badge"]')).toBeNull();
  });
});
