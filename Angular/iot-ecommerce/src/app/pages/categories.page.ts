import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ProductCategory } from '../core/models';
import { toImageDataUrl } from '../core/image-data-url';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-categories-page',
  standalone: true,
  template: `
    <section class="category-page" [class.software-page]="categoryTypeLabel() === 'Software'">
      <header class="page-head">
        <h2>{{ categoryTypeLabel() }} Category</h2>
      </header>

      @if (categories().length === 0) {
        <p class="empty">No {{ categoryTypeLabel().toLowerCase() }} categories found.</p>
      } @else {
        <div class="category-grid">
          @for (category of categories(); track category.productCategoryId) {
            <article
              class="category-item-card"
              role="button"
              tabindex="0"
              (click)="openCategory(category)"
              (keydown.enter)="openCategory(category)"
              (keydown.space)="openCategory(category); $event.preventDefault()">
              <div class="category-item-image-wrap">
                <img class="category-item-image" [src]="imageSrc(category.imageBase64)" [alt]="category.title" loading="lazy" />
              </div>
              <div class="category-item-content">
                <h3 class="category-item-title">{{ category.title }}</h3>
                <p class="category-item-desc">{{ categorySummary(category) }}</p>
                <button type="button" class="category-item-cta">
                  Explore now <span aria-hidden="true">›</span>
                </button>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .category-page {
      padding: 1.8rem 1.1rem 2rem;
      background: #f3e5ef;
      border-radius: 1rem;
    }
    .page-head {
      margin-bottom: 1.1rem;
      display: flex;
      justify-content: center;
    }
    .page-head h2 {
      margin: 0;
      font-size: 2.2rem;
      color: #7a2f55;
      letter-spacing: .06em;
      text-transform: uppercase;
      font-weight: 900;
      line-height: 1;
    }
    .category-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: .75rem;
      max-width: 820px;
      margin: 0 auto;
    }
    .category-item-card {
      display: grid;
      grid-template-columns: 92px 1fr;
      align-items: center;
      gap: .55rem;
      border-radius: .7rem;
      border: 1px solid #dce5eb;
      background: #ffffff;
      padding: .55rem .65rem;
      box-shadow: 0 10px 24px rgba(15, 37, 48, .16), 0 2px 6px rgba(15, 37, 48, .08) !important;
      cursor: pointer;
      transition: transform 140ms ease, box-shadow 140ms ease;
    }
    .category-item-card:hover {
      transform: translateY(-1px);
      box-shadow: 0 16px 32px rgba(15, 37, 48, .2) !important;
    }
    .category-item-image-wrap {
      height: 76px;
      width: 92px;
      background: transparent;
      border-radius: .45rem;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .category-item-image {
      width: 100%;
      max-width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .category-item-content {
      display: grid;
      gap: .22rem;
      padding: .1rem 0;
    }
    .category-item-title {
      margin: 0;
      font-size: 1.07rem;
      font-weight: 800;
      color: #1f1f1f;
      line-height: 1.2;
    }
    .category-item-desc {
      margin: 0;
      color: #59616d;
      font-size: .78rem;
      line-height: 1.28;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .category-item-cta {
      display: inline-flex;
      align-items: center;
      gap: .22rem;
      width: fit-content;
      border: 0;
      background: transparent;
      color: #202020;
      font-weight: 700;
      font-size: .86rem;
      padding: 0;
      cursor: pointer;
    }
    .category-item-cta:hover {
      text-decoration: underline;
    }
    @media (max-width: 900px) {
      .category-grid {
        max-width: 760px;
      }
    }
    @media (max-width: 767px) {
      :host {
        display: block;
      }
      .category-page {
        padding: 1.05rem .45rem 1.35rem;
        background: #fff;
        border-radius: 0;
      }
      .page-head {
        margin-bottom: 1.2rem;
      }
      .page-head h2 {
        font-size: 1.35rem;
        color: #0b0b0b;
        letter-spacing: .035em;
        line-height: 1.2;
      }
      .category-grid {
        grid-template-columns: 1fr;
        gap: .65rem;
        max-width: none;
      }
      .category-item-card {
        grid-template-columns: 90px minmax(0, 1fr);
        min-height: 102px;
        gap: .9rem;
        padding: .65rem .7rem;
        border: 1px solid #dce5eb;
        border-radius: .65rem;
        box-shadow: 0 10px 24px rgba(15, 37, 48, .16), 0 2px 6px rgba(15, 37, 48, .08) !important;
      }
      .category-item-card:hover {
        transform: none;
        box-shadow: 0 10px 24px rgba(15, 37, 48, .16), 0 2px 6px rgba(15, 37, 48, .08) !important;
      }
      .category-item-image-wrap {
        height: 90px;
        width: 90px;
        border-radius: .3rem;
      }
      .category-item-image {
        object-fit: cover;
      }
      .category-item-content {
        align-content: center;
        gap: .16rem;
        min-width: 0;
        padding: 0;
      }
      .category-item-title {
        font-size: 1rem;
        color: #090909;
        line-height: 1.25;
      }
      .category-item-desc {
        color: #5b3434;
        font-size: .8rem;
        line-height: 1.55;
        -webkit-line-clamp: 2;
      }
      .category-item-cta {
        color: #d00000 !important;
        font-size: .82rem;
        line-height: 1.4;
        padding: 0 !important;
        width: auto !important;
        min-height: 0;
        box-shadow: none !important;
      }
      .category-item-cta:hover,
      .category-item-cta:active {
        color: #b00000 !important;
        background: transparent !important;
      }
    }
    .empty {
      margin: 0;
      color: #577485;
      font-size: .92rem;
      text-align: center;
    }
  `
})
export class CategoriesPageComponent implements OnInit, OnDestroy {
  readonly categories = signal<ProductCategory[]>([]);
  readonly categoryTypeLabel = signal('Product');
  private readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';
  private routeSub: Subscription | null = null;

  constructor(
    private readonly api: ApiService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.routeSub = this.route.queryParamMap.subscribe((params) => {
      const typeParam = (params.get('type') || 'product').trim().toLowerCase();
      const normalizedType = typeParam === 'software' ? 'software' : 'product';
      this.categoryTypeLabel.set(normalizedType === 'software' ? 'Software' : 'Product');
      this.loadCategories(normalizedType);
    });
  }

  ngOnDestroy(): void {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
      this.routeSub = null;
    }
  }

  openCategory(category: ProductCategory): void {
    const type = (category.type || this.categoryTypeLabel()).trim().toLowerCase() === 'software'
      ? 'software'
      : 'product';
    void this.router.navigate(['/products'], {
      queryParams: { categoryId: category.productCategoryId, type, view: 'category' }
    });
  }

  imageSrc(base64?: string): string {
    return toImageDataUrl(base64, this.placeholderImage);
  }

  categorySummary(category: ProductCategory): string {
    const text = (category.whatWeOffer || '').trim();
    if (text) {
      return text.length > 70 ? `${text.slice(0, 67).trim()}...` : text;
    }
    return this.categoryTypeLabel() === 'Software'
      ? 'Best tools and platforms for your organization.'
      : 'Get essentials delivered to your deployment.';
  }

  private loadCategories(categoryType: 'product' | 'software'): void {
    this.api.getProductCategories(true).subscribe({
      next: (items) => {
        const filtered = (items ?? [])
          .filter((category) => (category.type || 'Product').trim().toLowerCase() === categoryType)
          .sort((a, b) => a.title.localeCompare(b.title));
        this.categories.set(filtered);
      },
      error: () => this.categories.set([])
    });
  }
}
