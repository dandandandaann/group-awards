import { HttpErrorResponse } from '@angular/common/http';
import * as Sentry from '@sentry/angular';
import { BUGSINK_DSN } from './telemetry.config';

// The award slug is an unlisted invite link, so it must never leave the browser.
const SLUG_PATH = /\/awards\/(?!novo(?:[/?#]|$))[^/?#]+/g;

export function scrubUrl(url: string | undefined): string | undefined {
  return url?.replace(/[?#].*$/, '').replace(SLUG_PATH, '/awards/:slug');
}

export function beforeSend(event: Sentry.ErrorEvent, hint?: Sentry.EventHint): Sentry.ErrorEvent | null {
  const original = hint?.originalException;
  if (original instanceof HttpErrorResponse && original.status < 500) {
    return null;
  }
  if (event.request) {
    event.request.url = scrubUrl(event.request.url);
    delete event.request.cookies;
    delete event.request.query_string;
    if (event.request.headers) {
      delete event.request.headers['Cookie'];
      if (event.request.headers['Referer']) {
        event.request.headers['Referer'] = scrubUrl(event.request.headers['Referer'])!;
      }
    }
  }
  for (const crumb of event.breadcrumbs ?? []) {
    const data = crumb.data;
    if (!data) continue;
    for (const key of ['url', 'from', 'to']) {
      if (typeof data[key] === 'string') data[key] = scrubUrl(data[key]);
    }
  }
  return event;
}

export function initTelemetry(dsn: string = BUGSINK_DSN): boolean {
  if (!dsn) return false;
  Sentry.init({
    dsn,
    environment: 'production',
    // @sentry/angular 11 replaced sendDefaultPii with dataCollection; turn everything personal off.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false, httpBodies: [] },
    tracesSampleRate: 0,
    ignoreErrors: ['ResizeObserver loop', 'Non-Error promise rejection'],
    // Angular's provideBrowserGlobalErrorListeners() already routes window errors
    // and unhandled rejections to the ErrorHandler; drop Sentry's own listeners
    // so those errors are not reported twice.
    integrations: (defaults) => defaults.filter((i) => i.name !== 'GlobalHandlers'),
    beforeSend,
  });
  return true;
}
