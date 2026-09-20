import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PageContentService } from '../core/page-content.service';
import { PageContentDocument } from '../core/page-content.models';
import { ManagedPageContentComponent } from './managed-page-content.component';

@Component({ imports: [ManagedPageContentComponent], template: '<app-managed-page-content [path]="path"><h1>Original page</h1></app-managed-page-content>' })
class Host { path = '/blog'; }

describe('ManagedPageContentComponent', () => {
  let published: ReturnType<typeof vi.fn>;
  beforeEach(() => { published = vi.fn(() => of(null)); TestBed.configureTestingModule({ imports: [Host], providers: [{ provide: PageContentService, useValue: { published, imageUrl: (id: number) => `/api/cms/media/${id}` } }] }); });
  it('keeps the original layout until a replacement exists', () => {
    const fixture = TestBed.createComponent(Host); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Original page');
  });
  it('replaces main content, preserves paragraphs, renders image order and escapes markup', () => {
    published.mockReturnValue(of({ title: 'Managed title', sections: [{ heading: 'Heading', text: '<script>alert(1)</script>\n\nNext paragraph', images: [{ mediaId: 2, altText: 'Two' }, { mediaId: 1, altText: 'One' }] }] }));
    const fixture = TestBed.createComponent(Host); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Original page');
    expect(fixture.nativeElement.querySelector('h1').textContent).toBe('Managed title');
    expect(fixture.nativeElement.querySelector('script')).toBeNull();
    expect(fixture.nativeElement.querySelector('p').textContent).toContain('\n\nNext paragraph');
    expect([...fixture.nativeElement.querySelectorAll('img')].map((image: any) => image.alt)).toEqual(['Two', 'One']);
  });
  it('ignores stale responses after a route change', () => {
    const pending = new Subject<PageContentDocument | null>(); published.mockReturnValueOnce(pending);
    const fixture = TestBed.createComponent(Host); fixture.detectChanges();
    fixture.componentInstance.path = '/solutions/education'; fixture.detectChanges();
    pending.next({ title: 'Wrong page', sections: [] }); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Original page');
    expect(fixture.nativeElement.textContent).not.toContain('Wrong page');
  });
  it('shows a retryable error instead of silently displaying outdated content', () => {
    published.mockReturnValueOnce(throwError(() => ({ status: 500 })));
    const fixture = TestBed.createComponent(Host); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('could not be loaded');
    expect(fixture.nativeElement.textContent).not.toContain('Original page');
    fixture.nativeElement.querySelector('button').click(); fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Original page');
  });
});
