import { ApplicationConfig, ErrorHandler, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { BUGSINK_DSN } from './core/telemetry.config';
import { createTelemetryErrorHandler } from './core/telemetry';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    ...(BUGSINK_DSN
      ? [{ provide: ErrorHandler, useValue: createTelemetryErrorHandler({ showDialog: false }) }]
      : []),
  ],
};
