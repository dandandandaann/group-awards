import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { NotFoundPage } from './not-found.page';

describe('NotFoundPage', () => {
  it('renders the lost envelope message and sets the title', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NotFoundPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Envelope extraviado');
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/');
    expect(TestBed.inject(Title).getTitle()).toBe('Página não encontrada · Group Awards');
  });
});
