import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly auth = inject(AuthService);
  private router = inject(Router);

  /** Authored moment: the brand seal stamps in once on load. */
  readonly sealStamped = signal(false);

  constructor() {
    setTimeout(() => this.sealStamped.set(true), 60);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
