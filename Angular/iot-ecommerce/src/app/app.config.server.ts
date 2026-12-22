import { ApplicationConfig, CSP_NONCE, DOCUMENT, inject, mergeApplicationConfig, provideAppInitializer } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    { provide: CSP_NONCE, useFactory: () => crypto.randomUUID().replaceAll('-', '') },
    // Only the framework's static event replay contract exists at initialization.
    // Angular applies CSP_NONCE to its generated replay bootstrap during rendering.
    provideAppInitializer(() => {
      const doc = inject(DOCUMENT);
      const nonce = inject(CSP_NONCE);
      const policy = doc.querySelector<HTMLMetaElement>('meta[http-equiv="Content-Security-Policy"]');
      const contract = doc.getElementById('ng-event-dispatch-contract');
      if (nonce && policy && contract) {
        policy.content = policy.content.replace("script-src 'self'", "script-src 'self' 'nonce-" + nonce + "'");
        contract.setAttribute('nonce', nonce);
      }
    })
  ]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
