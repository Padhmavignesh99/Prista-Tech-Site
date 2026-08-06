import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { appConfigValues } from './config';
import { ApiMessage, AuthResponse, QrLoginStart, QrLoginStatus } from './models';
import { mapAuthResponse, mapMessage, toGoogleAuthPayload, toLoginPayload, toRegisterPayload } from './api.mappers';

const TOKEN_KEY = 'prista_token';
const ROLES_KEY = 'prista_roles';
const USER_KEY = 'prista_user';
const USER_IMAGE_KEY = 'prista_user_image';
const USER_EMAIL_KEY = 'prista_user_email';
const FORCED_STANDARD_USER_EMAIL = 'padhmavignesh99@gmail.com';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly rolesSignal = signal<string[]>(
    JSON.parse(localStorage.getItem(ROLES_KEY) ?? '[]') as string[]
  );
  private readonly userSignal = signal<string>(localStorage.getItem(USER_KEY) ?? '');
  private readonly userEmailSignal = signal<string>(localStorage.getItem(USER_EMAIL_KEY) ?? '');
  private readonly userImageSignal = signal<string>(localStorage.getItem(USER_IMAGE_KEY) ?? '');

  readonly isAuthenticated = computed(() => !!this.tokenSignal());
  readonly isAdmin = computed(() => this.rolesSignal().some((r) => r.toLowerCase() === 'admin'));
  readonly currentUser = computed(() => this.userSignal());
  readonly currentUserEmail = computed(() => this.userEmailSignal());
  readonly currentUserImage = computed(() => this.userImageSignal());
  readonly currentUserId = computed(() => this.resolveUserIdFromToken(this.tokenSignal()));

  constructor(private readonly http: HttpClient) {}

  register(fullName: string, email: string, alternateEmailId: string | undefined, password: string, profileImageDataUrl?: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/register`, toRegisterPayload(fullName, email, alternateEmailId, password, profileImageDataUrl))
      .pipe(map((res) => mapAuthResponse(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/login`, toLoginPayload(email, password))
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  googleLogin(idToken: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/google`, toGoogleAuthPayload(idToken))
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  verifyTwoFactor(twoFactorToken: string, code: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/twofactor/verify`, {
        twoFactorToken: twoFactorToken.trim(),
        code: code.trim()
      })
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  startQrLogin(): Observable<QrLoginStart> {
    return this.http.post<QrLoginStart>(`${appConfigValues.apiBaseUrl}/auth/qr/start`, {
      approvalBaseUrl: window.location.origin
    });
  }

  approveQrLogin(challengeId: string, secret: string): Observable<ApiMessage> {
    return this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/auth/qr/approve`, { challengeId, secret })
      .pipe(map((res) => mapMessage(res)));
  }

  pollQrLogin(challengeId: string, secret: string): Observable<QrLoginStatus> {
    return this.http.post<QrLoginStatus>(`${appConfigValues.apiBaseUrl}/auth/qr/status`, { challengeId, secret })
      .pipe(map((res): QrLoginStatus => ({
        status: res?.status === 'approved' ? 'approved' : 'pending',
        expiresAtUtc: res?.expiresAtUtc,
        auth: res?.auth ? mapAuthResponse(res.auth) : undefined
      })))
      .pipe(tap((res) => {
        if (res.status === 'approved' && res.auth) this.setSession(res.auth);
      }));
  }

  generate2FA(email: string): Observable<{ secretKey: string; qrCodeImage: string; qrCodeDataUrl: string }> {
    return this.http
      .get<{ secretKey?: string; qrCodeImage?: string; qrCodeDataUrl?: string }>(
        `${appConfigValues.apiBaseUrl}/auth/generate-2fa?email=${encodeURIComponent(email.trim().toLowerCase())}`
      )
      .pipe(map((res) => ({
        secretKey: String(res?.secretKey ?? ''),
        qrCodeImage: String(res?.qrCodeImage ?? ''),
        qrCodeDataUrl: String(res?.qrCodeDataUrl ?? '')
      })));
  }

  verify2FA(data: { secretKey: string; code: string; email?: string }): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/verify-2fa`, {
        secretKey: data.secretKey.trim(),
        code: data.code.trim(),
        email: data.email?.trim().toLowerCase() || undefined
      })
      .pipe(map((res) => mapMessage(res)));
  }

  requestPasswordReset(email: string): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/forgot-password`, { email: email.trim().toLowerCase() })
      .pipe(map((res) => mapMessage(res)));
  }

  resetPasswordWithToken(email: string, token: string, newPassword: string): Observable<ApiMessage> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/reset-password`, {
        email: email.trim().toLowerCase(),
        token: token.trim(),
        newPassword
      })
      .pipe(map((res) => mapMessage(res)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLES_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_EMAIL_KEY);
    localStorage.removeItem(USER_IMAGE_KEY);
    this.tokenSignal.set(null);
    this.rolesSignal.set([]);
    this.userSignal.set('');
    this.userEmailSignal.set('');
    this.userImageSignal.set('');
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  getRoles(): string[] {
    return this.rolesSignal();
  }

  validateSession(): Observable<void> {
    return this.http
      .get<unknown>(`${appConfigValues.apiBaseUrl}/auth/session`)
      .pipe(map(() => undefined));
  }

  setCurrentUserName(fullName: string): void {
    localStorage.setItem(USER_KEY, fullName);
    this.userSignal.set(fullName);
  }

  setCurrentUserImage(profileImageDataUrl: string): void {
    localStorage.setItem(USER_IMAGE_KEY, profileImageDataUrl);
    this.userImageSignal.set(profileImageDataUrl);
  }

  private setSession(response: AuthResponse): void {
    if (response.requiresTwoFactor || !response.token) {
      return;
    }
    const normalizedEmail = (response.email ?? '').trim().toLowerCase();
    const resolvedRoles = normalizedEmail === FORCED_STANDARD_USER_EMAIL ? ['User'] : (response.roles ?? []);

    localStorage.setItem(TOKEN_KEY, response.token);
    localStorage.setItem(ROLES_KEY, JSON.stringify(resolvedRoles));
    localStorage.setItem(USER_KEY, response.fullName ?? response.email);
    localStorage.setItem(USER_EMAIL_KEY, response.email ?? '');
    localStorage.setItem(USER_IMAGE_KEY, response.profileImageDataUrl ?? '');
    this.tokenSignal.set(response.token);
    this.rolesSignal.set(resolvedRoles);
    this.userSignal.set(response.fullName ?? response.email);
    this.userEmailSignal.set(response.email ?? '');
    this.userImageSignal.set(response.profileImageDataUrl ?? '');
  }

  private resolveUserIdFromToken(token: string | null): number {
    if (!token || typeof token !== 'string') {
      return 0;
    }

    try {
      const parts = token.split('.');
      if (parts.length < 2) {
        return 0;
      }

      const payload = parts[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');
      const padded = payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=');
      const decoded = atob(padded);
      const json = JSON.parse(decoded) as Record<string, unknown>;

      const rawId =
        json['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']
        ?? json['nameid']
        ?? json['sub']
        ?? json['userId'];

      const parsed = Number(rawId);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }
}
