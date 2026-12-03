import { HttpErrorResponse } from '@angular/common/http';
import * as Sentry from '@sentry/angular';
import { BUGSINK_DSN, SENTRY_ENVIRONMENT } from './telemetry.config';

// The award slug is an unlisted invite link, so it must never leave the browser.
const SLUG_PATH = /\/awards\/(?!novo(?:[/?#]|$))[^/?#]+/g;

export function scrubUrl(url: string | undefined): string | undefined {
  return url?.replace(/[?#].*$/, '').replace(SLUG_PATH, '/awards/:slug');
}

// Slug and query strings can also appear inside free text, e.g. "Http failure response for <url>: 500".
export function scrubText(text: string): string {
  return text.replace(/\?[^\s"')]*[^\s"').,:;]/g, '').replace(SLUG_PATH, '/awards/:slug');
}

// 4xx and status 0 (network failure) are expected user or connection noise, not bugs.
function isClientHttpError(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status < 500;
}

// The stock handler unwraps HttpErrorResponse before capture and an extractor cannot make it
// skip an error (a null result is captured as 'Handled unknown error'), so skip it here.
export class TelemetryErrorHandler extends Sentry.SentryErrorHandler {
  override handleError(error: unknown): void {
    const unwrapped = (error as { ngOriginalError?: unknown } | null)?.ngOriginalError ?? error;
    if (isClientHttpError(unwrapped)) {
      console.error(unwrapped);
      return;
    }
    super.handleError(error);
  }
}

export function createTelemetryErrorHandler(options: Sentry.ErrorHandlerOptions = {}): Sentry.SentryErrorHandler {
  return new TelemetryErrorHandler(options);
}

export function beforeSend(event: Sentry.ErrorEvent, hint?: Sentry.EventHint): Sentry.ErrorEvent | null {
  // Belt and braces: TelemetryErrorHandler already skips these before capture.
  if (isClientHttpError(hint?.originalException)) {
    return null;
  }
  if (event.message) event.message = scrubText(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value);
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
    if (crumb.message) crumb.message = scrubText(crumb.message);
    const data = crumb.data;
    if (!data) continue;
    if (Array.isArray(data['arguments'])) {
      data['arguments'] = data['arguments'].map((a: unknown) => (typeof a === 'string' ? scrubText(a) : a));
    }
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
    environment: SENTRY_ENVIRONMENT,
    // @sentry/angular 11 replaced sendDefaultPii with dataCollection; turn everything personal off.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false, httpBodies: [] },
    tracesSampleRate: 0,
    ignoreErrors: ['ResizeObserver loop', 'Non-Error promise rejection'],
    // Removing GlobalHandlers means errors thrown before Angular bootstraps are not captured.
    // Angular's provideBrowserGlobalErrorListeners() already routes window errors
    // and unhandled rejections to the ErrorHandler; drop Sentry's own listeners
    // so those errors are not reported twice.
    integrations: (defaults) => defaults.filter((i) => i.name !== 'GlobalHandlers'),
    beforeSend,
  });
  return true;
}
