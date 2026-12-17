import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../core/auth.service';
import { SsoAuthorizePage } from './sso-authorize.page';

describe('Prista direct app authorization', () => {
  afterEach(() => TestBed.resetTestingModule());
  function setup(workspaces: { groupId: number | null; name: string }[], signedIn = true, valid = true) {
    const state = 's'.repeat(43);
    const codeChallenge = 'c'.repeat(43);
    const url = `/sso/authorize?appId=5&state=${state}&codeChallenge=${codeChallenge}`;
    const auth = { validateSession: vi.fn(() => signedIn ? of(undefined) : throwError(() => new HttpErrorResponse({ status: 401 }))) };
    const http = { get: vi.fn(() => of(workspaces)), post: vi.fn(() => new Subject()) };
    const router = { url, navigate: vi.fn() };
    TestBed.configureTestingModule({ providers: [
      { provide: HttpClient, useValue: http }, { provide: AuthService, useValue: auth }, { provide: Router, useValue: router },
      { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ appId: '5', state: valid ? state : 'bad', codeChallenge }) } } }
    ] });
    const page = TestBed.runInInjectionContext(() => new SsoAuthorizePage());
    return { page, auth, http, router, state, codeChallenge, url };
  }
  it('resumes the authorization request after central login', () => {
    const { router, http, url } = setup([], false);
    expect(router.navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: url } });
    expect(http.get).not.toHaveBeenCalled();
  });
  it('automatically authorizes the only eligible workspace with the original PKCE challenge', () => {
    const { http, state, codeChallenge } = setup([{ groupId: 12, name: 'Factory' }]);
    expect(http.post).toHaveBeenCalledWith(expect.stringContaining('/sso/authorize'), { appId: 5, state, codeChallenge, groupId: 12 });
  });
  it('requires a choice when both personal and group workspaces are available', () => {
    const { page, http } = setup([{ groupId: null, name: 'Personal' }, { groupId: 12, name: 'Factory' }]);
    expect(page.workspaces()).toHaveLength(2);
    expect(http.post).not.toHaveBeenCalled();
    page.authorize(page.workspaces()[0]);
    expect(http.post).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ groupId: null }));
  });
  it('shows missing access without issuing a ticket', () => {
    const { page, http } = setup([]);
    expect(page.message()).toContain('do not have access');
    expect(http.post).not.toHaveBeenCalled();
  });
  it('rejects malformed requests before checking the session', () => {
    const { page, auth } = setup([], true, false);
    expect(page.message()).toContain('Invalid sign-in request');
    expect(auth.validateSession).not.toHaveBeenCalled();
  });
});
