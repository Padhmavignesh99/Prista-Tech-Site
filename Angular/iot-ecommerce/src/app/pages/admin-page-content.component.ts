import { Component, HostListener, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { PageContentDocument, PageContentEditor, PageContentOption } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';

interface EditorImage { key: number; mediaId?: number; altText: string; preview: string; file?: File; }
interface EditorSection { key: number; heading: string; text: string; images: EditorImage[]; publishedOn: string; }
type ContentScreen = 'list' | 'view' | 'edit';

@Component({
  selector: 'app-admin-page-content', standalone: true, imports: [FormsModule],
  templateUrl: './admin-page-content.component.html', styleUrl: './admin-page-content.component.css'
})
export class AdminPageContentComponent implements OnDestroy {
  readonly service = inject(PageContentService);
  private readonly api = inject(ApiService);
  readonly options = signal<PageContentOption[]>([]);
  readonly loadingOptions = signal(false);
  readonly loading = signal(false);
  readonly busy = signal(false);
  readonly dirty = signal(false);
  readonly error = signal('');
  readonly catalogError = signal('');
  readonly success = signal('');
  readonly loaded = signal(false);
  readonly hasPublishedContent = signal(false);
  readonly screen = signal<ContentScreen>('list');
  readonly activeIndex = signal<number | null>(null);
  readonly deleteIndex = signal<number | null>(null);
  readonly progress = signal('');
  readonly uploaded = signal(0);
  readonly uploadTotal = signal(0);
  readonly categories = [ { key: 'solutions', label: 'Solutions' }, { key: 'support', label: 'Support' }, { key: 'technologies', label: 'Technologies' }, { key: 'blog', label: 'Blog' } ];
  selectedPath = '';
  title = '';
  sections: EditorSection[] = [];
  private revisionToken = '';
  private nextKey = 1;
  private loadSubscription?: Subscription;
  private optionsSubscription?: Subscription;
  private editSnapshot?: { title: string; sections: EditorSection[] };
  private deleteReturnFocus?: HTMLElement;
  private destroyed = false;

  constructor() { this.loadOptions(); }

  loadOptions(): void {
    this.optionsSubscription?.unsubscribe(); this.loadingOptions.set(true); this.catalogError.set('');
    this.optionsSubscription = this.service.options().subscribe({
      next: options => { this.options.set(options); this.loadingOptions.set(false); },
      error: () => { this.catalogError.set('The page list could not be loaded.'); this.loadingOptions.set(false); }
    });
  }
  categoryOptions(key: string): PageContentOption[] { return this.options().filter(option => option.sectionKey === key); }
  selectedLabel(): string { return this.options().find(option => option.path === this.selectedPath)?.label || ''; }
  isBlog(): boolean { return this.selectedPath === '/blog'; }
  contentSummary(section: EditorSection): string {
    const text = section.text.trim().replace(/\s+/g, ' ');
    return text.length > 120 ? `${text.slice(0, 117)}...` : text || (section.images.length ? 'Image content' : 'No content entered');
  }
  activeSection(): EditorSection | null { const index = this.activeIndex(); return index === null ? null : this.sections[index] || null; }
  deleteTarget(): EditorSection | null { const index = this.deleteIndex(); return index === null ? null : this.sections[index] || null; }
  viewContent(index: number): void { this.activeIndex.set(index); this.screen.set('view'); this.error.set(''); this.success.set(''); }
  updateContent(index: number): void { this.captureEditSnapshot(); this.activeIndex.set(index); this.screen.set('edit'); this.error.set(''); this.success.set(''); }
  addContent(): void {
    if (this.sections.length >= 50) return;
    this.captureEditSnapshot();
    if (this.hasPublishedContent()) this.sections.push(this.emptySection());
    this.activeIndex.set(this.sections.length - 1); this.screen.set('edit'); this.error.set(''); this.success.set('');
  }
  updateViewedContent(): void { const index = this.activeIndex(); if (index !== null) this.updateContent(index); }
  showList(): void { this.activeIndex.set(null); this.screen.set('list'); this.error.set(''); }
  cancelEdit(): void {
    if (this.dirty() && !window.confirm('Discard your unsaved content changes?')) return;
    this.restoreEditSnapshot(); this.showList(); this.success.set('');
  }
  private captureEditSnapshot(): void { this.editSnapshot = { title: this.title, sections: this.cloneSections(this.sections) }; }
  private restoreEditSnapshot(): void {
    if (!this.editSnapshot) return;
    this.releasePreviews(); this.title = this.editSnapshot.title; this.sections = this.cloneSections(this.editSnapshot.sections);
    this.editSnapshot = undefined; this.dirty.set(false);
  }
  private cloneSections(sections: EditorSection[]): EditorSection[] {
    return sections.map(section => ({ ...section, images: section.images.map(image => ({ ...image })) }));
  }

  selectPage(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select.value === this.selectedPath) return;
    if (!this.canLeave()) { select.value = this.selectedPath; return; }
    this.selectedPath = select.value; this.loadSelected();
  }
  reload(): void { if (this.canLeave()) this.loadSelected(); }
  private loadSelected(): void {
    this.loadSubscription?.unsubscribe(); this.releasePreviews(); this.sections = []; this.title = '';
    this.screen.set('list'); this.activeIndex.set(null); this.deleteIndex.set(null); this.editSnapshot = undefined;
    this.dirty.set(false); this.error.set(''); this.success.set(''); this.loaded.set(false);
    if (!this.selectedPath) { this.loading.set(false); return; }
    this.loading.set(true);
    this.loadSubscription = this.service.editor(this.selectedPath).subscribe({
      next: editor => { this.applyEditor(editor); this.loading.set(false); },
      error: () => { this.error.set('This page could not be loaded. Retry to edit its content.'); this.loading.set(false); }
    });
  }
  private applyEditor(editor: PageContentEditor): void {
    this.releasePreviews(); this.revisionToken = editor.revisionToken;
    this.hasPublishedContent.set(!!editor.content);
    this.title = editor.content?.title || this.selectedLabel();
    this.sections = editor.content?.sections.map(section => ({ key: this.nextKey++, heading: section.heading || '', text: section.text,
      publishedOn: section.publishedOn || (this.isBlog() ? this.today() : ''),
      images: section.images.map(image => ({ key: this.nextKey++, ...image, preview: this.service.imageUrl(image.mediaId) })) })) || [this.emptySection()];
    this.dirty.set(false); this.loaded.set(true); this.screen.set('list'); this.activeIndex.set(null); this.editSnapshot = undefined;
  }
  private today(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  private emptySection(): EditorSection { return { key: this.nextKey++, heading: '', text: '', images: [], publishedOn: this.isBlog() ? this.today() : '' }; }
  changed(): void { this.dirty.set(true); this.success.set(''); }
  requestDelete(index: number, trigger?: Event): void {
    if (this.busy()) return;
    this.deleteReturnFocus = (trigger?.currentTarget as HTMLElement | null) || document.activeElement as HTMLElement;
    this.deleteIndex.set(index); this.error.set(''); this.success.set('');
    window.setTimeout(() => document.getElementById('cancel-content-delete')?.focus());
  }
  closeDeleteDialog(restoreFocus = true): void {
    this.deleteIndex.set(null);
    if (restoreFocus) window.setTimeout(() => this.deleteReturnFocus?.focus());
  }
  async confirmDelete(): Promise<void> {
    const index = this.deleteIndex();
    if (index === null || this.busy()) return;
    this.closeDeleteDialog(false); this.error.set(''); this.success.set(''); this.progress.set('Deleting content...');
    try {
      if (this.sections.length === 1) {
        this.busy.set(true);
        const result = await firstValueFrom(this.service.delete(this.selectedPath, this.revisionToken));
        if (!this.destroyed) { this.applyEditor(result); this.success.set('Content deleted. The original page layout is now live.'); }
        return;
      }
      const original = this.cloneSections(this.sections);
      this.sections[index].images.forEach(image => this.releaseImage(image)); this.sections.splice(index, 1); this.dirty.set(true);
      const saved = await this.save();
      if (!saved && !this.destroyed) { this.releasePreviews(); this.sections = original; this.dirty.set(false); }
      else if (!this.destroyed) this.success.set('Content deleted successfully.');
    } catch (error: any) {
      if (!this.destroyed) this.error.set(error?.status === 409
        ? 'This page was changed by another editor. Reload the saved content before deleting it.'
        : typeof error?.error === 'string' ? error.error : 'The content could not be deleted. Try again.');
    } finally { this.busy.set(false); this.progress.set(''); }
  }
  async moveContent(index: number, offset: number): Promise<void> {
    const next = index + offset; if (this.busy() || next < 0 || next >= this.sections.length) return;
    [this.sections[index], this.sections[next]] = [this.sections[next], this.sections[index]]; this.dirty.set(true);
    const saved = await this.save();
    if (!saved && !this.destroyed) { [this.sections[index], this.sections[next]] = [this.sections[next], this.sections[index]]; this.dirty.set(false); }
    else if (!this.destroyed) this.success.set('Content order updated.');
  }
  move<T>(items: T[], index: number, offset: number): void {
    const next = index + offset; if (next < 0 || next >= items.length) return;
    [items[index], items[next]] = [items[next], items[index]]; this.changed();
  }
  addImages(section: EditorSection, event: Event): void {
    const input = event.target as HTMLInputElement; const files = Array.from(input.files || []); input.value = '';
    if (!files.length) return;
    if (section.images.length + files.length > 100) { this.error.set('A section can contain up to 100 images.'); return; }
    const invalid = files.find(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024);
    if (invalid) { this.error.set(`${invalid.name}: choose a JPEG, PNG, or WebP image no larger than 5 MB.`); return; }
    for (const file of files) section.images.push({ key: this.nextKey++, file, altText: '', preview: URL.createObjectURL(file) });
    this.error.set(''); this.changed();
  }
  removeImage(section: EditorSection, index: number): void { this.releaseImage(section.images[index]); section.images.splice(index, 1); this.changed(); }
  private releaseImage(image: EditorImage): void { if (image.preview.startsWith('blob:')) URL.revokeObjectURL(image.preview); }
  private releasePreviews(): void { this.sections.forEach(section => section.images.forEach(image => this.releaseImage(image))); }

  async save(): Promise<boolean> {
    if (this.busy() || !this.loaded()) return false;
    this.error.set(''); this.success.set('');
    if (!this.title.trim() || this.title.length > 180) { this.error.set('Enter a page title of up to 180 characters.'); return false; }
    if (!this.sections.some(section => section.text.trim())) { this.error.set('Add at least one section containing text.'); return false; }
    if (this.sections.some(section => !section.text.trim() && !section.images.length)) { this.error.set('Each section needs text or an image.'); return false; }
    if (this.isBlog() && this.sections.some(section => !/^\d{4}-\d{2}-\d{2}$/.test(section.publishedOn))) { this.error.set('Choose a publish or upload date for every Blog content item.'); return false; }
    if (this.sections.some(section => section.images.some(image => image.altText.length > 300))) { this.error.set('Alternative text can contain up to 300 characters.'); return false; }
    this.busy.set(true); this.uploaded.set(0);
    const pending = this.sections.flatMap(section => section.images).filter(image => !image.mediaId && image.file);
    this.uploadTotal.set(pending.length);
    try {
      for (const [index, image] of pending.entries()) {
        this.progress.set(`Uploading image ${index + 1} of ${pending.length}…`);
        const file = image.file!;
        const base64Data = await this.readFile(file);
        if (this.destroyed) return false;
        const uploaded = await firstValueFrom(this.api.uploadCmsMedia({ fileName: file.name, contentType: file.type, base64Data, altText: image.altText.trim() }));
        image.mediaId = uploaded.cmsMediaAssetId; this.uploaded.set(index + 1);
        if (this.destroyed) return false;
      }
      this.progress.set('Saving page…');
      const content: PageContentDocument = { title: this.title.trim(), sections: this.sections.map(section => ({ heading: section.heading.trim(), text: section.text.trim(),
        images: section.images.map(image => ({ mediaId: image.mediaId!, altText: image.altText.trim() })), publishedOn: this.isBlog() ? section.publishedOn : null })) };
      const result = await firstValueFrom(this.service.save({ path: this.selectedPath, revisionToken: this.revisionToken, content }));
      if (!this.destroyed) { this.applyEditor(result); this.success.set('Saved. Your content is now live on the selected page.'); }
      return !this.destroyed;
    } catch (error: any) {
      if (!this.destroyed) this.error.set(error?.status === 409 ? 'This page was changed by another editor. Your changes are kept here. Copy anything you need, then reload the saved content before editing again.' : typeof error?.error === 'string' ? error.error : 'The page could not be saved. Your changes are kept here. Try Save again.');
      return false;
    } finally { this.busy.set(false); this.progress.set(''); }
  }
  private readFile(file: File): Promise<string> {
    return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(reader.error); reader.readAsDataURL(file); });
  }
  canLeave(): boolean {
    if (this.busy()) { this.error.set('Please wait for the current save to finish.'); return false; }
    return !this.dirty() || window.confirm('Discard your unsaved page content changes?');
  }
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void { if (this.dirty() || this.busy()) { event.preventDefault(); event.returnValue = ''; } }
  @HostListener('document:keydown', ['$event'])
  dialogKeydown(event: KeyboardEvent): void {
    if (this.deleteIndex() === null) return;
    if (event.key === 'Escape') { event.preventDefault(); this.closeDeleteDialog(); return; }
    if (event.key !== 'Tab') return;
    const buttons = Array.from(document.querySelectorAll<HTMLElement>('.delete-dialog button:not([disabled])'));
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey ? (current <= 0 ? buttons.length - 1 : current - 1) : (current >= buttons.length - 1 ? 0 : current + 1);
    event.preventDefault(); buttons[next].focus();
  }
  ngOnDestroy(): void { this.destroyed = true; this.loadSubscription?.unsubscribe(); this.optionsSubscription?.unsubscribe(); this.releasePreviews(); }
}
