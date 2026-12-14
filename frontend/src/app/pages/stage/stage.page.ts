import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  afterEveryRender,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap, tap } from 'rxjs';
import { ApiService, AwardDetail, Category, CategoryResult } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { confettiBurst } from '../../shared/confetti-burst';
import { CURTAIN_H, CURTAIN_W, FOOTLIGHTS, drawCurtain } from '../../shared/curtain';

/** sealed: the envelope is closed · opening: the reveal is playing · open: the card is out */
export type StagePhase = 'sealed' | 'opening' | 'open';

export interface StageCard {
  kind: 'single' | 'tie' | 'none';
  names: string[];
  /** one photo URL per winner, in the order of names; empty keeps the text-only card */
  photos: string[];
  byline: string;
  announce: string;
}

/** a tie of more winners than this keeps the text-only card: the portraits would not fit */
export const MAX_PHOTO_WINNERS = 4;
/** from this many winners the text-only card runs the names on, separated by a middle dot */
export const RUN_ON_WINNERS = 5;

export const STAGE_TEXT = {
  open: 'Abrir o envelope',
  again: 'Fechar e ver de novo',
  next: 'Próximo envelope',
  prev: 'Envelope anterior',
  finish: 'Encerrar a cerimônia',
  captionBefore: 'Nem o anfitrião sabe o que tem aqui dentro.',
  verdict: 'A Academia decidiu. Não cabe recurso.',
  sealText: 'NÃO ABRA ANTES DA HORA ·',
  tie: 'Empate',
  noWinner: 'Sem votos nesta categoria',
  notClosed: 'Os envelopes só abrem depois que a votação fecha.',
  exit: 'Sair do palco',
  fullscreen: 'Tela cheia',
  exitFullscreen: 'Sair da tela cheia',
  revealConfirm:
    'Revelar é permanente: os resultados desta categoria ficarão visíveis para todos. Continuar?',
  revealError: 'Não foi possível abrir o envelope. Tente de novo.',
  resultsError: 'Não foi possível carregar o resultado. Tente de novo.',
  rotateHint: 'Gire o celular para ver melhor.',
} as const;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const joinNames = (names: string[]) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;

/** Build what the card says from a category's results. */
export function buildCard(result: CategoryResult): StageCard {
  const total = result.nominees.reduce((sum, n) => sum + n.voteCount, 0);
  const winners = result.nominees.filter((n) => result.winnerIds.includes(n.id));
  if (total === 0 || winners.length === 0) {
    return { kind: 'none', names: [], photos: [], byline: '', announce: `${STAGE_TEXT.noWinner}.` };
  }
  // photos only when every winner has one, so a tie never mixes portraits and blanks
  const photos = winners.length <= MAX_PHOTO_WINNERS && winners.every((w) => !!w.imageUrl)
    ? winners.map((w) => w.imageUrl as string) : [];
  const v = winners[0].voteCount;
  if (winners.length === 1) {
    const name = winners[0].name;
    const votesOf = `${v} de ${plural(total, 'voto', 'votos')}`;
    return { kind: 'single', names: [name], photos, byline: votesOf, announce: `Vencedor: ${name}, com ${votesOf}.` };
  }
  const names = winners.map((w) => w.name);
  const each = `${plural(v, 'voto', 'votos')} cada`;
  return { kind: 'tie', names, photos, byline: each, announce: `Empate: ${joinNames(names)}, com ${each}.` };
}

const STAGE_W = CURTAIN_W;
const STAGE_H = CURTAIN_H;
/** below this scale the pill and arrows move out of the stage, at full size */
const COMPACT_SCALE = 0.62;
const COMPACT_BAR = 132;
/** the scalloped valance's height in design units; the overlay pills stay below it */
const VALANCE_H = 52;
/** room the overlay pills need beside or above the stage to sit off it */
const OVERLAY_H = 40;
const OVERLAY_W = 300;
const OVERLAY_GAP = 8;
const IDLE_MS = 2500;
const EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
const EASE_IN = 'cubic-bezier(.55,0,.8,.2)';
const SETTLE = 'cubic-bezier(.22,1,.36,1)';

/**
 * The TV reveal at /awards/:slug/palco. The host covers the app shell
 * (position fixed, z-index 50: above the shell, below ConfirmDialog's 100).
 * The stage is the comp's fixed 1120x630 design canvas, scaled to fit and
 * letterboxed; all sizes in stage.page.css are design units. Static SVG paint
 * and a few one-off rules live inline in the template to keep the component
 * stylesheet small (anyComponentStyle budget: 12 kB warning, 16 kB error).
 */
@Component({
  selector: 'app-stage',
  imports: [NgTemplateOutlet],
  templateUrl: './stage.page.html',
  styleUrl: './stage.page.css',
  host: {
    class: 'stage-page',
    '[class.is-idle]': 'idle()',
    '[class.is-compact]': 'compact()',
    '(document:keydown)': 'onKey($event)',
    '(document:mousemove)': 'wake()',
    '(document:pointerdown)': 'wake()',
    '(document:fullscreenchange)': 'syncFullscreen()',
    '(window:resize)': 'fit()',
  },
})
export class StagePage implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly text = STAGE_TEXT;
  readonly runFrom = RUN_ON_WINNERS;
  readonly lamps = FOOTLIGHTS;
  slug = '';

  readonly award = signal<AwardDetail | null>(null);
  readonly index = signal(0);
  readonly phase = signal<StagePhase>('sealed');
  /** a confirm, a request or a results fetch is in flight */
  readonly busy = signal(false);
  /** results of an already-opened envelope are on their way (navigation stays free) */
  readonly loading = signal(false);
  readonly results = signal<Record<string, CategoryResult>>({});
  readonly toast = signal<string | null>(null);
  readonly live = signal('');
  readonly scale = signal(1);
  /** top of the Tela cheia / Sair do palco pills, in viewport px: clear of the valance */
  readonly overlayTop = signal(16);
  readonly compact = signal(false);
  readonly idle = signal(false);
  readonly isFullscreen = signal(false);
  readonly canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;

  readonly categories = computed<Category[]>(() =>
    [...(this.award()?.categories ?? [])].sort((a, b) => a.displayOrder - b.displayOrder));
  readonly isClosed = computed(() => this.award()?.status === 2);
  readonly current = computed<Category | null>(() => this.categories()[this.index()] ?? null);
  readonly isLast = computed(() => this.index() >= this.categories().length - 1);
  readonly card = computed<StageCard | null>(() => {
    const c = this.current();
    const r = c ? this.results()[c.id] : undefined;
    return r ? buildCard(r) : null;
  });
  readonly meta = computed(() => plural(this.current()?.nominees.length ?? 0, 'indicado', 'indicados'));
  readonly pillLabel = computed(() =>
    this.phase() !== 'open' ? STAGE_TEXT.open : this.isLast() ? STAGE_TEXT.finish : STAGE_TEXT.next);
  readonly pillBusy = computed(() => this.busy() || this.loading() || this.phase() === 'opening');
  readonly nameSize = computed(() => {
    const card = this.card();
    if (!card) return 29;
    if (card.kind === 'none') return 25;
    const longest = Math.max(...card.names.map((n) => n.length));
    if (card.photos.length > 1) return card.photos.length === 4 ? 15 : card.photos.length === 3 ? 16 : 19;
    if (card.photos.length) return longest > 34 ? 18 : longest > 24 ? 22 : 26;
    if (card.names.length >= RUN_ON_WINNERS) {
      // run-on names wrap freely, so size by the whole line's length
      const chars = card.names.join(' · ').length;
      return chars > 130 ? 15 : chars > 80 ? 17 : 20;
    }
    const byCount = card.names.length >= 4 ? 17 : card.names.length === 3 ? 20 : card.names.length === 2 ? 24 : 29;
    const byLength = longest > 34 ? 18 : longest > 24 ? 22 : 29;
    return Math.min(byCount, byLength);
  });

  private readonly curtainRef = viewChild<ElementRef<HTMLCanvasElement>>('curtain');
  private readonly boxRef = viewChild<ElementRef<HTMLElement>>('box');
  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly envelopeRef = viewChild<ElementRef<HTMLElement>>('envelope');
  private readonly flapRef = viewChild<ElementRef<HTMLElement>>('flap');
  private readonly sealRef = viewChild<ElementRef<SVGElement>>('seal');
  private readonly cardRef = viewChild<ElementRef<HTMLElement>>('cardEl');
  /** one medal, or one per portrait in a tie with photos */
  private readonly medalRefs = viewChildren<ElementRef<SVGElement>>('medal');
  private readonly titleRef = viewChild<ElementRef<HTMLElement>>('titleEl');
  private readonly metaRef = viewChild<ElementRef<HTMLElement>>('metaEl');
  private readonly capBeforeRef = viewChild<ElementRef<HTMLElement>>('capBefore');
  private readonly capAfterRef = viewChild<ElementRef<HTMLElement>>('capAfter');

  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private toastTimer: ReturnType<typeof setTimeout> | undefined;
  private drawTimer: ReturnType<typeof setTimeout> | undefined;
  private drawnWidth = 0;
  /** bumps on every category change so late responses and animations are dropped */
  private visit = 0;
  private destroyed = false;

  constructor() {
    afterNextRender(() => {
      this.fit();
      this.drawNow();
    });
    afterEveryRender({ read: () => this.placeOverlay() });
  }

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.wake();
    this.api.getAwardBySlug(this.slug).subscribe({
      next: (award) => {
        const user = this.auth.currentUser();
        const allowed = !!user && (user.id === award.ownerId || user.isGlobalAdmin);
        if (!allowed) {
          this.router.navigate(['/awards', this.slug], { replaceUrl: true });
          return;
        }
        this.award.set(award);
        if (award.status === 2) this.go(0);
      },
      error: () => this.router.navigate(['/awards', this.slug], { replaceUrl: true }),
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    clearTimeout(this.idleTimer);
    clearTimeout(this.toastTimer);
    clearTimeout(this.drawTimer);
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => undefined);
    }
  }

  // ---------- navigation ----------

  go(i: number): void {
    const list = this.categories();
    if (i < 0 || i >= list.length) return;
    if (this.phase() === 'opening' || this.busy()) return;
    this.visit++;
    this.loading.set(false);
    this.cancelAnimations();
    this.index.set(i);
    this.phase.set('sealed');
    this.live.set('');
    const c = list[i];
    if (c.revealedAt) {
      // an envelope opened before: show it open at once, no ceremony
      const known = this.results()[c.id];
      if (known) {
        this.phase.set('open');
        return;
      }
      const visit = this.visit;
      this.loading.set(true);
      this.api.categoryResults(c.id).subscribe({
        next: (r) => {
          this.storeResult(r);
          if (visit !== this.visit) return;
          this.loading.set(false);
          this.phase.set('open');
        },
        error: () => {
          if (visit !== this.visit) return;
          this.loading.set(false);
          this.showToast(STAGE_TEXT.resultsError);
        },
      });
    }
  }

  prev(): void { this.go(this.index() - 1); }

  next(): void { this.go(this.index() + 1); }

  /** The cream pill: open the envelope, or move on once it is open. */
  async press(): Promise<void> {
    const c = this.current();
    if (!c || !this.isClosed() || this.pillBusy()) return;

    if (this.phase() === 'open') {
      if (this.isLast()) this.router.navigate(['/awards', this.slug]);
      else this.next();
      return;
    }

    const visit = this.visit;
    if (c.revealedAt) {
      const known = this.results()[c.id];
      if (known) {
        void this.playOpen(visit);
        return;
      }
      this.busy.set(true);
      this.api.categoryResults(c.id).subscribe({
        next: (r) => {
          this.storeResult(r);
          this.busy.set(false);
          void this.playOpen(visit);
        },
        error: () => this.failed('results'),
      });
      return;
    }

    this.busy.set(true);
    // the confirmation only guards the first reveal of the award
    const anyRevealed = !!this.award()?.categories.some((x) => x.revealedAt);
    if (!anyRevealed) {
      const confirmed = await ConfirmDialog.open(this.injector, STAGE_TEXT.revealConfirm);
      if (!confirmed || this.destroyed) {
        this.busy.set(false);
        return;
      }
    }
    // once the POST succeeds the category is public: a later failure is the results
    // fetch, and the retry (revealedAt is now set) fetches results only, with no confirm
    let step: 'reveal' | 'results' = 'reveal';
    this.api.reveal(c.id).pipe(
      tap(() => {
        step = 'results';
        this.markRevealed(c.id);
      }),
      switchMap(() => this.api.categoryResults(c.id)),
    ).subscribe({
      next: (r) => {
        this.storeResult(r);
        this.busy.set(false);
        void this.playOpen(visit);
      },
      error: () => this.failed(step),
    });
  }

  /** "Fechar e ver de novo": back to the sealed look; opening again replays without a confirm. */
  closeAgain(): void {
    if (this.phase() !== 'open') return;
    this.visit++;
    this.cancelAnimations();
    this.phase.set('sealed');
    this.live.set('');
  }

  exit(): void {
    this.router.navigate(['/awards', this.slug, 'gerenciar']);
  }

  async toggleFullscreen(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* the browser refused; nothing to undo */
    }
    this.syncFullscreen();
  }

  syncFullscreen(): void {
    this.isFullscreen.set(!!document.fullscreenElement);
  }

  // ---------- input ----------

  /** A held Enter/Space on the focused pill would re-click it; only the first press counts. */
  onPillKey(event: KeyboardEvent): void {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  }

  onKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    // a confirm dialog owns the keyboard while it is open
    if (document.querySelector('app-confirm-dialog')) return;
    const target = event.target instanceof Element ? event.target : null;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (target?.closest('input, select, textarea')) return;
      event.preventDefault();
      if (event.key === 'ArrowLeft') this.prev();
      else this.next();
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (target?.closest('button, a, input, select, textarea, [role="button"]')) return;
      event.preventDefault();
      if (!event.repeat) void this.press();
    }
  }

  wake(): void {
    this.idle.set(false);
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  // ---------- layout ----------

  fit(): void {
    if (typeof window === 'undefined') return;
    const vw = window.innerWidth, vh = window.innerHeight;
    let s = Math.min(vw / STAGE_W, vh / STAGE_H);
    const compact = s < COMPACT_SCALE;
    if (compact) s = Math.min(vw / STAGE_W, Math.max(0.1, (vh - COMPACT_BAR) / STAGE_H));
    this.compact.set(compact);
    this.scale.set(s);
    clearTimeout(this.drawTimer);
    this.drawTimer = setTimeout(() => this.drawNow(), this.drawnWidth ? 150 : 0);
  }

  /**
   * The pills go in the empty floor around the stage when there is room, else on the
   * curtain just under the valance (never on its scallops and dots). Measured after
   * each render, since the phone controls bar changes where the stage sits.
   */
  private placeOverlay(): void {
    const box = this.boxRef()?.nativeElement;
    if (!box || typeof window === 'undefined') return;
    const rect = box.getBoundingClientRect();
    if (!rect.height) return;
    const roomAbove = rect.top >= 16 + OVERLAY_H + OVERLAY_GAP;
    const roomBeside = window.innerWidth - rect.right >= OVERLAY_W + 16;
    const top = roomAbove || roomBeside
      ? 16 : Math.round(Math.max(0, rect.top) + VALANCE_H * this.scale() + OVERLAY_GAP);
    if (top !== this.overlayTop()) this.overlayTop.set(top);
  }

  private drawNow(): void {
    const canvas = this.curtainRef()?.nativeElement;
    if (!canvas || /jsdom/i.test(navigator.userAgent)) return;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.min(2560, Math.max(1, Math.round(STAGE_W * this.scale() * dpr)));
    if (width === this.drawnWidth) return;
    canvas.width = width;
    canvas.height = Math.round((width * STAGE_H) / STAGE_W);
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    drawCurtain(canvas, {
      base: v('--ga-velvet', '#a8292c'),
      deep: v('--ga-velvet-deep', '#3a0508'),
      sheen: v('--ga-velvet-sheen', '#f59a8a'),
      sheenK: 0.42,
      sky: v('--ga-sky', '#141a2e'),
      star: v('--ga-mustard', '#e3b24c'),
    });
    this.drawnWidth = width;
  }

  // ---------- the reveal ----------

  private async playOpen(visit: number): Promise<void> {
    if (visit !== this.visit || this.destroyed) return;
    const card = this.card();
    const animate = this.canAnimate();
    if (!animate) {
      this.finishOpen();
      return;
    }
    this.phase.set('opening');
    this.cdr.detectChanges();
    const env = this.envelopeRef()?.nativeElement;
    const flap = this.flapRef()?.nativeElement;
    const seal = this.sealRef()?.nativeElement;
    const cardEl = this.cardRef()?.nativeElement;
    if (!env || !flap || !seal || !cardEl) {
      this.finishOpen();
      return;
    }
    const run = (el: Element | undefined, kf: Keyframe[], o: KeyframeAnimationOptions) =>
      el ? el.animate(kf, { fill: 'forwards', ...o }).finished.catch(() => undefined) : Promise.resolve();
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const stale = () => visit !== this.visit || this.destroyed;

    // winner photos are decoded before the card rises (at most 1.5s), so none pops in late
    await Promise.race([
      Promise.all([...cardEl.querySelectorAll('img')].map((img) => (img.decode?.() ?? Promise.resolve()).catch(() => undefined))),
      wait(1500),
    ]);
    if (stale()) return;
    // a short drumroll: the envelope wiggles
    await run(env, [
      { transform: 'rotate(0)' }, { transform: 'rotate(-2.2deg)' }, { transform: 'rotate(2deg)' },
      { transform: 'rotate(-1.4deg)' }, { transform: 'rotate(.8deg)' }, { transform: 'rotate(0)' },
    ], { duration: 640, easing: 'ease-in-out', fill: 'none' });
    if (stale()) return;
    // the seal pops off
    void run(seal, [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(1.16) rotate(-8deg)', opacity: 1, offset: 0.35 },
      { transform: 'translateY(-34px) scale(.45) rotate(26deg)', opacity: 0 },
    ], { duration: 360, easing: SETTLE });
    // the title steps aside before the flap swings up into its space
    void run(this.titleRef()?.nativeElement, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 320, easing: SETTLE });
    void run(this.metaRef()?.nativeElement, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 });
    void run(this.capBeforeRef()?.nativeElement, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 });
    await wait(150);
    if (stale()) return;
    // the flap opens, then tucks behind the card
    await run(flap, [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(90deg)' }], { duration: 240, easing: EASE_IN });
    if (stale()) return;
    flap.style.zIndex = '1';
    await run(flap, [{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(180deg)' }], { duration: 320, easing: EASE_OUT });
    if (stale()) return;
    // the card rises out
    await run(cardEl, [{ transform: 'translateY(0)' }, { transform: 'translateY(-182px)' }], { duration: 760, easing: EASE_OUT });
    if (stale()) return;
    // the medal pops, confetti, the verdict
    if (card?.kind !== 'none') {
      const medals = this.medalRefs().map((m) => m.nativeElement);
      // the popper fires from the medal (confettiBurst aims 34px below the anchor's top);
      // a tie with photos has a medal per portrait and fires once from the card instead
      const anchor = medals.length === 1 ? medals[0] : cardEl;
      try { void confettiBurst(anchor as unknown as HTMLElement); } catch { /* decoration only */ }
      medals.forEach((medal) => void run(medal, [
        { transform: 'scale(0) rotate(-30deg)' },
        { transform: 'scale(1.2) rotate(6deg)', offset: 0.6 },
        { transform: 'none' },
      ], { duration: 440, easing: SETTLE }));
    }
    await wait(180);
    if (stale()) return;
    await run(this.capAfterRef()?.nativeElement, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: SETTLE });
    if (stale()) return;
    this.finishOpen();
  }

  private finishOpen(): void {
    this.phase.set('open');
    this.live.set(this.card()?.announce ?? '');
    this.cdr.detectChanges();
    this.cancelAnimations();
  }

  private cancelAnimations(): void {
    const stage = this.stageRef()?.nativeElement;
    if (!stage || typeof stage.getAnimations !== 'function') return;
    stage.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    const flap = this.flapRef()?.nativeElement;
    if (flap) flap.style.zIndex = '';
  }

  private canAnimate(): boolean {
    if (typeof window === 'undefined' || typeof Element.prototype.animate !== 'function') return false;
    if (typeof window.matchMedia !== 'function') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private storeResult(r: CategoryResult): void {
    this.results.update((all) => ({ ...all, [r.categoryId]: r }));
  }

  private markRevealed(categoryId: string): void {
    this.award.update((a) => a && {
      ...a,
      categories: a.categories.map((c) =>
        c.id === categoryId ? { ...c, revealedAt: c.revealedAt ?? new Date().toISOString() } : c),
    });
  }

  private failed(step: 'reveal' | 'results'): void {
    this.busy.set(false);
    this.showToast(step === 'reveal' ? STAGE_TEXT.revealError : STAGE_TEXT.resultsError);
  }

  private showToast(message: string): void {
    this.toast.set(message);
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 4000);
  }
}
