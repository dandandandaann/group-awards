import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  it('links to the privacy policy under the card', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthService, useValue: {} }] });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('.privacy-link a');
    expect(link?.textContent?.trim()).toBe('Política de privacidade');
    expect(link?.getAttribute('href')).toBe('/sobre');
  });
});
