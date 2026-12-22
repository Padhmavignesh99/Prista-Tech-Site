import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { LatestNewsPageComponent } from './latest-news.page';

describe('LatestNewsPageComponent', () => {
  // The first three stories are rendered in the highlight carousel, outside the card grid.
  const highlights = [1, 2, 3].map(index => ({
    title: 'Feature ' + index, url: 'https://example.com/top/' + index, publishedAtUtc: '2026-09-03T07:00:00Z',
    source: 'Example News', summary: 'Featured report'
  }));
  const api = {
    getLatestNews: vi.fn(() => of([
      { title: 'Edge devices gain new security capabilities', url: 'https://example.com/report', publishedAtUtc: '2026-09-02T06:30:00Z', source: 'Example News', summary: 'A concise report summary.' }
    ]))
  };

  beforeEach(async () => {
    api.getLatestNews.mockReset();
    api.getLatestNews.mockReturnValue(of([
      ...highlights,
      { title: 'Edge devices gain new security capabilities', url: 'https://example.com/report', publishedAtUtc: '2026-09-02T06:30:00Z', source: 'Example News', summary: 'A concise report summary.' }
    ]));
    await TestBed.configureTestingModule({ imports: [LatestNewsPageComponent], providers: [{ provide: ApiService, useValue: api }] }).compileComponents();
  });

  it('loads the unified daily World Technology and IT feed by default', async () => {
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(api.getLatestNews).toHaveBeenCalledWith('world');
    expect(fixture.nativeElement.textContent).toContain('Daily Technology & IT news');
    expect(fixture.nativeElement.textContent).not.toContain('Hardware (IoT)');
    expect(fixture.nativeElement.textContent).toContain('Edge devices gain new security capabilities');
    fixture.destroy();
  });

  it('loads the unified India Technology and IT edition', async () => {
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    [...root.querySelectorAll<HTMLButtonElement>('.filter-group button')].find((button) => button.textContent?.trim() === 'India')?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(api.getLatestNews).toHaveBeenLastCalledWith('india');
    expect(root.textContent).toContain('All Technology & IT · India · Daily');
    fixture.destroy();
  });

  it('links each card directly to the original publisher without a popup', async () => {
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const card = root.querySelector<HTMLAnchorElement>('a.news-card');
    expect(card?.relList.contains('noopener')).toBe(true);
    expect(card?.relList.contains('noreferrer')).toBe(true);
    expect(card?.href).toBe('https://example.com/report');
    expect(card?.textContent).toContain('Read full article');
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    fixture.destroy();
  });

  it('drops unsafe links before showing highlights or articles', async () => {
    api.getLatestNews.mockReturnValueOnce(of(['javascript:void(0)', 'https://user:pass@example.com', 'data:text/html,test']
      .map((url, i) => ({ ...highlights[i], url }))));
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(fixture.componentInstance.news()).toEqual([]);
    fixture.destroy();
  });

  it('automatically refreshes the live feed every 24 hours', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(LatestNewsPageComponent);
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(0);
      expect(api.getLatestNews).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
      expect(api.getLatestNews).toHaveBeenCalledTimes(2);
      fixture.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('sorts daily reports newest first', async () => {
    api.getLatestNews.mockReturnValueOnce(of([
      ...highlights,
      { title: 'Older report', url: 'https://example.com/older', publishedAtUtc: '2026-09-02T05:00:00Z', source: 'News A', summary: 'Older summary.' },
      { title: 'Newest report', url: 'https://example.com/newest', publishedAtUtc: '2026-09-02T07:00:00Z', source: 'News B', summary: 'Newest summary.' }
    ]));
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    const headlines = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.card-copy > strong')]
      .map((element) => element.textContent?.trim());
    expect(headlines).toEqual(['Newest report', 'Older report']);
    fixture.destroy();
  });

  it('shows a clear unavailable state when the live feed fails', async () => {
    api.getLatestNews.mockReturnValueOnce(throwError(() => new Error('offline')));
    const fixture = TestBed.createComponent(LatestNewsPageComponent);
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.empty-state')).not.toBeNull();
    expect(root.textContent).toContain('Live news is temporarily unavailable');
    fixture.destroy();
  });
});
