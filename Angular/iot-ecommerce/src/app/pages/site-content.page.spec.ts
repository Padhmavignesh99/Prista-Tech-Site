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

  beforeEach(async () => {
    api.getSiteContentPage.mockClear();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'solutions', component: SiteContentPageComponent, data: { section: 'solutions' } },
          { path: 'solutions/:slug', component: SiteContentPageComponent, data: { section: 'solutions' } }
        ]),
        { provide: ApiService, useValue: api }
      ]
    }).compileComponents();
  });

  it('opens a Hardware and Software chooser for a topic page', async () => {
    const harness = await RouterTestingHarness.create('/solutions/education');
    const root = harness.routeNativeElement as HTMLElement;
    expect(api.getSiteContentPage).toHaveBeenCalledWith('solutions', 'education');
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
    expect(root.textContent).toContain('Hardware (IoT)');
    expect(root.textContent).toContain('App or Web Application');
  });

  it('switches the complete page to the selected Software content', async () => {
    const harness = await RouterTestingHarness.create('/solutions/education');
    const root = harness.routeNativeElement as HTMLElement;
    const software = [...root.querySelectorAll<HTMLButtonElement>('.track-option')]
      .find((button) => button.textContent?.includes('Software'))!;
    software.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Education for Software App');
    expect(root.textContent).toContain('Digital classroom workflows');
    expect(root.textContent).not.toContain('Live classroom telemetry');
  });

  it('redirects a legacy topic query to the clean child URL', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/solutions/education');
  });

  it('loads the section landing page with the same chooser', async () => {
    const harness = await RouterTestingHarness.create('/solutions');
    expect(api.getSiteContentPage).toHaveBeenCalledWith('solutions', undefined);
    expect((harness.routeNativeElement as HTMLElement).querySelector('[role="dialog"]')).not.toBeNull();
  });
});
