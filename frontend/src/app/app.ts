import { Component, ElementRef, HostListener, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthService } from './core/auth.service';
import { PrivacyNotice } from './shared/privacy-notice';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PrivacyNotice],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  /** Routes with `data: { bare: true }` (the TV stage) take the whole screen: no letterhead,
   *  so its links can't take keyboard focus behind the stage. */
  readonly bare = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => {
        let r = this.route.snapshot;
        while (r.firstChild) r = r.firstChild;
        return r.data['bare'] === true;
      }),
    ),
    { initialValue: false },
  );

  private readonly avatar = viewChild<ElementRef<HTMLElement>>('avatar');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');

  /** The account menu lives in the top layer, so it is placed from the avatar's on-screen box
   *  each time it opens: right edges aligned, just under the avatar. */
  onMenuToggle(event: Event): void {
    if ((event as ToggleEvent).newState === 'open') this.placeMenu();
  }

  /** Keeps an open menu under the avatar when the window resizes or the page scrolls. */
  @HostListener('window:resize')
  @HostListener('window:scroll')
  followAvatar(): void {
    if (this.menu()?.nativeElement.matches(':popover-open')) this.placeMenu();
  }

  private placeMenu(): void {
    const anchor = this.avatar()?.nativeElement;
    const menu = this.menu()?.nativeElement;
    if (!anchor || !menu) return;
    const box = anchor.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    menu.style.top = `${Math.round(box.bottom + 8)}px`;
    menu.style.right = `${Math.max(8, Math.round(viewportWidth - box.right))}px`;
  }

  /** Up to two initials for the avatar: "Daniel Alves" -> "DA", "Ana" -> "AN". */
  initials(name: string): string {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return '?';
    const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
    return letters.toUpperCase();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
