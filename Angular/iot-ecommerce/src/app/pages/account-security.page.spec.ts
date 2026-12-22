import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { AccountSecurityPageComponent } from './account-security.page';
import { LoginPageComponent } from './login.page';

describe('Account factor management', () => {
  function setup(method: string) {
    const api = {
      getAuthSessions: () => of([]),
      getTwoFactorSecurityStatus: vi.fn(() => of({ twoFactorEnabled: !!method, twoFactorMethod: method })),
      startEmailTwoFactorSetup: vi.fn(() => of({ challengeToken: 'session-proof' })),
      disableTwoFactor: vi.fn(() => throwError(() => ({ error: 'Invalid code' })))
    };
    const auth = {
      generate2FA: vi.fn(() => of({ secretKey: 'temporary', qrCodeDataUrl: 'fixture' })),
      verify2FA: vi.fn(() => of({ message: 'Verified' }))
    };
    TestBed.configureTestingModule({ providers: [
      { provide: ApiService, useValue: api }, { provide: AuthService, useValue: auth },
      { provide: ToastService, useValue: { show: vi.fn() } }, { provide: Router, useValue: {} }
    ] });
    const page = TestBed.runInInjectionContext(() => new AccountSecurityPageComponent());
    page.ngOnInit();
    return { api, auth, page };
  }

  it('never generates a replacement key and requires an email challenge before submitting removal', () => {
    const { api, auth, page } = setup('email');
    expect(auth.generate2FA).not.toHaveBeenCalled();
    page.verificationCode = '012345';
    page.disableTwoFactor();
    expect(api.disableTwoFactor).not.toHaveBeenCalled();
    page.sendRemovalCode();
    page.verificationCode = '012345';
    page.disableTwoFactor();
    expect(api.disableTwoFactor).toHaveBeenCalledWith('012345', 'session-proof');
    expect(page.verificationCode).toBe('');
    expect(page.status()?.twoFactorEnabled).toBe(true);
  });

  it('requires six digits from an active authenticator', () => {
    const { api, page } = setup('google_authenticator');
    page.verificationCode = '00000a';
    page.disableTwoFactor();
    expect(api.disableTwoFactor).not.toHaveBeenCalled();
    page.verificationCode = '012345';
    page.disableTwoFactor();
    expect(api.disableTwoFactor).toHaveBeenCalledWith('012345', undefined);
    expect(api.startEmailTwoFactorSetup).not.toHaveBeenCalled();
  });

  it('discards the secret and QR image when enrollment succeeds', () => {
    const { api, auth, page } = setup('');
    expect(auth.generate2FA).toHaveBeenCalledTimes(1);
    api.getTwoFactorSecurityStatus.mockReturnValue(of({ twoFactorEnabled: true, twoFactorMethod: 'google_authenticator' }));
    page.verificationCode = '012345';
    page.enableAuthenticator();
    expect(page.manualSecret()).toBe('');
    expect(page.qrCodeDataUrl()).toBe('');
    expect(page.verificationCode).toBe('');
  });

  it('waits for the second factor after QR approval before navigating', () => {
    vi.useFakeTimers();
    try {
      const auth = {
        startQrLogin: () => of({ challengeId: 'test', secret: 'temporary', qrCodeDataUrl: 'fixture' }),
        pollQrLogin: () => of({ status: 'approved', auth: {
          requiresTwoFactor: true, twoFactorToken: 'proof', twoFactorMethod: 'email'
        } })
      };
      const router = { navigate: vi.fn(), navigateByUrl: vi.fn() };
      const page = new LoginPageComponent(...[auth, {}, router] as unknown as ConstructorParameters<typeof LoginPageComponent>);
      page.startQrLogin();
      vi.advanceTimersByTime(1800);
      expect(page.awaitingTwoFactor()).toBe(true);
      expect(page.qrCodeDataUrl()).toBe('');
      expect(router.navigate).not.toHaveBeenCalled();
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});
