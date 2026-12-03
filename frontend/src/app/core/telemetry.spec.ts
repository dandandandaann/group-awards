import { HttpErrorResponse } from '@angular/common/http';
import * as Sentry from '@sentry/angular';
import { beforeSend, createTelemetryErrorHandler, initTelemetry, scrubText, scrubUrl } from './telemetry';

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

  it('scrubs slug and query strings in messages, exception values and console breadcrumbs', () => {
    const msg = 'Http failure response for https://x.dev/api/awards/secret-slug/nominees?a=1&b=2: 500 Server Error';
    const event = {
      message: msg,
      exception: { values: [{ value: msg }] },
      breadcrumbs: [
        { message: 'GET /api/awards/secret-slug?x=1', data: { arguments: ['/awards/secret-slug/palco?t=1', 42] } },
      ],
    } as unknown as Sentry.ErrorEvent;
    const out = beforeSend(event)!;
    const clean = 'Http failure response for https://x.dev/api/awards/:slug/nominees: 500 Server Error';
    expect(out.message).toBe(clean);
    expect(out.exception!.values![0].value).toBe(clean);
    expect(out.breadcrumbs![0].message).toBe('GET /api/awards/:slug');
    expect(out.breadcrumbs![0].data!['arguments']).toEqual(['/awards/:slug/palco', 42]);
    expect(scrubText('what now?')).toBe('what now?');
  });

  describe('error handler', () => {
    let events: Sentry.ErrorEvent[];
    let logged: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
      events = [];
      logged = vi.spyOn(console, 'error').mockImplementation(() => {});
      // Real SDK path; beforeSend here only records, so suppression must come from the handler.
      Sentry.init({
        dsn: 'https://key@bugsink.example/1',
        integrations: [],
        beforeSend: (e) => {
          events.push(e);
          return null;
        },
      });
    });
    afterEach(() => Sentry.close());

    it('does not capture 4xx and network errors, but still logs them', async () => {
      const handler = createTelemetryErrorHandler({ showDialog: false });
      handler.handleError(new HttpErrorResponse({ status: 404, url: '/api/awards/abc' }));
      handler.handleError(new HttpErrorResponse({ status: 0, url: '/api/awards/abc' }));
      handler.handleError({ ngOriginalError: new HttpErrorResponse({ status: 403 }) });
      await Sentry.flush();
      expect(events).toHaveLength(0);
      expect(logged).toHaveBeenCalledTimes(3);
    });

    it('captures 5xx and plain errors', async () => {
      const handler = createTelemetryErrorHandler({ showDialog: false });
      handler.handleError(new HttpErrorResponse({ status: 500, url: '/api/awards/abc' }));
      handler.handleError(new Error('boom'));
      await Sentry.flush();
      expect(events).toHaveLength(2);
    });
  });
});
