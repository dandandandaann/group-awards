import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  afterEach(() => document.querySelectorAll('app-tutorial-dialog').forEach((el) => el.remove()));

  it('links to the privacy policy under the card', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthService, useValue: {} }] });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const link = (fixture.nativeElement as HTMLElement).querySelector('.privacy-link a');
    expect(link?.textContent?.trim()).toBe('Política de privacidade');
    expect(link?.getAttribute('href')).toBe('/sobre');
  });

  it('offers the tutorial button without loading any iframe until clicked', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AuthService, useValue: {} }] });
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const btn = el.querySelector('[data-testid="tutorial-btn"]') as HTMLButtonElement;
    expect(btn.textContent?.trim()).toBe('Como usar');
    expect(document.querySelector('iframe')).toBeNull();
    btn.click();
    expect(document.querySelector('iframe')).not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await new Promise((r) => setTimeout(r));
    expect(document.querySelector('iframe')).toBeNull();
  });
});
