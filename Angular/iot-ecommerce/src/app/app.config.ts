import { ApplicationConfig, inject, isDevMode, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors, withNoXsrfProtection } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideClientHydration } from '@angular/platform-browser';
import { Capacitor } from '@capacitor/core';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app.routes';
import { AuthService } from './core/auth.service';
import { authInterceptor } from './core/auth.interceptor';
import { networkInterceptor } from './core/network.interceptor';
import { providePristaWebMcpTools } from './core/web-mcp.tools';
import { DatabaseBrowserStorageService } from './core/database-browser-storage.service';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAnimations(),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: 'top',
        anchorScrolling: 'enabled'
      })
    ),
    provideHttpClient(withNoXsrfProtection(), withInterceptors([authInterceptor, networkInterceptor])),
    provideAppInitializer(() => {
      const storage = inject(DatabaseBrowserStorageService);
      return inject(AuthService).restoreNativeSession().then(() => storage.initialize());
    }),
    providePristaWebMcpTools(),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !Capacitor.isNativePlatform(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    provideClientHydration()
  ]
};
