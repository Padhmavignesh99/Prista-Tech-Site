import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { TimeoutError, catchError, throwError, timeout } from 'rxjs';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

const REQUEST_TIMEOUT_MS = 30000;
let lastToastAt = 0;

function showThrottledToast(toast: ToastService, message: string): void {
  const now = Date.now();
  if (now - lastToastAt < 3000) {
    return;
  }

  lastToastAt = now;
  toast.show(message);
}

function extractErrorMessage(error: HttpErrorResponse): string {
  const raw = error.error;
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim();
  }

  if (raw && typeof raw === 'object') {
    const message = (raw as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) {
      return message.trim();
    }
  }

  return '';
}

export const networkInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const auth = inject(AuthService);
  const router = inject(Router);
  const isAccountSecurityRoute = req.url.includes('/users/me/security');
  const isTwoFactorVerificationRoute =
    req.url.includes('/users/me/security/enable') ||
    req.url.includes('/users/me/security/email/start') ||
    req.url.includes('/users/me/security/authenticator/setup');

  const isTwoFactorExpectedValidationError = (error: HttpErrorResponse): boolean => {
    if (!isTwoFactorVerificationRoute || error.status !== 401) {
      return false;
    }

    const raw = error.error;
    const message =
      typeof raw === 'string'
        ? raw
        : typeof raw?.message === 'string'
          ? raw.message
          : '';
    const normalized = message.trim().toLowerCase();

    return normalized.includes('invalid authenticator code')
      || normalized.includes('invalid verification code')
      || normalized.includes('verification session expired')
      || normalized.includes('email verification session expired');
  };

  const handleError = (error: unknown, requestUrl: string) => {
    if (error instanceof TimeoutError) {
      showThrottledToast(toast, 'Request timed out. Please check API server and try again.');
      return;
    }

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        showThrottledToast(toast, 'Cannot reach API server. Start backend and retry.');
      }

      const isAuthRoute =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/register') ||
        requestUrl.includes('/auth/google');
      if (error.status === 401 && !isAuthRoute && !isAccountSecurityRoute && !isTwoFactorExpectedValidationError(error) && auth.isAuthenticated()) {
        const message = extractErrorMessage(error) || 'Session expired. Please login again.';
        auth.logout();
        showThrottledToast(toast, message);
        void router.navigateByUrl('/login');
      }
    }
  };

  return next(req).pipe(
    timeout(REQUEST_TIMEOUT_MS),
    catchError((error: unknown) => {
      handleError(error, req.url);
      return throwError(() => error);
    })
  );
};
