import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { LoginPageComponent } from './login.page';

describe('Central login SSO continuation', () => {
  const destination = '/sso/authorize?appId=5&state=' + 's'.repeat(43) + '&codeChallenge=' + 'c'.repeat(43);
  function setup(returnUrl: string, admin = false, mfa = false) {
    const auth = { isAdmin: () => admin, login: vi.fn(() => of(mfa ? { requiresTwoFactor: true, twoFactorToken: 'pending', twoFactorMethod: 'email' } : {})), verifyTwoFactor: vi.fn(() => of({})) };
    const router = { navigate: vi.fn(), navigateByUrl: vi.fn() };
    const route = { snapshot: { queryParamMap: convertToParamMap({ returnUrl }) } };
    const page = new LoginPageComponent(auth as unknown as AuthService, route as unknown as ActivatedRoute, router as unknown as Router);
    page.ngOnInit(); page.email = 'user@example.test'; page.password = 'test-password';
    return { page, auth, router };
  }
  it('resumes app authorization for an administrator after login', () => {
    const { page, router } = setup(destination, true);
    page.login();
    expect(router.navigateByUrl).toHaveBeenCalledWith(destination);
    expect(router.navigate).not.toHaveBeenCalled();
  });
  it('keeps authorization pending until MFA succeeds', () => {
    const { page, router } = setup(destination, true, true);
    page.login();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    page.twoFactorCode = '123456'; page.verifyTwoFactor();
    expect(router.navigateByUrl).toHaveBeenCalledWith(destination);
    page.ngOnDestroy();
  });
  it('requires the new authenticator code before continuing administrator SSO', () => {
    const { page, auth, router } = setup(destination, true, true);
    auth.verifyTwoFactor.mockReturnValueOnce(of({ requiresTwoFactor: true, twoFactorMethod: 'admin_setup',
      twoFactorToken: 'setup-ticket', setupManualKey: 'temporary', setupQrCodeDataUrl: 'data:image/png;base64,fixture' }));
    page.login();
    page.twoFactorCode = '111111';
    page.verifyTwoFactor();
    expect(page.adminSetup()?.key).toBe('temporary');
    expect(page.twoFactorCode).toBe('');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    page.twoFactorCode = '222222';
    page.verifyTwoFactor();
    expect(auth.verifyTwoFactor).toHaveBeenLastCalledWith('setup-ticket', '222222');
    expect(page.adminSetup()).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith(destination);
    page.ngOnDestroy();
  });
  it.each(['//untrusted.example', '/\\untrusted.example'])('rejects unsafe return path %s', returnUrl => {
    const { page, router } = setup(returnUrl);
    page.login();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });
});
