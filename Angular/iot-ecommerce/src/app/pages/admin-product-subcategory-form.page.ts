import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ProductCategory, ProductSubcategory } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-product-subcategory-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="form-shell">
      <div class="form-head">
        <h2>{{ isEdit() ? 'Edit Subcategory' : 'Add Subcategory' }}</h2>
        <button type="button" class="link-btn" (click)="goBack()">Back to Subcategories</button>
      </div>

      <div class="form-grid">
        <label class="field">
          <span>Subcategory Title</span>
          <input [(ngModel)]="title" placeholder="Enter subcategory title" />
        </label>

        <label class="field">
          <span>Category</span>
          <select [(ngModel)]="productCategoryId">
            <option [ngValue]="0">Select category</option>
            @for (category of categories(); track category.productCategoryId) {
              <option [ngValue]="category.productCategoryId">{{ category.title }}</option>
            }
          </select>
        </label>

        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isActive" />
          <span>Active</span>
        </label>
      </div>

      <div class="form-actions">
        <button type="button" class="primary" (click)="saveSubcategory()" [disabled]="saving()">
          {{ saving() ? 'Saving...' : (isEdit() ? 'Update Subcategory' : 'Add Subcategory') }}
        </button>
      </div>
    </section>
  `,
  styles: `
    .form-shell {
      padding: 1.6rem;
      background: #fff;
      border-radius: 1rem;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      margin: 1.2rem;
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
      grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
      gap: 1rem;
    }
    .field {
      display: grid;
      gap: .4rem;
      font-weight: 600;
      color: #1f3d4d;
    }
    .field input,
    .field select {
      border: 1px solid #bcd1da;
      border-radius: .6rem;
      padding: .6rem .7rem;
      font-size: .95rem;
      background: #fff;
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
export class AdminProductSubcategoryFormPageComponent implements OnInit {
  readonly isEdit = signal(false);
  readonly saving = signal(false);
  readonly categories = signal<ProductCategory[]>([]);
  private subcategoryId: number | null = null;

  title = '';
  productCategoryId = 0;
  isActive = true;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    this.loadCategories();

    const idRaw = this.route.snapshot.paramMap.get('id');
    if (!idRaw) {
      this.isEdit.set(false);
      return;
    }

    const parsedId = Number(idRaw);
    if (!Number.isFinite(parsedId) || parsedId <= 0) {
      this.toast.show('Invalid subcategory id.');
      this.goBack();
      return;
    }

    this.subcategoryId = parsedId;
    this.isEdit.set(true);
    this.loadSubcategory(parsedId);
  }

  goBack(): void {
    void this.router.navigate(['/admin'], { queryParams: { tab: 'product-subcategories' } });
  }

  saveSubcategory(): void {
    const title = this.title.trim();
    if (!title) {
      this.toast.show('Subcategory title is required.');
      return;
    }
    if (!this.productCategoryId) {
      this.toast.show('Category is required for subcategory.');
      return;
    }

    const payload = {
      title,
      productCategoryId: this.productCategoryId,
      isActive: this.isActive
    };

    this.saving.set(true);
    const request$ = this.isEdit() && this.subcategoryId
      ? this.api.updateProductSubcategory(this.subcategoryId, payload)
      : this.api.createProductSubcategory(payload);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show(this.isEdit() ? 'Subcategory updated.' : 'Subcategory added.');
        this.goBack();
      },
      error: (err) => {
        this.saving.set(false);
        const msg = err?.error ?? 'Unable to save subcategory.';
        this.toast.show(typeof msg === 'string' ? msg : 'Unable to save subcategory.');
      }
    });
  }

  private loadCategories(): void {
    this.api.getProductCategories(true).subscribe({
      next: (data) => this.categories.set([...data].sort((a, b) => a.title.localeCompare(b.title))),
      error: () => this.toast.show('Unable to load categories.')
    });
  }

  private loadSubcategory(id: number): void {
    this.api.getProductSubcategories(undefined, true).subscribe({
      next: (data) => {
        const subcategory = data.find((item) => item.productSubcategoryId === id);
        if (!subcategory) {
          this.toast.show('Subcategory not found.');
          this.goBack();
          return;
        }
        this.hydrateForm(subcategory);
      },
      error: () => {
        this.toast.show('Unable to load subcategory.');
        this.goBack();
      }
    });
  }

  private hydrateForm(subcategory: ProductSubcategory): void {
    this.title = subcategory.title;
    this.productCategoryId = subcategory.productCategoryId;
    this.isActive = subcategory.isActive !== false;
  }
}
