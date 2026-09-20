import { PageContentService } from '../core/page-content.service';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { SiteContentPage } from '../core/models';
import { SiteContentPageComponent } from './site-content.page';

const page: SiteContentPage = {
  section: {
    sectionKey: 'solutions', displayName: 'Solutions', spotlightEyebrow: 'Featured', spotlightTitle: 'Campus',
    spotlightSummary: 'Summary', spotlightCtaLabel: 'View All', isActive: true, sortOrder: 1, groups: []
  },
  topic: { siteMenuTopicId: 1, siteMenuGroupId: 1, slug: 'education', title: 'Education', isActive: true, sortOrder: 1 },
  entries: [
    {
      siteContentEntryId: 1, sectionKey: 'solutions', siteMenuTopicId: 1, track: 'hardware',
      eyebrow: 'Hardware (IoT) · Solutions', heroTitle: 'Education for Hardware (IoT)', summary: 'Connected classroom devices.',
      highlights: ['Secure device connectivity'], useCases: ['Live classroom telemetry'], resources: ['IoT guide'],
      ctaLabel: 'Talk to our team', ctaUrl: '/contact', isPublished: true
    },
    {
      siteContentEntryId: 2, sectionKey: 'solutions', siteMenuTopicId: 1, track: 'software',
      eyebrow: 'Software · Solutions', heroTitle: 'Education for Software App', summary: 'Digital classroom applications.',
      highlights: ['Responsive web experiences'], useCases: ['Digital classroom workflows'], resources: ['Application guide'],
      ctaLabel: 'Talk to our team', ctaUrl: '/contact', isPublished: true
    }
  ]
};

describe('SiteContentPageComponent', () => {
  const api = { getSiteContentPage: vi.fn(() => of(page)) };
  const content = { published: vi.fn(() => of(null as any)), imageUrl: (id: number) => '/api/cms/media/' + id };
  beforeEach(async () => {
    api.getSiteContentPage.mockClear(); content.published.mockReset().mockReturnValue(of(null));
    await TestBed.configureTestingModule({ providers: [
      provideRouter([{ path: 'solutions', component: SiteContentPageComponent, data: { section: 'solutions' } }, { path: 'solutions/:slug', component: SiteContentPageComponent, data: { section: 'solutions' } }]),
      { provide: ApiService, useValue: api }, { provide: PageContentService, useValue: content }
    ] }).compileComponents();
  });
  it('retains the existing hardware and software content before an admin saves a replacement', async () => {
    const harness = await RouterTestingHarness.create('/solutions/education'); await harness.fixture.whenStable(); harness.detectChanges();
    const root = harness.routeNativeElement as HTMLElement;
    expect(api.getSiteContentPage).toHaveBeenCalledWith('solutions', 'education');
    expect(content.published).toHaveBeenCalledWith('/solutions/education');
    expect(root.querySelector('h1')?.textContent).toContain('Education');
    expect(root.querySelectorAll('.resource-card')).toHaveLength(2);
    expect(root.querySelector('.read-more')?.getAttribute('href')).toBe('/solutions/education/hardware');
    expect(root.textContent).toContain('Digital classroom applications.');
  });
  it('renders only the combined saved document after publication', async () => {
    content.published.mockReturnValue(of({title:'New education page',sections:[{text:'Saved text',images:[]}]}));
    const harness = await RouterTestingHarness.create('/solutions/education'); await harness.fixture.whenStable(); harness.detectChanges();
    const root = harness.routeNativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toBe('New education page');
    expect(root.textContent).not.toContain('Live classroom telemetry');
  });
  it('redirects legacy topic URLs and leaves section landing pages unchanged', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education'); await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/solutions/education');
    content.published.mockClear(); await harness.navigateByUrl('/solutions'); await harness.fixture.whenStable();
    expect(content.published).not.toHaveBeenCalled();
    expect(api.getSiteContentPage).toHaveBeenCalledWith('solutions', undefined);
  });
});
