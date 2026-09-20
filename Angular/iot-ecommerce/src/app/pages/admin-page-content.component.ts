import { Component, HostListener, OnDestroy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { PageContentDocument, PageContentEditor, PageContentOption } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';

interface EditorImage { key: number; mediaId?: number; altText: string; preview: string; file?: File; }
interface EditorSection { key: number; heading: string; text: string; images: EditorImage[]; }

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

  selectPage(event: Event): void {
    const select = event.target as HTMLSelectElement;
    if (select.value === this.selectedPath) return;
    if (!this.canLeave()) { select.value = this.selectedPath; return; }
    this.selectedPath = select.value; this.loadSelected();
  }
  reload(): void { if (this.canLeave()) this.loadSelected(); }
  private loadSelected(): void {
    this.loadSubscription?.unsubscribe(); this.releasePreviews(); this.sections = []; this.title = '';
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
    this.title = editor.content?.title || this.selectedLabel();
    this.sections = editor.content?.sections.map(section => ({ key: this.nextKey++, heading: section.heading || '', text: section.text,
      images: section.images.map(image => ({ key: this.nextKey++, ...image, preview: this.service.imageUrl(image.mediaId) })) })) || [this.emptySection()];
    this.dirty.set(false); this.loaded.set(true);
  }
  private emptySection(): EditorSection { return { key: this.nextKey++, heading: '', text: '', images: [] }; }
  changed(): void { this.dirty.set(true); this.success.set(''); }
  addSection(): void { if (this.sections.length < 50) { this.sections.push(this.emptySection()); this.changed(); } }
  removeSection(index: number): void { this.sections[index].images.forEach(image => this.releaseImage(image)); this.sections.splice(index, 1); this.changed(); }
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

  async save(): Promise<void> {
    if (this.busy() || !this.loaded()) return;
    this.error.set(''); this.success.set('');
    if (!this.title.trim() || this.title.length > 180) { this.error.set('Enter a page title of up to 180 characters.'); return; }
    if (!this.sections.some(section => section.text.trim())) { this.error.set('Add at least one section containing text.'); return; }
    if (this.sections.some(section => !section.text.trim() && !section.images.length)) { this.error.set('Each section needs text or an image.'); return; }
    if (this.sections.some(section => section.images.some(image => !image.altText.trim() || image.altText.length > 300))) { this.error.set('Add descriptive alternative text for every image (up to 300 characters).'); return; }
    this.busy.set(true); this.uploaded.set(0);
    const pending = this.sections.flatMap(section => section.images).filter(image => !image.mediaId && image.file);
    this.uploadTotal.set(pending.length);
    try {
      for (const [index, image] of pending.entries()) {
        this.progress.set(`Uploading image ${index + 1} of ${pending.length}…`);
        const file = image.file!;
        const base64Data = await this.readFile(file);
        if (this.destroyed) return;
        const uploaded = await firstValueFrom(this.api.uploadCmsMedia({ fileName: file.name, contentType: file.type, base64Data, altText: image.altText.trim() }));
        image.mediaId = uploaded.cmsMediaAssetId; this.uploaded.set(index + 1);
        if (this.destroyed) return;
      }
      this.progress.set('Saving page…');
      const content: PageContentDocument = { title: this.title.trim(), sections: this.sections.map(section => ({ heading: section.heading.trim(), text: section.text.trim(),
        images: section.images.map(image => ({ mediaId: image.mediaId!, altText: image.altText.trim() })) })) };
      const result = await firstValueFrom(this.service.save({ path: this.selectedPath, revisionToken: this.revisionToken, content }));
      if (!this.destroyed) { this.applyEditor(result); this.success.set('Saved. Your content is now live on the selected page.'); }
    } catch (error: any) {
      if (!this.destroyed) this.error.set(error?.status === 409 ? 'This page was changed by another editor. Your changes are kept here. Copy anything you need, then reload the saved content before editing again.' : typeof error?.error === 'string' ? error.error : 'The page could not be saved. Your changes are kept here. Try Save again.');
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
  ngOnDestroy(): void { this.destroyed = true; this.loadSubscription?.unsubscribe(); this.optionsSubscription?.unsubscribe(); this.releasePreviews(); }
}
