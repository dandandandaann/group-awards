import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PRIVACY_NOTICE_KEY, PrivacyNotice } from './privacy-notice';

describe('PrivacyNotice', () => {
  let fixture: ComponentFixture<PrivacyNotice>;
  const el = () => fixture.nativeElement as HTMLElement;

  function create(): void {
    TestBed.configureTestingModule({ imports: [PrivacyNotice], providers: [provideRouter([])] });
    fixture = TestBed.createComponent(PrivacyNotice);
    fixture.detectChanges();
  }

  beforeEach(() => localStorage.removeItem(PRIVACY_NOTICE_KEY));
  afterEach(() => localStorage.removeItem(PRIVACY_NOTICE_KEY));

  it('shows when the flag is absent', () => {
    create();
    expect(el().querySelector('[role="region"]')).toBeTruthy();
  });

  it('hides and stores the flag on "Entendi"', () => {
    create();
    el().querySelector('button')!.click();
    fixture.detectChanges();
    expect(el().querySelector('[role="region"]')).toBeNull();
    expect(localStorage.getItem(PRIVACY_NOTICE_KEY)).not.toBeNull();
  });

  it('is not shown when the flag exists', () => {
    localStorage.setItem(PRIVACY_NOTICE_KEY, '1');
    create();
    expect(el().querySelector('[role="region"]')).toBeNull();
  });
});
