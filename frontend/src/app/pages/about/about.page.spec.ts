import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AboutPage } from './about.page';

function render(getSiteInfo: () => unknown) {
  TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: { getSiteInfo } }, { provide: Router, useValue: { navigateByUrl: vi.fn() } }] });
  const fixture = TestBed.createComponent(AboutPage);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('AboutPage', () => {
  it('renders the section headings and sets the title', () => {
    const el = render(() => of({ contactEmail: 'oi@exemplo.dev' }));
    const headings = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent);
    expect(headings).toContain('Quais dados guardamos');
    expect(headings).toContain('Seus direitos');
    expect(TestBed.inject(Title).getTitle()).toBe('Política de privacidade · Group Awards');
  });

  it('links the contact email from site info', () => {
    const el = render(() => of({ contactEmail: 'oi@exemplo.dev' }));
    expect(el.querySelector('a[href="mailto:oi@exemplo.dev"]')).not.toBeNull();
  });

  it('shows a fallback line when site info fails', () => {
    const el = render(() => throwError(() => new Error('down')));
    expect(el.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(el.textContent).toContain('Não conseguimos carregar o e-mail de contato');
  });

  describe('modal behaviour', () => {
    let host: HTMLElement;
    let nav: ReturnType<typeof vi.fn>;
    beforeEach(() => {
      host = document.createElement('main');
      document.body.appendChild(host);
      TestBed.configureTestingModule({
        providers: [{ provide: ApiService, useValue: { getSiteInfo: () => of({ contactEmail: 'a@b.c' }) } }, { provide: Router, useValue: { navigateByUrl: vi.fn() } }],
      });
      const fixture = TestBed.createComponent(AboutPage);
      host.appendChild(fixture.nativeElement);
      fixture.detectChanges();
      nav = TestBed.inject(Router).navigateByUrl as unknown as ReturnType<typeof vi.fn>;
    });
    afterEach(() => host.remove());

    it('back arrow navigates home', () => {
      (host.querySelector('button[aria-label="Voltar ao início"]') as HTMLElement).click();
      expect(nav).toHaveBeenCalledWith('/');
    });
    it('click outside the card navigates home', () => {
      host.click();
      expect(nav).toHaveBeenCalledWith('/');
    });
    it('click inside the card does not navigate', () => {
      (host.querySelector('h2') as HTMLElement).click();
      (host.querySelector('a[href^="mailto:"]') as HTMLElement).addEventListener('click', (e) => e.preventDefault());
      (host.querySelector('a[href^="mailto:"]') as HTMLElement).click();
      expect(nav).not.toHaveBeenCalled();
    });
    it('Escape navigates home', () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(nav).toHaveBeenCalledWith('/');
    });
  });
});
