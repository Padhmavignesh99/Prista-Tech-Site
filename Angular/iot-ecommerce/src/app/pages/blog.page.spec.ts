import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PageContentService } from '../core/page-content.service';
import { BlogPageComponent } from './blog.page';

describe('BlogPageComponent', () => {
  const published = vi.fn();
  beforeEach(() => {
    published.mockReset().mockReturnValue(of(null));
    TestBed.configureTestingModule({ imports: [BlogPageComponent], providers: [provideRouter([]), { provide: PageContentService, useValue: { published, imageUrl: (id: number) => '/api/cms/media/' + id } }] });
  });
  it('keeps the existing blog layout until a replacement is published', () => {
    const fixture = TestBed.createComponent(BlogPageComponent); fixture.detectChanges();
    expect(published).toHaveBeenCalledWith('/blog');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('building what comes next');
    expect(fixture.nativeElement.querySelectorAll('.resource-card')).toHaveLength(5);
    expect(fixture.nativeElement.querySelector('.read-more').getAttribute('href')).toContain('/blog/connected-products-built-for-the-real-world');
  });
  it('shows the saved combined content instead of the old article layout', () => {
    published.mockReturnValue(of({title:'Company updates',sections:[{text:'Our latest news',images:[{mediaId:10,altText:'Team photo'}]}]}));
    const fixture = TestBed.createComponent(BlogPageComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Company updates');
    expect(fixture.nativeElement.querySelector('.filter-bar')).toBeNull();
    expect(fixture.nativeElement.querySelector('img').alt).toBe('Team photo');
  });
  it('keeps the editorial fallback visible when the CMS is unavailable', () => {
    published.mockReturnValue(throwError(() => ({ status: 503 })));
    const fixture = TestBed.createComponent(BlogPageComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.resource-card')).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('Page content could not be loaded');
  });
});
