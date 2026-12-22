import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { map } from 'rxjs/operators';
import { Observable, catchError, finalize, from, shareReplay, switchMap, throwError } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { applicationStorage } from './application-storage';
import { appConfigValues } from './config';
import { ApiMessage, AuthResponse, QrLoginStart, QrLoginStatus } from './models';
import { mapAuthResponse, mapMessage, toGoogleAuthPayload, toLoginPayload, toRegisterPayload } from './api.mappers';

const TOKEN_KEY = 'prista_token';
const REFRESH_TOKEN_KEY = 'prista_refresh_token';
const ROLES_KEY = 'prista_roles';
const USER_KEY = 'prista_user';
const USER_IMAGE_KEY = 'prista_user_image';
const USER_EMAIL_KEY = 'prista_user_email';
const USER_ID_KEY = 'prista_user_id';

function storageGet(key: string): string | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage.getItem(key); } catch { return null; }
}
function storageSet(key: string, value: string): void {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); } catch { /* restricted storage */ }
}
function storageRemove(key: string): void {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); } catch { /* restricted storage */ }
}
function storedRoles(): string[] {
  try { return JSON.parse(storageGet(ROLES_KEY) ?? '[]') as string[]; } catch { return []; }
}
function isNativeClient(): boolean {
  return typeof window !== 'undefined' && Capacitor.isNativePlatform();
}

interface LoginContextPayload {
  deviceName?: string;
  latitude?: number;
  longitude?: number;
  locationAccuracyMeters?: number;
  timeZone?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenSignal = signal<string | null>(null);
  private nativeRefresh: string | null = null;
  private storageQueue = Promise.resolve();
  private refreshing?: Observable<AuthResponse>;
  private sessionVersion = 0;
  private readonly authenticatedSignal = signal(!!storageGet(USER_EMAIL_KEY));
  private readonly rolesSignal = signal<string[]>(storedRoles());
  private readonly userSignal = signal<string>(storageGet(USER_KEY) ?? '');
  private readonly userEmailSignal = signal<string>(storageGet(USER_EMAIL_KEY) ?? '');
  private readonly userImageSignal = signal<string>(storageGet(USER_IMAGE_KEY) ?? '');
  private readonly userIdSignal = signal<number>(Number(storageGet(USER_ID_KEY)) || 0);
  private pendingLoginContext: LoginContextPayload = {};
  private qrLoginContext: LoginContextPayload = {};

  readonly isAuthenticated = computed(() => this.authenticatedSignal());
  readonly isAdmin = computed(() => this.rolesSignal().some((r) => r.toLowerCase() === 'admin'));
  readonly currentUser = computed(() => this.userSignal());
  readonly currentUserEmail = computed(() => this.userEmailSignal());
  readonly currentUserImage = computed(() => this.userImageSignal());
  readonly currentUserId = computed(() => this.userIdSignal() || this.resolveUserIdFromToken(this.tokenSignal()));

  constructor(private readonly http: HttpClient) {
    storageRemove(TOKEN_KEY);
    storageRemove(REFRESH_TOKEN_KEY);
  }

  async restoreNativeSession(): Promise<void> {
    if (!isNativeClient()) return;
    try {
      const { SecureStoragePlugin } = await import('capacitor-secure-storage-plugin');
      this.nativeRefresh = (await SecureStoragePlugin.get({ key: REFRESH_TOKEN_KEY })).value;
      this.authenticatedSignal.set(!!this.nativeRefresh);
    } catch {
      this.authenticatedSignal.set(false);
    }
  }

  private saveNativeRefresh(value: string | null): void {
    this.nativeRefresh = value;
    if (!isNativeClient()) return;
    this.storageQueue = this.storageQueue.then(async () => {
      const { SecureStoragePlugin } = await import('capacitor-secure-storage-plugin');
      if (value) await SecureStoragePlugin.set({ key: REFRESH_TOKEN_KEY, value });
      else await SecureStoragePlugin.remove({ key: REFRESH_TOKEN_KEY });
    }).catch(() => { /* Restricted key store. Keep credentials in memory only. */ });
  }

  register(fullName: string, email: string, alternateEmailId: string | undefined, password: string, profileImageDataUrl?: string, recoveryChallenge?: string, recoveryCode?: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/register`, { ...toRegisterPayload(fullName, email, alternateEmailId, password, profileImageDataUrl), recoveryChallenge, recoveryCode })
      .pipe(map((res) => mapAuthResponse(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return from(this.captureLoginContext()).pipe(
      tap((context) => { this.pendingLoginContext = context; }),
      switchMap((context) => this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/auth/login`, toLoginPayload(email, password, context)))
    )
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  googleLogin(idToken: string): Observable<AuthResponse> {
    return from(this.captureLoginContext()).pipe(
      tap((context) => { this.pendingLoginContext = context; }),
      switchMap((context) => this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/auth/google`, toGoogleAuthPayload(idToken, context)))
    )
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  verifyTwoFactor(twoFactorToken: string, code: string): Observable<AuthResponse> {
    return this.http
      .post<unknown>(`${appConfigValues.apiBaseUrl}/auth/twofactor/verify`, {
        twoFactorToken: twoFactorToken.trim(),
        code: code.trim(),
        ...this.pendingLoginContext
      })
      .pipe(map((res) => mapAuthResponse(res)))
      .pipe(tap((res) => this.setSession(res)));
  }

  startQrLogin(): Observable<QrLoginStart> {
    return from(this.captureLoginContext()).pipe(
      tap((context) => { this.qrLoginContext = context; }),
      switchMap((context) => this.http.post<QrLoginStart>(`${appConfigValues.apiBaseUrl}/auth/qr/start`, {
        approvalBaseUrl: window.location.origin,
        ...context
      }))
    );
  }

  approveQrLogin(challengeId: string, secret: string): Observable<ApiMessage> {
    return this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/auth/qr/approve`, { challengeId, secret })
      .pipe(map((res) => mapMessage(res)));
  }

  pollQrLogin(challengeId: string, secret: string): Observable<QrLoginStatus> {
    return this.http.post<QrLoginStatus>(`${appConfigValues.apiBaseUrl}/auth/qr/status`, { challengeId, secret, ...this.qrLoginContext })
      .pipe(map((res): QrLoginStatus => ({
        status: res?.status === 'approved' ? 'approved' : 'pending',
        expiresAtUtc: res?.expiresAtUtc,
        auth: res?.auth ? mapAuthResponse(res.auth) : undefined
      })))
      .pipe(tap((res) => {
        if (res.status === 'approved' && res.auth) {
          if (res.auth.requiresTwoFactor) this.pendingLoginContext = this.qrLoginContext;
          else this.setSession(res.auth);
        }
      }));
  }

  generate2FA(_email?: string): Observable<{ secretKey: string; qrCodeImage: string; qrCodeDataUrl: string }> {
    return this.http
      .get<{ secretKey?: string; qrCodeImage?: string; qrCodeDataUrl?: string }>(
        `${appConfigValues.apiBaseUrl}/auth/generate-2fa`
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
    this.http.post<void>(`${appConfigValues.apiBaseUrl}/auth/logout`, {}).subscribe({
      next: () => { void applicationStorage.reload(); }, error: () => { void applicationStorage.reload(); }
    });
    this.clearSession();
  }

  private clearSession(): void {
    this.sessionVersion++;
    this.saveNativeRefresh(null);
    storageRemove(TOKEN_KEY);
    storageRemove(REFRESH_TOKEN_KEY);
    storageRemove(ROLES_KEY);
    storageRemove(USER_KEY);
    storageRemove(USER_EMAIL_KEY);
    storageRemove(USER_IMAGE_KEY);
    storageRemove(USER_ID_KEY);
    this.tokenSignal.set(null);
    this.authenticatedSignal.set(false);
    this.rolesSignal.set([]);
    this.userSignal.set('');
    this.userEmailSignal.set('');
    this.userImageSignal.set('');
    this.userIdSignal.set(0);
    applicationStorage.clearCache();
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  refreshSession(): Observable<AuthResponse> {
    if (this.refreshing) return this.refreshing;
    const version = this.sessionVersion;
    this.refreshing = this.http.post<unknown>(`${appConfigValues.apiBaseUrl}/auth/refresh`, { refreshToken: this.nativeRefresh }, { headers: { 'X-Prista-Refresh': '1' } })
      .pipe(
        map((res) => mapAuthResponse(res)),
        tap((res) => {
          if (version !== this.sessionVersion) throw new Error('The account has changed.');
          this.setSession(res);
        }),
        finalize(() => { this.refreshing = undefined; }),
        shareReplay({ bufferSize: 1, refCount: false })
      );
    return this.refreshing;
  }

  getRoles(): string[] {
    return this.rolesSignal();
  }

  validateSession(): Observable<void> {
    return this.http
      .get<{ userId?: number; email?: string; fullName?: string; roles?: string[] }>(`${appConfigValues.apiBaseUrl}/auth/session`)
      .pipe(
        tap((session) => {
          const userId = Number(session.userId) || 0;
          const email = String(session.email || '');
          const fullName = String(session.fullName || email);
          const roles = Array.isArray(session.roles) ? session.roles : [];
          storageSet(USER_ID_KEY, String(userId));
          storageSet(USER_EMAIL_KEY, email);
          storageSet(USER_KEY, fullName);
          storageSet(ROLES_KEY, JSON.stringify(roles));
          this.userIdSignal.set(userId);
          this.userEmailSignal.set(email);
          this.userSignal.set(fullName);
          this.rolesSignal.set(roles);
          this.authenticatedSignal.set(true);
        }),
        map(() => undefined),
        catchError((error) => {
          this.clearSession();
          return throwError(() => error);
        })
      );
  }

  setCurrentUserName(fullName: string): void {
    storageSet(USER_KEY, fullName);
    this.userSignal.set(fullName);
  }

  setCurrentUserImage(profileImageDataUrl: string): void {
    storageSet(USER_IMAGE_KEY, profileImageDataUrl);
    this.userImageSignal.set(profileImageDataUrl);
  }

  private setSession(response: AuthResponse): void {
    const previousUser = this.currentUserId();
    const nativeClient = isNativeClient();
    if (response.requiresTwoFactor || (nativeClient && !response.token)) {
      return;
    }
    const resolvedRoles = response.roles ?? [];
    this.sessionVersion++;
    if (nativeClient) this.saveNativeRefresh(response.refreshToken ?? null);
    storageSet(ROLES_KEY, JSON.stringify(resolvedRoles));
    storageSet(USER_KEY, response.fullName ?? response.email);
    storageSet(USER_EMAIL_KEY, response.email ?? '');
    storageSet(USER_IMAGE_KEY, response.profileImageDataUrl ?? '');
    storageSet(USER_ID_KEY, String(Number(response.userId) || 0));
    this.tokenSignal.set(nativeClient ? response.token : null);
    this.authenticatedSignal.set(true);
    this.rolesSignal.set(resolvedRoles);
    this.userSignal.set(response.fullName ?? response.email);
    this.userEmailSignal.set(response.email ?? '');
    this.userImageSignal.set(response.profileImageDataUrl ?? '');
    this.userIdSignal.set(Number(response.userId) || 0);
    this.pendingLoginContext = {};
    if (previousUser !== this.currentUserId()) { applicationStorage.clearCache(); void applicationStorage.reload(); }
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

  private captureLoginContext(): Promise<LoginContextPayload> {
    if (typeof navigator === 'undefined') return Promise.resolve({});
    const nav = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } };
    const platform = nav.userAgentData?.platform || nav.platform || 'Unknown platform';
    const formFactor = nav.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/i.test(nav.userAgent) ? 'Mobile' : 'Desktop';
    const base: LoginContextPayload = {
      deviceName: `${platform} ${formFactor}`.slice(0, 160),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || undefined
    };
    return Promise.resolve(base);
  }
}
