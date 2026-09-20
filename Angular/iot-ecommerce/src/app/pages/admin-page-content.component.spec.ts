import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { PageContentService } from '../core/page-content.service';
import { PageContentEditor } from '../core/page-content.models';
import { AdminPageContentComponent } from './admin-page-content.component';

describe('AdminPageContentComponent', () => {
  let content: { options: ReturnType<typeof vi.fn>; editor: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn>; delete: ReturnType<typeof vi.fn>; imageUrl: (id: number) => string };
  let api: { uploadCmsMedia: ReturnType<typeof vi.fn> };
  beforeEach(() => {
    content = {
      options: vi.fn(() => of([{ sectionKey: 'solutions', groupTitle: 'Industry', label: 'Education', path: '/solutions/education' }, { sectionKey: 'blog', groupTitle: 'Blog', label: 'Blog', path: '/blog' }])),
      editor: vi.fn(path => of({ path, revisionToken: 'new', content: null })),
      save: vi.fn(request => of({ ...request, revisionToken: 'saved' })),
      delete: vi.fn((path, revisionToken) => of({ path, revisionToken: `${revisionToken}-deleted`, content: null })), imageUrl: id => `/api/cms/media/${id}`
    };
    api = { uploadCmsMedia: vi.fn(() => of({ cmsMediaAssetId: 10 })) };
    TestBed.configureTestingModule({ imports: [AdminPageContentComponent], providers: [{ provide: PageContentService, useValue: content }, { provide: ApiService, useValue: api }] });
    URL.createObjectURL = vi.fn(() => 'blob:preview'); URL.revokeObjectURL = vi.fn();
  });
  function create() { const fixture = TestBed.createComponent(AdminPageContentComponent); fixture.detectChanges(); return fixture; }
  function choose(component: AdminPageContentComponent, path = '/solutions/education') { component.selectPage({ target: { value: path } } as unknown as Event); }

  it('groups the destination selector and saves text without requiring an image', async () => {
    const fixture = create(); const component = fixture.componentInstance; choose(component); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('optgroup')).toHaveLength(4);
    expect(fixture.nativeElement.querySelector('#content-page-title')).toBeNull();
    component.addContent(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[type="date"]')).toBeNull();
    component.sections[0].text = 'Paragraph one\n\nParagraph two'; component.changed(); await component.save();
    expect(content.save).toHaveBeenCalledWith(expect.objectContaining({ path: '/solutions/education', revisionToken: 'new', content: { title: 'Education', sections: [{ heading: '', text: 'Paragraph one\n\nParagraph two', images: [], publishedOn: null }] } }));
    expect(api.uploadCmsMedia).not.toHaveBeenCalled(); expect(component.dirty()).toBe(false); expect(component.success()).toContain('live');
  });

  it('keeps edits after a conflict, does not silently retry, and protects page switches', async () => {
    const component = create().componentInstance; choose(component); component.sections[0].text = 'Keep this'; component.changed();
    content.save.mockReturnValue(throwError(() => ({ status: 409 }))); await component.save();
    expect(component.error()).toContain('another editor'); expect(component.sections[0].text).toBe('Keep this'); expect(component.dirty()).toBe(true);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false); choose(component, '/blog');
    expect(component.selectedPath).toBe('/solutions/education'); expect(confirm).toHaveBeenCalledOnce(); confirm.mockRestore();
  });

  it('ignores a stale page load after selecting another page', () => {
    const old = new Subject<PageContentEditor>(); content.editor.mockReturnValueOnce(old);
    const component = create().componentInstance; choose(component); choose(component, '/blog');
    old.next({ path: '/solutions/education', revisionToken: 'old', content: { title: 'Stale', sections: [] } });
    expect(component.title).toBe('Blog'); expect(component.loaded()).toBe(true);
  });

  it('reorders sections and images, and removes references without deleting assets', async () => {
    content.editor.mockReturnValue(of({ path: '/blog', revisionToken: 'v1', content: { title: 'Blog', sections: [{ heading: 'First', text: 'First text', images: [{ mediaId: 1, altText: 'One' }, { mediaId: 2, altText: 'Two' }] }, { heading: 'Second', text: 'Second text', images: [] }] } }));
    const component = create().componentInstance; choose(component, '/blog');
    component.move(component.sections[0].images, 0, 1); component.move(component.sections, 0, 1);
    component.removeImage(component.sections[1], 1); await component.save();
    const saved = content.save.mock.calls[0][0].content;
    expect(saved.sections[0].heading).toBe('Second'); expect(saved.sections[1].images).toEqual([{ mediaId: 2, altText: 'Two' }]);
    expect(api.uploadCmsMedia).not.toHaveBeenCalled();
  });

  it('uploads images once and reuses successful uploads when publication fails', async () => {
    const component = create().componentInstance; choose(component); component.sections[0].text = 'With a picture';
    const file = new File(['image'], 'photo.png', { type: 'image/png' });
    component.addImages(component.sections[0], { target: { files: [file], value: 'photo.png' } } as unknown as Event);
    component.sections[0].images[0].altText = 'A useful description';
    content.save.mockReturnValueOnce(throwError(() => ({ status: 500 })));
    await component.save(); expect(component.dirty()).toBe(true); expect(component.error()).toContain('kept here');
    await component.save(); expect(api.uploadCmsMedia).toHaveBeenCalledTimes(1);
    expect(content.save.mock.calls[1][0].content.sections[0].images).toEqual([{ mediaId: 10, altText: 'A useful description' }]);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
  });

  it('rejects invalid uploads but publishes images without optional alt text', async () => {
    const component = create().componentInstance; choose(component); component.sections[0].text = 'Text';
    component.addImages(component.sections[0], { target: { files: [new File(['x'], 'bad.svg', { type: 'image/svg+xml' })], value: '' } } as unknown as Event);
    expect(component.sections[0].images).toHaveLength(0); expect(component.error()).toContain('JPEG');
    component.addImages(component.sections[0], { target: { files: [new File(['x'], 'photo.png', { type: 'image/png' })], value: '' } } as unknown as Event);
    await component.save();
    expect(api.uploadCmsMedia).toHaveBeenCalledWith(expect.objectContaining({ fileName: 'photo.png', altText: '' }));
    expect(content.save.mock.calls[0][0].content.sections[0].images).toEqual([{ mediaId: 10, altText: '' }]);
  });

  it('prevents double saves, navigation during save, and warns on browser unload', async () => {
    const pending = new Subject<PageContentEditor>(); content.save.mockReturnValue(pending);
    const component = create().componentInstance; choose(component); component.sections[0].text = 'Text'; component.changed();
    const saving = component.save(); await component.save();
    expect(content.save).toHaveBeenCalledTimes(1); expect(component.canLeave()).toBe(false);
    const event = new Event('beforeunload', { cancelable: true }); component.beforeUnload(event as BeforeUnloadEvent); expect(event.defaultPrevented).toBe(true);
    pending.next({ path: component.selectedPath, revisionToken: 'done', content: { title: 'Education', sections: [{ text: 'Text', images: [] }] } });
    await saving; expect(component.busy()).toBe(false);
  });

  it('requires text before publishing and retains image-free sections', async () => {
    const fixture = create(); const component = fixture.componentInstance; choose(component); component.addContent(); await component.save(); fixture.detectChanges();
    expect(component.error()).toContain('containing text'); expect(content.save).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.edit-footer .save-error')?.textContent).toContain('containing text');
    expect(fixture.nativeElement.querySelector('.editor > .error')).toBeNull();
  });

  it('shows a table-only list, then separate view and update screens with Blog-only dates', async () => {
    content.editor.mockReturnValue(of({ path: '/blog', revisionToken: 'v1', content: { title: 'Blog', sections: [
      { heading: 'First article', text: 'First article text', images: [], publishedOn: '2026-09-20' },
      { heading: 'Second article', text: 'Second article text', images: [], publishedOn: '2026-09-19' }
    ] } }));
    const fixture = create(); const component = fixture.componentInstance; choose(component, '/blog'); fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.content-table tbody tr')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('#content-page-title')).toBeNull();
    expect(fixture.nativeElement.querySelector('input[type="date"]')).toBeNull();
    component.viewContent(0); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.content-view')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.content-table')).toBeNull();
    expect(fixture.nativeElement.querySelector('.content-view time').getAttribute('datetime')).toBe('2026-09-20');
    component.updateViewedContent(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.edit-screen')).not.toBeNull();
    expect(fixture.nativeElement.querySelectorAll('input[type="date"]')).toHaveLength(1);
    component.sections[0].publishedOn = '2026-09-21'; component.changed(); await component.save();
    expect(content.save.mock.calls[0][0].content.sections[0].publishedOn).toBe('2026-09-21');
    expect(component.screen()).toBe('list');
  });

  it('uses an in-app delete dialog, publishes row deletion, and restores the original layout after deleting the final item', async () => {
    content.editor.mockReturnValue(of({ path: '/blog', revisionToken: 'v1', content: { title: 'Blog', sections: [
      { heading: 'First', text: 'First text', images: [], publishedOn: '2026-09-20' },
      { heading: 'Second', text: 'Second text', images: [], publishedOn: '2026-09-19' }
    ] } }));
    const fixture = create(); const component = fixture.componentInstance; choose(component, '/blog');
    const nativeConfirm = vi.spyOn(window, 'confirm');
    component.requestDelete(0); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(nativeConfirm).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#delete-content-description').textContent).toContain('published immediately');
    component.dialogKeydown(new KeyboardEvent('keydown', { key: 'Escape' })); expect(component.deleteIndex()).toBeNull();
    component.requestDelete(0); fixture.detectChanges();
    await component.confirmDelete(); expect(component.sections).toHaveLength(1);
    expect(content.save.mock.calls[0][0].content.sections).toHaveLength(1);
    component.requestDelete(0); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#delete-content-description').textContent).toContain('original page layout');
    await component.confirmDelete();
    expect(content.delete).toHaveBeenCalledWith('/blog', 'saved');
    expect(component.hasPublishedContent()).toBe(false); expect(component.success()).toContain('original page layout');
    expect(nativeConfirm).not.toHaveBeenCalled(); nativeConfirm.mockRestore();
  });
});
