import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/auth.service';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
  });

  it('should create the app', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('opens the account menu under the avatar, right edges aligned', () => {
    TestBed.inject(AuthService).currentUser.set({ id: '1', email: 'a@b.c', displayName: 'Ana Lima', isGlobalAdmin: false });
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const avatar = el.querySelector<HTMLElement>('.avatar')!;
    const menu = el.querySelector<HTMLElement>('#user-menu')!;
    avatar.getBoundingClientRect = () => ({ top: 16, bottom: 52, left: 1340, right: 1376, width: 36, height: 36 }) as DOMRect;
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: 1600 });

    const open = new Event('beforetoggle');
    Object.defineProperty(open, 'newState', { value: 'open' });
    menu.dispatchEvent(open);

    expect(menu.style.top).toBe('60px');
    expect(menu.style.right).toBe('224px');
    delete (document.documentElement as { clientWidth?: number }).clientWidth;
  });
});
