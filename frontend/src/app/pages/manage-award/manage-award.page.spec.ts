import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject } from 'rxjs';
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
