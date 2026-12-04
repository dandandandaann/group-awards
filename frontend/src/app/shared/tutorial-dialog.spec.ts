import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { openTutorial } from './tutorial-dialog';

describe('openTutorial', () => {
  let trigger: HTMLButtonElement;
  let injector: Injector;

  beforeEach(() => {
    injector = TestBed.inject(Injector);
    trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
  });

  afterEach(() => trigger.remove());

  const dialog = () => document.querySelector('[role="dialog"]');

  it('creates no iframe until opened, then adds one with the expected attributes', async () => {
    expect(document.querySelector('iframe')).toBeNull();
    const done = openTutorial(injector, trigger);
    const iframe = document.querySelector('iframe')!;
    expect(iframe.getAttribute('src')).toBe('https://player.vimeo.com/video/1252734282?dnt=1');
    expect(iframe.getAttribute('title')).toBe('Como usar o Group Awards');
    expect(iframe.getAttribute('allow')).toBe('fullscreen; picture-in-picture');
    expect(iframe.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
    const d = dialog()!;
    expect(d.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(d.getAttribute('aria-labelledby')!)).not.toBeNull();
    (document.querySelector('.actions button') as HTMLElement).click();
    await done;
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const done = openTutorial(injector, trigger);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await done;
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes on backdrop click but not on card click', async () => {
    const done = openTutorial(injector, trigger);
    (document.querySelector('.notice-card') as HTMLElement).click();
    expect(dialog()).not.toBeNull();
    (document.querySelector('.backdrop') as HTMLElement).click();
    await done;
    expect(dialog()).toBeNull();
  });

  it('moves focus to the Fechar button on open', async () => {
    const done = openTutorial(injector, trigger);
    await new Promise((r) => setTimeout(r, 50));
    expect(document.activeElement?.textContent?.trim()).toBe('Fechar');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await done;
  });

  it('traps Tab and Shift+Tab between the video frame and Fechar', async () => {
    const done = openTutorial(injector, trigger);
    await new Promise((r) => setTimeout(r, 50));
    const fechar = document.querySelector('.actions button') as HTMLElement;
    const frame = document.querySelector('iframe') as HTMLElement;
    expect(document.activeElement).toBe(fechar);
    const press = (shiftKey: boolean) => {
      const ev = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, cancelable: true });
      document.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    expect(press(false)).toBe(true);
    expect(document.activeElement).toBe(frame);
    press(false);
    expect(document.activeElement).toBe(fechar);
    press(true);
    expect(document.activeElement).toBe(frame);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await done;
  });

  it('makes the page behind inert while open and restores it on close', async () => {
    const root = document.createElement('app-root');
    const preInert = document.createElement('div');
    preInert.setAttribute('inert', '');
    document.body.append(root, preInert);
    const done = openTutorial(injector, trigger);
    expect(root.hasAttribute('inert')).toBe(true);
    expect(document.querySelector('app-tutorial-dialog')!.hasAttribute('inert')).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await done;
    expect(root.hasAttribute('inert')).toBe(false);
    expect(preInert.hasAttribute('inert')).toBe(true);
    root.remove();
    preInert.remove();
  });

  it('sends focus to Fechar when either sentinel receives focus', async () => {
    const done = openTutorial(injector, trigger);
    await new Promise((r) => setTimeout(r, 50));
    const fechar = document.querySelector('.actions button') as HTMLElement;
    const sentinels = Array.from(document.querySelectorAll<HTMLElement>('.sentinel'));
    expect(sentinels.length).toBe(2);
    const frame = document.querySelector('iframe') as HTMLElement;
    for (const s of sentinels) {
      frame.focus();
      s.focus();
      expect(document.activeElement).toBe(fechar);
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await done;
  });
});
