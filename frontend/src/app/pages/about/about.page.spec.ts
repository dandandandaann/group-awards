import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { of, throwError } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AboutPage } from './about.page';

function render(getSiteInfo: () => unknown) {
  TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: { getSiteInfo } }] });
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
    expect(TestBed.inject(Title).getTitle()).toBe('Sobre e privacidade · Group Awards');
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
});
