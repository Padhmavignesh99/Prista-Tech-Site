import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, of, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { Capacitor } from '@capacitor/core';
import { appConfigValues } from './config';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS', 'TRACE']);

function readXsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const encoded = document.cookie
    .split('; ')
    .find(item => item.startsWith('XSRF-TOKEN='))
    ?.split('=')
    .slice(1)
    .join('=') || '';
  try { return decodeURIComponent(encoded); } catch { return ''; }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.getToken();
  const nativeClient = typeof window !== 'undefined' && Capacitor.isNativePlatform();
  const unsafeRequest = !safeMethods.has(req.method.toUpperCase());
  const xsrfToken = readXsrfToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (nativeClient) headers['X-Prista-Client'] = 'capacitor';
  if (xsrfToken && unsafeRequest) headers['X-XSRF-TOKEN'] = xsrfToken;

  const send = (requestToken = '') => next(req.clone({
    withCredentials: true,
    setHeaders: requestToken ? { ...headers, 'X-XSRF-TOKEN': requestToken } : headers
  }));

  if (!nativeClient && unsafeRequest && !xsrfToken && typeof window !== 'undefined') {
    // An existing cookie-authenticated session can load before its readable
    // request token has been refreshed. Complete one safe authenticated call,
    // then send the original mutation with the newly issued XSRF header.
    return from(fetch(`${appConfigValues.apiBaseUrl}/auth/session`, {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json' }
    })).pipe(
      catchError(() => of(null)),
      switchMap(() => send(readXsrfToken()))
    );
  }

  return send().pipe(catchError((error) => {
    const isUnauthorized = Number(error?.status) === 401;
    const isRefreshRequest = req.url.includes('/auth/refresh');
    const isCredentialRequest = /\/auth\/(login|register|google|twofactor\/verify|forgot-password|reset-password)/.test(req.url);
    if (!isUnauthorized || isRefreshRequest || isCredentialRequest) return throwError(() => error);

    return auth.refreshSession().pipe(
      switchMap(() => {
        const retryHeaders: Record<string, string> = {};
        const refreshedToken = auth.getToken();
        const refreshedXsrf = readXsrfToken();
        if (refreshedToken) retryHeaders['Authorization'] = `Bearer ${refreshedToken}`;
        if (nativeClient) retryHeaders['X-Prista-Client'] = 'capacitor';
        if (refreshedXsrf && unsafeRequest) retryHeaders['X-XSRF-TOKEN'] = refreshedXsrf;
        return next(req.clone({ withCredentials: true, setHeaders: retryHeaders }));
      }),
      catchError((refreshError) => throwError(() => refreshError))
    );
  }));
};
