import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { SoftwareConnectionPage } from './software-connection.page';

describe('Purchased app connection page', () => {
  const id = '11111111-1111-1111-1111-111111111111';
  function create() {
    TestBed.configureTestingModule({ imports: [SoftwareConnectionPage], providers: [
      provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }
    ] });
    const fixture = TestBed.createComponent(SoftwareConnectionPage);
    return { fixture, http: TestBed.inject(HttpTestingController) };
  }
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('offers verified linking for an existing account without collecting passwords in PristaTech', () => {
    const { fixture, http } = create();
    http.expectOne(`/api/software-app-connections/${id}`).flush({ state: 'requires_link', availability: 'available' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Your existing password and data will be preserved');
    expect(fixture.nativeElement.textContent).toContain('Verify and link my existing account');
    expect(fixture.nativeElement.querySelector('input[type=password]')).toBeNull();
  });
  it('reports an unavailable app instead of presenting a working connection', () => {
    const { fixture, http } = create();
    http.expectOne(`/api/software-app-connections/${id}`).flush({ state: 'connected', availability: 'app_unavailable' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Maintenance is unavailable');
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
  it('returns to the same connection after sign-in', () => {
    const { fixture, http } = create();
    http.expectOne(`/api/software-app-connections/${id}`).flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    const login = fixture.nativeElement.querySelector('a[href^="/login"]');
    expect(login.getAttribute('href')).toContain(encodeURIComponent(`/software-connections/${id}`));
  });
});
