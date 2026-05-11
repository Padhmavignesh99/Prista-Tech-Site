import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ProductCategory } from '../core/models';
import { ToastService } from '../core/toast.service';
import { toImageDataUrl } from '../core/image-data-url';

@Component({
  selector: 'app-admin-product-category-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="form-shell">
      <div class="form-head">
        <h2>{{ isEdit() ? 'Edit Product Category' : 'Add Product Category' }}</h2>
        <button type="button" class="link-btn" (click)="goBack()">Back to Categories</button>
      </div>

      <div class="form-grid">
        <label class="field">
          <span>Category Title</span>
          <input [(ngModel)]="title" placeholder="Enter category title" />
        </label>

        <label class="field">
          <span>Category Type</span>
          <select [(ngModel)]="categoryType" [disabled]="isSoftwareCategoryTitle()">
            <option value="Product">Product</option>
            <option value="Software">Software</option>
          </select>
        </label>

        <label class="field">
          <span>Subcategory ID (optional)</span>
          <input type="number" [(ngModel)]="subcategoryId" placeholder="Enter subcategory id" />
        </label>

        <label class="field">
          <span>Category Image</span>
          <input type="file" accept="image/*" (change)="onImageChange($event)" />
          @if (imageDataUrl) {
            <img class="preview-image" [src]="imageDataUrl" alt="Category preview" />
          }
        </label>

        <label class="field span-2">
          <span>What We Offer</span>
          <textarea [(ngModel)]="whatWeOffer" placeholder="Describe what we offer for this category"></textarea>
        </label>

        @if (isProductType()) {
          <label class="field">
            <span>Watch Video Links (one per line)</span>
            <div class="link-row">
              <input [(ngModel)]="watchVideoLinkInput" placeholder="Paste link and click Add" />
              <button type="button" class="ghost" (click)="addLink('watchVideo')">Add Link</button>
            </div>
            @if (linkItems('watchVideo').length > 0) {
              <div class="link-list">
                @for (link of linkItems('watchVideo'); track link; let i = $index) {
                  <div class="link-item">
                    <span class="link-text">{{ link }}</span>
                    <button type="button" class="ghost danger" (click)="removeLink('watchVideo', i)">Remove</button>
                  </div>
                }
              </div>
            }
          </label>
        }

        @if (isProductType()) {
          <label class="field">
            <span>Download Brochure Links (one per line)</span>
            <div class="link-row">
              <input [(ngModel)]="downloadLinkInput" placeholder="Paste link and click Add" />
              <button type="button" class="ghost" (click)="addLink('download')">Add Link</button>
            </div>
            @if (linkItems('download').length > 0) {
              <div class="link-list">
                @for (link of linkItems('download'); track link; let i = $index) {
                  <div class="link-item">
                    <span class="link-text">{{ link }}</span>
                    <button type="button" class="ghost danger" (click)="removeLink('download', i)">Remove</button>
                  </div>
                }
              </div>
            }
          </label>
        }

        @if (isSoftwareType()) {
          <label class="field">
            <span>Software EXE Links (one per line)</span>
            <textarea [(ngModel)]="softwareFilesText" placeholder="https://.../setup.exe"></textarea>
            <div class="link-row">
              <input [(ngModel)]="softwareLinkInput" placeholder="Paste link and click Add" />
              <button type="button" class="ghost" (click)="addLink('software')">Add Link</button>
            </div>
            @if (linkItems('software').length > 0) {
              <div class="link-list">
                @for (link of linkItems('software'); track link; let i = $index) {
                  <div class="link-item">
                    <span class="link-text">{{ link }}</span>
                    <button type="button" class="ghost danger" (click)="removeLink('software', i)">Remove</button>
                  </div>
                }
              </div>
            }
          </label>
        }

        @if (isProductType()) {
          <label class="field">
            <span>Tools (one per line)</span>
            <textarea [(ngModel)]="toolsText" placeholder="Tool name or link"></textarea>
          </label>
        }

        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isActive" />
          <span>Active</span>
        </label>
      </div>

      <div class="form-actions">
        <button type="button" class="secondary" (click)="goBack()" [disabled]="saving()">Cancel</button>
        <button type="button" class="primary" (click)="saveCategory()" [disabled]="saving()">
          {{ saving() ? 'Saving...' : (isEdit() ? 'Update Category' : 'Add Category') }}
        </button>
      </div>
    </section>
  `,
  styles: `
    .form-shell {
      padding: 1.6rem;
      background: #fff;
      border-radius: 0;
      box-shadow: none;
      margin: 0;
      width: 100%;
      min-height: 100vh;
      box-sizing: border-box;
    }
    .form-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1rem;
      width: 100%;
    }
    .span-2 {
      grid-column: auto;
    }
    .field {
      display: grid;
      gap: .4rem;
      font-weight: 600;
      color: #1f3d4d;
    }
    .field input,
    .field select,
    .field textarea {
      border: 1px solid #bcd1da;
      border-radius: .6rem;
      padding: .6rem .7rem;
      font-size: .95rem;
      background: #fff;
    }
    .field textarea {
      min-height: 90px;
      resize: vertical;
    }
    .link-row {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: .5rem;
      align-items: center;
    }
    .link-row input {
      border: 1px solid #bcd1da;
      border-radius: .6rem;
      padding: .55rem .7rem;
      font-size: .9rem;
      background: #fff;
    }
    .ghost {
      border: 1px solid #c7d9e1;
      background: #f6fbfd;
      color: #0f6f83;
      padding: .5rem .9rem;
      border-radius: .6rem;
      font-weight: 600;
      cursor: pointer;
    }
    .ghost.danger {
      color: #b3261e;
      border-color: #f0c9c6;
      background: #fff5f4;
    }
    .link-list {
      display: grid;
      gap: .4rem;
      margin-top: .4rem;
    }
    .link-item {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: .6rem;
      align-items: center;
      padding: .45rem .6rem;
      border: 1px solid #e1edf3;
      border-radius: .6rem;
      background: #f9fdff;
    }
    .link-text {
      font-weight: 500;
      color: #274b5a;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .preview-image {
      width: 180px;
      height: 110px;
      object-fit: cover;
      border-radius: .6rem;
      border: 1px solid #d5e4ec;
      margin-top: .5rem;
    }
    .check-row {
      display: inline-flex;
      align-items: center;
      gap: .5rem;
      font-weight: 600;
      color: #1f3d4d;
    }
    .form-actions {
      margin-top: 1.2rem;
      display: flex;
      justify-content: flex-end;
      gap: .7rem;
      flex-wrap: wrap;
    }
    .secondary {
      background: #fff;
      color: #0f6f83;
      border: 1px solid #0f6f83;
      padding: .65rem 1.2rem;
      border-radius: .6rem;
      font-weight: 700;
      cursor: pointer;
    }
    .secondary:disabled {
      opacity: .6;
      cursor: not-allowed;
    }
    .primary {
      background: #0f6f83;
      color: #fff;
      border: 0;
      padding: .65rem 1.2rem;
      border-radius: .6rem;
      font-weight: 700;
      cursor: pointer;
    }
    .primary:disabled {
      opacity: .6;
      cursor: not-allowed;
    }
    .link-btn {
      border: 0;
      background: transparent;
      color: #0f6f83;
      font-weight: 600;
      cursor: pointer;
    }
  `
})
export class AdminProductCategoryFormPageComponent implements OnInit {
  readonly isEdit = signal(false);
  readonly saving = signal(false);
  private categoryId: number | null = null;

  title = '';
  categoryType = 'Product';
  subcategoryId: number | null = null;
  imageDataUrl = '';
  watchVideoLinksText = '';
  downloadFilesText = '';
  softwareFilesText = '';
  toolsText = '';
  isActive = true;
  whatWeOffer = '';
  watchVideoLinkInput = '';
  downloadLinkInput = '';
  softwareLinkInput = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    this.applyTypeFromQuery();

    const idRaw = this.route.snapshot.paramMap.get('id');
    if (!idRaw) {
      this.isEdit.set(false);
      return;
    }

    const parsedId = Number(idRaw);
    if (!Number.isFinite(parsedId) || parsedId <= 0) {
      this.toast.show('Invalid category id.');
      this.goBack();
      return;
    }

    this.categoryId = parsedId;
    this.isEdit.set(true);
    this.loadCategory(parsedId);
  }

  goBack(): void {
    void this.router.navigate(['/admin'], { queryParams: { tab: 'product-categories' } });
  }

  async onImageChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    if (!input?.files || input.files.length === 0) {
      return;
    }
    const file = input.files[0];
    try {
      this.imageDataUrl = await this.fileToDataUrl(file);
    } catch {
      this.toast.show('Unable to load selected image.');
    }
  }


  saveCategory(): void {
    const title = this.title.trim();
    if (!title) {
      this.toast.show('Category title is required.');
      return;
    }

    const payload = {
      title,
      type: this.isSoftwareCategoryTitle() ? 'Software' : this.categoryType,
      subcategoryId: this.subcategoryId ?? undefined,
      whatWeOffer: this.whatWeOffer.trim() || undefined,
      isActive: this.isActive,
      imageBase64: this.imageDataUrl || undefined,
      watchVideoLinks: this.parseListText(this.watchVideoLinksText),
      downloadFiles: this.parseListText(this.downloadFilesText),
      softwareFiles: this.isSoftwareType() ? this.parseListText(this.softwareFilesText) : [],
      tools: this.isSoftwareType() ? [] : this.parseListText(this.toolsText)
    };

    this.saving.set(true);
    const request$ = this.isEdit() && this.categoryId
      ? this.api.updateProductCategory(this.categoryId, payload)
      : this.api.createProductCategory(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show(this.isEdit() ? 'Category updated.' : 'Category added.');
        this.goBack();
      },
      error: (err) => {
        this.saving.set(false);
        const msg = err?.error ?? 'Unable to save category.';
        this.toast.show(typeof msg === 'string' ? msg : 'Unable to save category.');
      }
    });
  }

  isProductType(): boolean {
    return !this.isSoftwareType();
  }

  isSoftwareType(): boolean {
    return this.categoryType.trim().toLowerCase() === 'software' || this.isSoftwareCategoryTitle();
  }

  private applyTypeFromQuery(): void {
    const typeRaw = (this.route.snapshot.queryParamMap.get('type') || '').trim().toLowerCase();
    this.categoryType = typeRaw === 'software' ? 'Software' : 'Product';
  }

  private loadCategory(id: number): void {
    this.api.getProductCategories(true).subscribe({
      next: (categories) => {
        const category = categories.find((c) => c.productCategoryId === id);
        if (!category) {
          this.toast.show('Category not found.');
          this.goBack();
          return;
        }
        this.hydrateForm(category);
      },
      error: () => {
        this.toast.show('Unable to load category.');
        this.goBack();
      }
    });
  }

  private hydrateForm(category: ProductCategory): void {
    this.title = category.title;
    this.categoryType = (category.type || 'Product').trim().toLowerCase() === 'software' ? 'Software' : 'Product';
    this.subcategoryId = category.subcategoryId ?? null;
    this.imageDataUrl = this.toImageDataUrl(category.imageBase64);
    this.watchVideoLinksText = this.joinList(category.watchVideoLinks);
    this.downloadFilesText = this.joinList(category.downloadFiles);
    this.softwareFilesText = this.joinList(category.softwareFiles);
    this.toolsText = this.joinList(category.tools);
    this.isActive = category.isActive !== false;
    this.whatWeOffer = category.whatWeOffer ?? '';
  }

  addLink(kind: 'watchVideo' | 'download' | 'software'): void {
    const value = kind === 'watchVideo'
      ? this.watchVideoLinkInput.trim()
      : kind === 'download'
        ? this.downloadLinkInput.trim()
        : this.softwareLinkInput.trim();
    if (!value) {
      return;
    }

    if (kind === 'watchVideo') {
      this.watchVideoLinksText = this.appendLink(this.watchVideoLinksText, value);
      this.watchVideoLinkInput = '';
    } else if (kind === 'download') {
      this.downloadFilesText = this.appendLink(this.downloadFilesText, value);
      this.downloadLinkInput = '';
    } else {
      this.softwareFilesText = this.appendLink(this.softwareFilesText, value);
      this.softwareLinkInput = '';
    }
  }

  removeLink(kind: 'watchVideo' | 'download' | 'software', index: number): void {
    const current = this.linkItems(kind);
    if (index < 0 || index >= current.length) {
      return;
    }
    const next = current.filter((_, i) => i !== index).join('\n');
    if (kind === 'watchVideo') {
      this.watchVideoLinksText = next;
    } else if (kind === 'download') {
      this.downloadFilesText = next;
    } else {
      this.softwareFilesText = next;
    }
  }

  private parseListText(value: string): string[] {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  linkItems(kind: 'watchVideo' | 'download' | 'software'): string[] {
    const raw = kind === 'watchVideo'
      ? this.watchVideoLinksText
      : kind === 'download'
        ? this.downloadFilesText
        : this.softwareFilesText;
    return this.parseListText(raw);
  }

  private appendLink(existing: string, value: string): string {
    const trimmed = existing.trim();
    return trimmed ? `${trimmed}\n${value}` : value;
  }

  private joinList(values: string[] | undefined): string {
    return (values ?? []).join('\n');
  }

  private async fileToDataUrl(file: File): Promise<string> {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }


  private toImageDataUrl(base64?: string): string {
    return toImageDataUrl(base64, '');
  }

  isSoftwareCategoryTitle(): boolean {
    const normalized = this.title.trim().toLowerCase();
    return normalized === 'healthcare' || normalized === 'manufacturing';
  }

}
