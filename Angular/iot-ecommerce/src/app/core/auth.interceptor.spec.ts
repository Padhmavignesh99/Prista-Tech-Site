import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

const problem = { type: 'https://pristatech.example/problems/invalid-antiforgery-token' };

describe('Browser antiforgery recovery', () => {
  function create() {
    document.cookie = 'XSRF-TOKEN=stale-user-token; Path=/';
    const refreshSession = vi.fn(() => of({}));
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
      { provide: AuthService, useValue: { getToken: () => null, refreshSession } }
    ] });
    return { client: TestBed.inject(HttpClient), http: TestBed.inject(HttpTestingController), refreshSession };
  }

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    document.cookie = 'XSRF-TOKEN=; Path=/; Max-Age=0';
  });

  it('refreshes the current identity token and retries an explicitly rejected mutation once', () => {
    const { client, http, refreshSession } = create();
    const received = vi.fn();
    client.post('/api/cart', { productId: 1 }).subscribe(received);
    const first = http.expectOne('/api/cart');
    expect(first.request.headers.get('X-XSRF-TOKEN')).toBe('stale-user-token');
    first.flush(problem, { status: 400, statusText: 'Bad Request' });
    const session = http.expectOne('/api/auth/session');
    expect(session.request.method).toBe('GET');
    expect(session.request.withCredentials).toBe(true);
    expect(session.request.headers.has('X-XSRF-TOKEN')).toBe(false);
    document.cookie = 'XSRF-TOKEN=current-user-token; Path=/';
    session.flush({ userId: 2 });
    const retried = http.expectOne('/api/cart');
    expect(retried.request.headers.get('X-XSRF-TOKEN')).toBe('current-user-token');
    expect(retried.request.body).toEqual({ productId: 1 });
    retried.flush({ saved: true });
    expect(received).toHaveBeenCalledWith({ saved: true });
    expect(refreshSession).not.toHaveBeenCalled();
  });

  it.each(['https://foreign.example/api/cart', '//foreign.example/api', '/api-other', '/api/../public'])(
    'does not attach identity or refresh unrelated requests for %s', (url) => {
      const { client, http, refreshSession } = create();
      TestBed.inject(AuthService).getToken = () => 'native-test-token';
      client.post(url, {}).subscribe({ error: () => {} });
      const request = http.expectOne(url);
      expect(request.request.withCredentials).toBe(false);
      expect(request.request.headers.has('Authorization')).toBe(false);
      expect(request.request.headers.has('X-XSRF-TOKEN')).toBe(false);
      request.flush({}, { status: 401, statusText: 'Unauthorized' });
      expect(refreshSession).not.toHaveBeenCalled();
    });

  it('does not retry ordinary validation failures', () => {
    const { client, http } = create();
    const failed = vi.fn();
    client.post('/api/cart', {}).subscribe({ error: failed });
    http.expectOne('/api/cart').flush({ title: 'Invalid product' }, { status: 400, statusText: 'Bad Request' });
    expect(failed).toHaveBeenCalledTimes(1);
    http.expectNone('/api/auth/session');
  });

  it('surfaces a second antiforgery rejection without looping', () => {
    const { client, http } = create();
    const failed = vi.fn();
    client.post('/api/cart', {}).subscribe({ error: failed });
    http.expectOne('/api/cart').flush(problem, { status: 400, statusText: 'Bad Request' });
    http.expectOne('/api/auth/session').flush({ userId: 2 });
    http.expectOne('/api/cart').flush(problem, { status: 400, statusText: 'Bad Request' });
    expect(failed).toHaveBeenCalledTimes(1);
    http.expectNone('/api/auth/session');
  });
});
