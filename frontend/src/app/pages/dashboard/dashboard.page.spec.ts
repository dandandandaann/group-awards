import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { ApiService, Award } from '../../core/api.service';
import { DashboardPage } from './dashboard.page';

function render(myAwards: unknown) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ApiService, useValue: { myAwards: () => myAwards, votedAwards: () => of([]) } },
    ],
  });
  const fixture = TestBed.createComponent(DashboardPage);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('DashboardPage tutorial button', () => {
  it('shows Como usar when the user has no awards', () => {
    const el = render(of([]));
    expect(el.querySelector('[data-testid="tutorial-btn"]')?.textContent?.trim()).toBe('Como usar');
  });

  it('hides it when the user has one award', () => {
    const el = render(of([{ id: 'a1', slug: 's', title: 'T', status: 0 } as unknown as Award]));
    expect(el.querySelector('[data-testid="tutorial-btn"]')).toBeNull();
  });

  it('hides it while loading', () => {
    const el = render(NEVER);
    expect(el.querySelector('[data-testid="tutorial-btn"]')).toBeNull();
  });

  it('hides it when loading the awards fails', () => {
    const el = render(throwError(() => new Error('boom')));
    expect(el.querySelector('[data-testid="tutorial-btn"]')).toBeNull();
  });
});
