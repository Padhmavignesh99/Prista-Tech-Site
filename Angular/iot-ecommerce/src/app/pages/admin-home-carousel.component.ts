import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { HomeCarouselSlide, HomeCarouselSlideUpsert, Product } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-home-carousel',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="carousel-admin">
      <header class="page-head">
        <div>
          <p>Homepage media</p>
          <h2>Home Carousel</h2>
          <span>Upload image or video advertisements and connect every slide to a product or software details page.</span>
        </div>
        <button type="button" class="primary" (click)="startCreate()">+ Add slide</button>
      </header>

      @if (loading()) {
        <div class="empty-state">Loading carousel slides…</div>
      } @else if (slides().length === 0) {
        <div class="empty-state">
          <span class="material-symbols-outlined" aria-hidden="true">view_carousel</span>
          <h3>No carousel slides yet</h3>
          <p>Add the first homepage image or video advertisement.</p>
          <button type="button" class="primary" (click)="startCreate()">Add first slide</button>
        </div>
      } @else {
        <div class="slide-list">
          @for (slide of slides(); track slide.homeCarouselSlideId; let index = $index) {
            <article class="slide-card" [class.inactive]="!slide.isActive">
              <div class="preview">
                @if (isVideo(slide.mediaContentType)) {
                  <video [src]="slide.mediaUrl" muted preload="metadata"></video>
                  <span class="media-badge">Video</span>
                } @else {
                  <img [src]="slide.mediaUrl" [alt]="slide.title" />
                  <span class="media-badge">Image</span>
                }
              </div>
              <div class="slide-copy">
                <div class="slide-title-row">
                  <div><small>Slide {{ index + 1 }}</small><h3>{{ slide.title }}</h3></div>
                  <span class="status" [class.off]="!slide.isActive">{{ slide.isActive ? 'Active' : 'Hidden' }}</span>
                </div>
                @if (slide.subtitle) { <p>{{ slide.subtitle }}</p> }
                <div class="destination"><span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span>{{ slide.isSoftware ? 'Software' : 'Product' }} · {{ slide.productTitle }}</div>
                <div class="duration-summary"><span class="material-symbols-outlined" aria-hidden="true">timer</span>Displays for {{ slide.displayDurationValue }} {{ slide.displayDurationUnit }}</div>
                <div class="actions">
                  <button type="button" (click)="move(index, -1)" [disabled]="index === 0" aria-label="Move slide earlier">↑</button>
                  <button type="button" (click)="move(index, 1)" [disabled]="index === slides().length - 1" aria-label="Move slide later">↓</button>
                  <button type="button" (click)="edit(slide)">Edit</button>
                  <button type="button" class="danger" (click)="remove(slide)">Delete</button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </section>

    @if (editorOpen()) {
      <div class="dialog-backdrop" (click)="closeEditor()">
        <form class="editor" (click)="$event.stopPropagation()" (ngSubmit)="save()">
          <header><div><p>Carousel slide</p><h2>{{ editingId ? 'Edit advertisement' : 'Add advertisement' }}</h2></div><button type="button" class="close" (click)="closeEditor()" aria-label="Close">×</button></header>
          <div class="editor-grid">
            <div class="fields">
              <label>Headline <input name="title" [(ngModel)]="draft.title" maxlength="180" required placeholder="A clear campaign headline" /></label>
              <label>Supporting text <textarea name="subtitle" [(ngModel)]="draft.subtitle" maxlength="500" rows="3" placeholder="Optional short description"></textarea></label>
              <label>Button label <input name="buttonLabel" [(ngModel)]="draft.buttonLabel" maxlength="60" placeholder="View details" /></label>
              <label>Destination
                <select name="productId" [(ngModel)]="draft.productId" required>
                  <option [ngValue]="0" disabled>Select a product or software item</option>
                  <optgroup label="Products">
                    @for (product of hardwareProducts(); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}{{ product.isActive === false ? ' (inactive)' : '' }}</option> }
                  </optgroup>
                  <optgroup label="Software">
                    @for (product of softwareProducts(); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}{{ product.isActive === false ? ' (inactive)' : '' }}</option> }
                  </optgroup>
                </select>
              </label>
              <fieldset class="duration-fieldset">
                <legend>Advertisement display time</legend>
                <div class="duration-controls">
                  <label>Duration
                    <input type="number" name="displayDurationValue" [(ngModel)]="draft.displayDurationValue" min="1" [max]="draft.displayDurationUnit === 'minutes' ? 60 : 3600" required />
                  </label>
                  <label>Unit
                    <select name="displayDurationUnit" [(ngModel)]="draft.displayDurationUnit" (change)="normalizeDuration()">
                      <option value="seconds">Seconds</option>
                      <option value="minutes">Minutes</option>
                    </select>
                  </label>
                </div>
                <small>Example: choose 5 seconds or 1 minute before moving to the next advertisement.</small>
              </fieldset>
              <label class="toggle"><input type="checkbox" name="isActive" [(ngModel)]="draft.isActive" /><span>Show this slide on the homepage</span></label>
            </div>
            <div class="upload-panel">
              <div class="media-preview">
                @if (previewUrl()) {
                  @if (isVideo(previewContentType())) { <video [src]="previewUrl()" muted controls playsinline></video> }
                  @else { <img [src]="previewUrl()" alt="Selected carousel media preview" /> }
                } @else {
                  <span class="material-symbols-outlined" aria-hidden="true">add_photo_alternate</span><p>Preview appears here</p>
                }
              </div>
              <label class="file-picker"><span>{{ editingId ? 'Replace media' : 'Choose image or video' }}</span><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" (change)="selectFile($event)" /></label>
              <small>Images: JPEG, PNG, WebP up to 8 MB. Videos: MP4 or WebM up to 25 MB.</small>
            </div>
          </div>
          @if (errorMessage()) { <p class="error" role="alert">{{ errorMessage() }}</p> }
          <footer><button type="button" (click)="closeEditor()">Cancel</button><button type="submit" class="primary" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save slide' }}</button></footer>
        </form>
      </div>
    }
  `,
  styles: `
    :host { display:block; color:#142f39; }
    .carousel-admin {
      box-sizing:border-box;
      margin:1.25rem;
      padding:1.4rem clamp(1rem,2.5vw,2rem) 2rem;
      border:1px solid rgba(121,151,163,.2);
      border-radius:1.15rem;
      background:#fff;
      box-shadow:0 14px 38px rgba(28,70,85,.14);
    }
    .page-head { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; margin-bottom:1.2rem; }
    .page-head p,.editor header p { margin:0 0 .25rem; color:#0d7288; text-transform:uppercase; letter-spacing:.1em; font-size:.75rem; font-weight:800; }
    h2,h3,p { margin-top:0; } .page-head h2,.editor h2 { margin:.05rem 0 .35rem; font-size:clamp(1.5rem,3vw,2.15rem); }
    .page-head span { color:#617985; max-width:720px; display:block; }
    button { border:1px solid #c9d7dc; background:#fff; color:#173945; border-radius:.65rem; padding:.65rem .9rem; font-weight:750; cursor:pointer; }
    button:disabled { opacity:.4; cursor:not-allowed; } button.primary { color:#fff; background:#0d7288; border-color:#0d7288; }
    .empty-state { min-height:320px; display:grid; place-items:center; align-content:center; text-align:center; border:1px dashed #b8ccd3; border-radius:1rem; background:#f8fbfc; padding:2rem; }
    .empty-state .material-symbols-outlined { font-size:3rem; color:#0d7288; } .empty-state h3 { margin:.5rem 0 .15rem; } .empty-state p { color:#6a8089; }
    .slide-list { display:grid; gap:1rem; }
    .slide-card { display:grid; grid-template-columns:minmax(260px,36%) 1fr; background:#fff; border:1px solid #d7e2e6; border-radius:1rem; overflow:hidden; box-shadow:0 8px 24px rgba(22,66,82,.08); }
    .slide-card.inactive { opacity:.72; } .preview { position:relative; min-height:190px; background:#0b1d24; }
    .preview img,.preview video { width:100%; height:100%; min-height:190px; object-fit:cover; display:block; }
    .media-badge { position:absolute; top:.7rem; left:.7rem; background:rgba(3,18,24,.78); color:#fff; padding:.32rem .6rem; border-radius:999px; font-size:.72rem; font-weight:800; }
    .slide-copy { padding:1rem 1.1rem; display:flex; flex-direction:column; }
    .slide-title-row { display:flex; align-items:flex-start; justify-content:space-between; gap:1rem; } .slide-title-row small { color:#79909a; } .slide-title-row h3 { margin:.15rem 0 .5rem; }
    .slide-copy p { color:#607984; line-height:1.5; margin-bottom:.7rem; }
    .status { padding:.3rem .55rem; border-radius:999px; background:#dff7e8; color:#17693a; font-size:.72rem; font-weight:850; } .status.off { background:#eef1f2; color:#65757b; }
    .destination { display:flex; align-items:center; gap:.35rem; color:#0d7288; font-weight:750; font-size:.88rem; } .destination .material-symbols-outlined { font-size:1rem; }
    .duration-summary { display:flex; align-items:center; gap:.35rem; margin-top:.45rem; color:#59737d; font-weight:700; font-size:.84rem; } .duration-summary .material-symbols-outlined { font-size:1rem; color:#0d7288; }
    .actions { display:flex; gap:.45rem; margin-top:auto; padding-top:1rem; flex-wrap:wrap; } .actions .danger { color:#a42323; border-color:#edc4c4; }
    .dialog-backdrop { position:fixed; inset:0; z-index:1000; background:rgba(4,19,25,.68); display:grid; place-items:center; padding:1rem; }
    .editor {
      position:relative;
      isolation:isolate;
      width:min(940px,96vw);
      max-height:94vh;
      overflow:auto;
      border:1px solid rgba(121,151,163,.22);
      border-radius:1.15rem;
      background:#fff !important;
      box-shadow:0 28px 80px rgba(0,0,0,.34);
    }
    .editor header,.editor footer { display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1rem 1.2rem; border-bottom:1px solid #e1eaed; } .editor footer { justify-content:flex-end; border:0; border-top:1px solid #e1eaed; }
    .editor h2 { font-size:1.45rem; margin:0; } .close { font-size:1.5rem; line-height:1; padding:.4rem .65rem; }
    .editor-grid { display:grid; grid-template-columns:1.05fr .95fr; gap:1.2rem; padding:1.2rem; }
    .fields { display:grid; gap:.85rem; } label { display:grid; gap:.35rem; color:#34515c; font-size:.85rem; font-weight:750; }
    input,textarea,select { width:100%; box-sizing:border-box; border:1px solid #c8d7dc; border-radius:.65rem; padding:.72rem .8rem; font:inherit; color:#163641; background:#fff; } textarea { resize:vertical; }
    .toggle { display:flex; align-items:center; gap:.55rem; } .toggle input { width:1.1rem; height:1.1rem; }
    .duration-fieldset { margin:0; padding:.8rem; border:1px solid #d4e0e4; border-radius:.75rem; }
    .duration-fieldset legend { padding:0 .35rem; color:#34515c; font-size:.85rem; font-weight:800; }
    .duration-controls { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:.7rem; }
    .duration-fieldset small { display:block; margin-top:.55rem; color:#71868e; font-weight:500; line-height:1.4; }
    .upload-panel { display:flex; flex-direction:column; gap:.7rem; } .media-preview { aspect-ratio:16/9; border:1px dashed #abc3cc; border-radius:.85rem; overflow:hidden; background:#eef5f7; display:grid; place-items:center; align-content:center; color:#68808a; }
    .media-preview img,.media-preview video { width:100%; height:100%; object-fit:cover; } .media-preview .material-symbols-outlined { font-size:2.7rem; color:#0d7288; } .media-preview p { margin:.25rem 0 0; }
    .file-picker { display:block; text-align:center; border:1px solid #0d7288; color:#0d7288; border-radius:.65rem; padding:.7rem; cursor:pointer; } .file-picker input { display:none; } .upload-panel small { color:#71868e; line-height:1.45; }
    .error { margin:0 1.2rem; padding:.7rem .8rem; border-radius:.6rem; color:#8f1f1f; background:#fff0f0; }
    @media(max-width:760px){ .carousel-admin{margin:.75rem;border-radius:.9rem}.page-head{align-items:stretch;flex-direction:column}.slide-card{grid-template-columns:1fr}.editor-grid{grid-template-columns:1fr}.preview,.preview img,.preview video{min-height:160px} }
  `
})
export class AdminHomeCarouselComponent implements OnInit {
  readonly slides = signal<HomeCarouselSlide[]>([]);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editorOpen = signal(false);
  readonly previewUrl = signal('');
  readonly previewContentType = signal('');
  readonly errorMessage = signal('');
  readonly hardwareProducts = () => this.products().filter((product) => !product.isApp);
  readonly softwareProducts = () => this.products().filter((product) => product.isApp);

  editingId: number | null = null;
  draft: HomeCarouselSlideUpsert = this.emptyDraft();

  constructor(
    private readonly api: ApiService,
    private readonly confirmDialog: ConfirmDialogService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    this.load();
    this.api.getProducts(true).subscribe({
      next: (products) => this.products.set([...products].sort((a, b) => a.title.localeCompare(b.title))),
      error: () => this.toast.show('Unable to load product and software destinations.')
    });
  }

  load(): void {
    this.loading.set(true);
    this.api.getHomeCarouselSlides(true).subscribe({
      next: (slides) => { this.slides.set(slides); this.loading.set(false); },
      error: () => { this.loading.set(false); this.toast.show('Unable to load homepage carousel slides.'); }
    });
  }

  startCreate(): void {
    this.editingId = null;
    this.draft = this.emptyDraft();
    this.previewUrl.set('');
    this.previewContentType.set('');
    this.errorMessage.set('');
    this.editorOpen.set(true);
  }

  edit(slide: HomeCarouselSlide): void {
    this.editingId = slide.homeCarouselSlideId;
    this.draft = {
      title: slide.title,
      subtitle: slide.subtitle,
      buttonLabel: slide.buttonLabel,
      productId: slide.productId,
      sortOrder: slide.sortOrder,
      isActive: slide.isActive,
      displayDurationValue: Number(slide.displayDurationValue) > 0 ? Number(slide.displayDurationValue) : 5,
      displayDurationUnit: slide.displayDurationUnit === 'minutes' ? 'minutes' : 'seconds'
    };
    this.previewUrl.set(slide.mediaUrl);
    this.previewContentType.set(slide.mediaContentType);
    this.errorMessage.set('');
    this.editorOpen.set(true);
  }

  closeEditor(): void { if (!this.saving()) this.editorOpen.set(false); }
  isVideo(contentType: string): boolean { return contentType.startsWith('video/'); }

  normalizeDuration(): void {
    const maximum = this.draft.displayDurationUnit === 'minutes' ? 60 : 3600;
    this.draft.displayDurationValue = Math.max(1, Math.min(maximum, Number(this.draft.displayDurationValue) || 1));
  }

  selectFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];
    const max = file.type.startsWith('video/') ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
    if (!allowed.includes(file.type) || file.size > max) {
      this.errorMessage.set(`Choose a supported ${file.type.startsWith('video/') ? 'video up to 25 MB' : 'image up to 8 MB'}.`);
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      this.draft = { ...this.draft, mediaFileName: file.name, mediaContentType: file.type, mediaBase64: dataUrl };
      this.previewUrl.set(dataUrl);
      this.previewContentType.set(file.type);
      this.errorMessage.set('');
    };
    reader.onerror = () => this.errorMessage.set('Unable to read the selected file.');
    reader.readAsDataURL(file);
  }

  save(): void {
    this.normalizeDuration();
    if (!this.draft.title.trim() || !this.draft.productId || !this.draft.displayDurationValue || (!this.editingId && !this.draft.mediaBase64)) {
      this.errorMessage.set('Headline, destination, display time, and media are required.');
      return;
    }
    this.saving.set(true);
    this.errorMessage.set('');
    const request = this.editingId
      ? this.api.updateHomeCarouselSlide(this.editingId, this.draft)
      : this.api.createHomeCarouselSlide(this.draft);
    request.subscribe({
      next: () => { this.saving.set(false); this.editorOpen.set(false); this.toast.show(this.editingId ? 'Carousel slide updated.' : 'Carousel slide added.'); this.load(); },
      error: (error) => { this.saving.set(false); this.errorMessage.set(typeof error?.error === 'string' ? error.error : 'Unable to save the carousel slide.'); }
    });
  }

  async remove(slide: HomeCarouselSlide): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({ title: 'Delete carousel slide?', message: `Delete “${slide.title}” from the homepage carousel?`, confirmText: 'Delete', destructive: true });
    if (!confirmed) return;
    this.api.deleteHomeCarouselSlide(slide.homeCarouselSlideId).subscribe({ next: () => { this.toast.show('Carousel slide deleted.'); this.load(); }, error: () => this.toast.show('Unable to delete the carousel slide.') });
  }

  move(index: number, offset: -1 | 1): void {
    const target = index + offset;
    const items = [...this.slides()];
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    this.slides.set(items);
    this.api.reorderHomeCarouselSlides(items.map((item) => item.homeCarouselSlideId)).subscribe({
      next: () => this.slides.update((current) => current.map((item, position) => ({ ...item, sortOrder: position + 1 }))),
      error: () => { this.toast.show('Unable to reorder carousel slides.'); this.load(); }
    });
  }

  private emptyDraft(): HomeCarouselSlideUpsert {
    return { title: '', subtitle: '', buttonLabel: 'View details', productId: 0, sortOrder: this.slides().length + 1, isActive: true, displayDurationValue: 5, displayDurationUnit: 'seconds' };
  }
}
