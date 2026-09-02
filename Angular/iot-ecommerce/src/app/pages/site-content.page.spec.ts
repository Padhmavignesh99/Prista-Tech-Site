import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { CmsPage } from '../core/models';
import { SiteContentPageComponent } from './site-content.page';

const page: CmsPage = {
  page: { cmsPageId: 1, routeKey: 'content:solutions:education', path: '/solutions/education', title: 'Education', slug: 'education', audience: 'public', renderMode: 'builder', isProtected: false, isPublished: true, draftRevisionId: 2, publishedRevisionId: 1, navigation: [] },
  revision: { cmsPageRevisionId: 1, status: 'published', version: 1, createdAtUtc: new Date().toISOString(), blocks: [
    { cmsBlockId: 1, blockType: 'hero', region: 'main', sortOrder: 1, content: { eyebrow: 'Education', title: 'Smarter connected education', summary: 'Sample content', visualLabel: 'Education' } },
    { cmsBlockId: 2, blockType: 'faq', region: 'main', sortOrder: 2, content: { heading: 'Education questions', items: [{ question: 'Can we start small?', answer: 'Yes.' }] } }
  ] }
};

describe('SiteContentPageComponent', () => {
  const api = { getCmsPageByKey: vi.fn(() => of(page)) };
  beforeEach(async () => { api.getCmsPageByKey.mockClear(); await TestBed.configureTestingModule({ providers: [provideRouter([
    { path: 'solutions', component: SiteContentPageComponent, data: { section: 'solutions' } },
    { path: 'solutions/:slug', component: SiteContentPageComponent, data: { section: 'solutions' } }
  ]), { provide: ApiService, useValue: api }] }).compileComponents(); });

  it('renders a published clean child page without a category picker', async () => {
    const harness = await RouterTestingHarness.create('/solutions/education'); const root = harness.routeNativeElement as HTMLElement;
    expect(api.getCmsPageByKey).toHaveBeenCalledWith('content:solutions:education');
    expect(root.textContent).toContain('Smarter connected education'); expect(root.textContent).toContain('Education questions'); expect(root.querySelector('[role="dialog"]')).toBeNull();
  });

  it('redirects a legacy topic query to the clean child URL', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education'); await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/solutions/education');
  });

  it('loads the section landing page with one normal content version', async () => {
    await RouterTestingHarness.create('/solutions'); expect(api.getCmsPageByKey).toHaveBeenCalledWith('content:solutions');
  });
});
