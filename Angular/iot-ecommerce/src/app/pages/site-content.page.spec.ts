import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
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
    { siteContentEntryId: 1, sectionKey: 'solutions', siteMenuTopicId: 1, track: 'hardware', eyebrow: 'IoT', heroTitle: 'Connected campus hardware', summary: 'Hardware summary', highlights: ['Sensors'], useCases: ['Safety'], resources: ['Guide'], isPublished: true },
    { siteContentEntryId: 2, sectionKey: 'solutions', siteMenuTopicId: 1, track: 'software', eyebrow: 'Apps', heroTitle: 'Campus software applications', summary: 'Software summary', highlights: ['Dashboard'], useCases: ['Attendance'], resources: ['Playbook'], isPublished: true }
  ]
};

describe('SiteContentPageComponent', () => {
  const api = { getSiteContentPage: vi.fn(() => of(page)) };

  beforeEach(async () => {
    api.getSiteContentPage.mockClear();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'solutions', component: SiteContentPageComponent, data: { section: 'solutions' } }]),
        { provide: ApiService, useValue: api }
      ]
    }).compileComponents();
  });

  it('opens a topic with the Hardware and Software category picker', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education');
    const root = harness.routeNativeElement as HTMLElement;
    expect(api.getSiteContentPage).toHaveBeenCalledWith('solutions', 'education');
    expect(root.querySelector('[role="dialog"]')).toBeTruthy();
    expect(root.textContent).toContain('Hardware (IoT)');
    expect(root.textContent).toContain('Software App');
  });

  it('shows Software App content after selecting that category', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education');
    const root = harness.routeNativeElement as HTMLElement;
    root.querySelector<HTMLButtonElement>('.software-option')?.click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Campus software applications');
    expect(TestBed.inject(Router).url).toContain('track=software');
  });

  it('restores a shareable Hardware URL without opening the picker', async () => {
    const harness = await RouterTestingHarness.create('/solutions?topic=education&track=hardware');
    const root = harness.routeNativeElement as HTMLElement;
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Connected campus hardware');
  });
});
