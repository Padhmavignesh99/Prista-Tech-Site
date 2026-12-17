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
    return { page, router };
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
  it.each(['//untrusted.example', '/\\untrusted.example'])('rejects unsafe return path %s', returnUrl => {
    const { page, router } = setup(returnUrl);
    page.login();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });
});
