import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { ApiService, Award } from '../../core/api.service';
import { DashboardPage } from './dashboard.page';

function render(myAwards: unknown, voted: unknown[] = []) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: ApiService, useValue: { myAwards: () => myAwards, votedAwards: () => of(voted) } },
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

  it('still shows it when the user only voted in an award and created none', () => {
    const el = render(of([]), [{ id: 'v1', slug: 'v', title: 'V', status: 1, votedCategoryCount: 1, categoryCount: 2 }]);
    expect(el.querySelector('.voted-section')).not.toBeNull();
    expect(el.querySelector('[data-testid="tutorial-btn"]')).not.toBeNull();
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

describe('DashboardPage hidden badge', () => {
  it('shows Oculto only on hidden awards', () => {
    const el = render(of([
      { id: 'a1', slug: 's1', title: 'A', status: 0, isHidden: true },
      { id: 'a2', slug: 's2', title: 'B', status: 1, isHidden: false },
    ] as unknown as Award[]));
    const badges = el.querySelectorAll('[data-testid="hidden-badge"]');
    expect(badges.length).toBe(1);
    expect(badges[0].textContent).toBe('Oculto');
    expect(badges[0].closest('li')!.textContent).toContain('A');
  });
});
