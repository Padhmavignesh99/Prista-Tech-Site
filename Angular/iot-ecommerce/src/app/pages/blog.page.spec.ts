import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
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
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Enterprise Silicon');
    expect(fixture.nativeElement.querySelector('.chip-bar')).toBeTruthy();
  });
  it('shows the saved combined content instead of the old article layout', () => {
    published.mockReturnValue(of({title:'Company updates',sections:[{text:'Our latest news',images:[{mediaId:10,altText:'Team photo'}]}]}));
    const fixture = TestBed.createComponent(BlogPageComponent); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Company updates');
    expect(fixture.nativeElement.querySelector('.chip-bar')).toBeNull();
    expect(fixture.nativeElement.querySelector('img').alt).toBe('Team photo');
  });
});
