import { HttpErrorResponse } from '@angular/common/http';
import * as Sentry from '@sentry/angular';
import { beforeSend, initTelemetry, scrubUrl } from './telemetry';

describe('telemetry', () => {
  it('drops 4xx HttpErrorResponse but keeps 5xx', () => {
    const event = {} as Sentry.ErrorEvent;
    expect(beforeSend(event, { originalException: new HttpErrorResponse({ status: 404 }) })).toBeNull();
    expect(beforeSend(event, { originalException: new HttpErrorResponse({ status: 500 }) })).toBe(event);
  });

  it('scrubs slug, query string and cookies from the request', () => {
    const event = {
      request: {
        url: 'https://x.dev/awards/secret-slug/gerenciar?token=1#a',
        query_string: 'token=1',
        cookies: { a: 'b' },
        headers: { Cookie: 'a=b', Referer: 'https://x.dev/awards/secret-slug?x=1' },
      },
      breadcrumbs: [{ data: { from: '/awards/secret-slug', to: '/awards/secret-slug/palco', url: '/api/awards/secret-slug/x?y=1' } }],
    } as unknown as Sentry.ErrorEvent;
    const out = beforeSend(event)!;
    expect(out.request!.url).toBe('https://x.dev/awards/:slug/gerenciar');
    expect(out.request!.query_string).toBeUndefined();
    expect(out.request!.cookies).toBeUndefined();
    expect(out.request!.headers!['Cookie']).toBeUndefined();
    expect(out.request!.headers!['Referer']).toBe('https://x.dev/awards/:slug');
    expect(out.breadcrumbs![0].data).toEqual({ from: '/awards/:slug', to: '/awards/:slug/palco', url: '/api/awards/:slug/x' });
  });

  it('keeps the /awards/novo route', () => {
    expect(scrubUrl('/awards/novo')).toBe('/awards/novo');
  });

  it('skips init with an empty DSN', () => {
    expect(initTelemetry('')).toBe(false);
    expect(Sentry.getClient()).toBeUndefined();
  });
});
