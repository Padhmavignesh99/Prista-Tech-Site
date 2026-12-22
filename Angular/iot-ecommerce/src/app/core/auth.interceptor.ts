import { HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, filter, from, of, switchMap, take, throwError } from 'rxjs';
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
  // Resolve URLs exactly as the browser would before adding any ambient identity.
  const base = typeof document === 'undefined' ? 'http://localhost/' : document.baseURI;
  const api = new URL(appConfigValues.apiBaseUrl, base);
  const target = new URL(req.url, base);
  if (target.origin !== api.origin || target.username || target.password ||
      !(target.pathname === api.pathname || target.pathname.startsWith(api.pathname + '/'))) {
    return next(req.clone({ headers: req.headers.delete('X-XSRF-TOKEN') }));
  }
  const auth = inject(AuthService);
  const token = auth.getToken();
  const nativeClient = typeof window !== 'undefined' && Capacitor.isNativePlatform();
  const unsafeRequest = !safeMethods.has(req.method.toUpperCase());
  const xsrfToken = readXsrfToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (nativeClient) headers['X-Prista-Client'] = 'capacitor';

  const send = (requestToken = '') => next(req.clone({
    withCredentials: true,
    setHeaders: requestToken && unsafeRequest ? { ...headers, 'X-XSRF-TOKEN': requestToken } : headers
  }));

  const needsXsrf = !nativeClient && unsafeRequest && !xsrfToken && typeof window !== 'undefined';
  const outbound = needsXsrf ? (() => {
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
  })() : send(xsrfToken);

  return outbound.pipe(catchError((error) => {
    if (!nativeClient && unsafeRequest && Number(error?.status) === 400 &&
        error?.error?.type === 'https://pristatech.example/problems/invalid-antiforgery-token') {
      // This explicit rejection occurs before the endpoint runs. Refresh the
      // token for the current cookie identity and retry exactly once.
      return next(new HttpRequest('GET', `${appConfigValues.apiBaseUrl}/auth/session`, {
        withCredentials: true, headers: req.headers.delete('X-XSRF-TOKEN')
      })).pipe(
        filter(event => event instanceof HttpResponse), take(1),
        switchMap(() => send(readXsrfToken()))
      );
    }
    const isUnauthorized = Number(error?.status) === 401;
    const isRefreshRequest = target.pathname.endsWith('/auth/refresh') || target.pathname.endsWith('/auth/logout');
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
