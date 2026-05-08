import { CommonModule } from '@angular/common';
import { Component, computed, signal, ViewChild, ElementRef, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SoftwareAppsService } from '../core/software-apps.service';
import { Product, SoftwareApp } from '../core/models';
import { CartService } from '../core/cart.service';
import { ToastService } from '../core/toast.service';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-software-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="apps-shell">
      <header class="apps-header">
        <h1>Prista Apps</h1>
        <p class="apps-sub">Discover software tools, utilities, and platforms built for modern operations.</p>
      </header>

      <section class="release">
        <div class="release-head">
          <h2>New Release</h2>
          <div class="release-controls" aria-label="Carousel controls">
            <button type="button" class="circle" (click)="scrollRelease(-1)" aria-label="Scroll left">&#x2190;</button>
            <button type="button" class="circle" (click)="scrollRelease(1)" aria-label="Scroll right">&#x2192;</button>
          </div>
        </div>

        <div class="release-track" #releaseTrack>
          @for (app of newReleases(); track app.softwareAppId) {
            <article class="release-card" [style.background]="app.heroBackground || fallbackHero" tabindex="0">
              <div class="release-left">
                <div class="release-kicker">{{ app.heroKicker || 'New tools for your workflow' }}</div>
                <div class="release-title">{{ app.name }}</div>
                @if (apps.isInstalled(app.softwareAppId)) {
                  <div class="subscribed-pill">Subscribed</div>
                }
                @if (apps.isInstalled(app.softwareAppId)) {
                  <a class="release-cta" routerLink="/my-apps" (click)="$event.stopPropagation()">Open</a>
                } @else {
                  <button type="button" class="release-cta" (click)="openSoftwareDetails(app); $event.stopPropagation()">
                    VIew
                  </button>
                }
              </div>
              <div class="release-right" aria-hidden="true">
                <div class="release-mark">
                  @if (logoSrc(app)) {
                    <img [src]="logoSrc(app)" [alt]="app.name + ' logo'" />
                  } @else {
                    {{ app.iconGlyph || 'A' }}
                  }
                </div>
              </div>
            </article>
          }
        </div>
      </section>

      <section class="filters" aria-label="Filters">
        <div class="filter-left">
          <div class="filter-label">Category</div>
          <div class="select-wrap">
            <select [ngModel]="selectedCategory()" (ngModelChange)="setCategory(($event || '').toString())" aria-label="Category">
              @for (cat of categories(); track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
            @if (selectedCategory() !== 'All' || searchText().trim()) {
              <button type="button" class="clear" (click)="reset()" aria-label="Clear filters">&#x2715;</button>
            }
          </div>
        </div>

        <div class="filter-right">
          <label class="search">
            <span class="sr-only">Search Apps</span>
            <input
              type="text"
              placeholder="Search Apps"
              [ngModel]="searchText()"
              (ngModelChange)="searchText.set(($event || '').toString())" />
          </label>
        </div>
      </section>

      @if (apps.error()) {
        <p class="page-error">{{ apps.error() }}</p>
      }

      <section class="apps-grid" aria-label="Apps">
        @for (app of filtered(); track app.softwareAppId) {
          <article class="app-card">
            <div class="app-icon" [style.background]="app.iconBackground || '#eef2ff'" aria-hidden="true">
              @if (logoSrc(app)) {
                <img [src]="logoSrc(app)" [alt]="app.name + ' logo'" />
              } @else {
                <span>{{ app.iconGlyph || 'A' }}</span>
              }
            </div>
            <h3>{{ app.name }}</h3>
            @if (apps.isInstalled(app.softwareAppId)) {
              <span class="subscribed-pill card-pill">Subscribed</span>
            }
            <p class="subtitle">{{ app.subtitle }}</p>
            <div class="app-actions">
              @if (apps.isInstalled(app.softwareAppId)) {
                <a class="btn ghost" routerLink="/my-apps">Open</a>
              } @else {
                <button type="button" class="btn" (click)="openSoftwareDetails(app)">VIew</button>
              }
            </div>
          </article>
        }
      </section>
    </section>
  `,
  styles: `
    :host { display: block; }
    .apps-shell {
      padding: 1.5rem 2rem 2.5rem;
      font-family: 'Manrope', 'Segoe UI', sans-serif;
      background: #fff;
    }
    .apps-header h1 { margin: 0; font-size: 2.05rem; letter-spacing: -0.02em; }
    .apps-sub { margin: .35rem 0 0; color: rgba(15, 23, 42, 0.72); }

    .page-error { margin: 1rem 0 0; color: #b91c1c; font-weight: 700; }

    .release { margin-top: 1.1rem; }
    .release-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: .8rem;
    }
    .release-head h2 { margin: 0; font-size: 1.1rem; color: rgba(15, 23, 42, 0.85); }
    .release-controls { display: flex; gap: .55rem; }
    .circle {
      width: 36px; height: 36px;
      border-radius: 999px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      background: #fff;
      box-shadow: 0 8px 16px rgba(15, 23, 42, 0.08);
      cursor: pointer;
    }
    .circle:hover { transform: translateY(-1px); box-shadow: 0 12px 20px rgba(15, 23, 42, 0.12); }

    .release-track {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(520px, 1fr);
      gap: 1rem;
      overflow: auto;
      scroll-snap-type: x mandatory;
      padding: .4rem .25rem .9rem;
    }
    .release-track::-webkit-scrollbar { height: 8px; }
    .release-track::-webkit-scrollbar-thumb { background: rgba(15, 23, 42, 0.18); border-radius: 999px; }

    .release-card {
      scroll-snap-align: start;
      border-radius: 1.05rem;
      color: #fff;
      min-height: 180px;
      padding: 1.2rem 1.3rem;
      display: grid;
      grid-template-columns: 1.1fr .9fr;
      align-items: center;
      box-shadow: 0 18px 34px rgba(15, 23, 42, 0.18);
      overflow: hidden;
      position: relative;
    }
    .release-card::after {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(800px 260px at 10% 30%, rgba(255,255,255,.18), transparent 60%);
      pointer-events: none;
    }
    .release-left { position: relative; z-index: 1; }
    .release-kicker { font-size: .95rem; line-height: 1.2; max-width: 26ch; opacity: .95; }
    .release-title { margin-top: .55rem; font-weight: 900; font-size: 1.6rem; letter-spacing: -0.02em; }
    .subscribed-pill {
      margin-top: .5rem;
      display: inline-flex;
      align-items: center;
      width: fit-content;
      border-radius: 999px;
      padding: .22rem .55rem;
      font-size: .78rem;
      font-weight: 800;
      color: #065f46;
      background: rgba(236, 253, 243, 0.95);
      border: 1px solid #abefc6;
    }
    .card-pill {
      margin-top: .2rem;
    }
    .release-cta {
      margin-top: .75rem;
      border: 1px solid rgba(255,255,255,0.35);
      background: rgba(0,0,0,0.12);
      color: #fff;
      padding: .52rem 1rem;
      border-radius: 999px;
      cursor: pointer;
      font-weight: 700;
    }
    .release-cta:hover { background: rgba(255,255,255,0.14); }
    .release-right { position: relative; z-index: 1; display: grid; place-items: center; }
    .release-mark {
      width: 120px; height: 120px;
      border-radius: 28px;
      background: rgba(255,255,255,0.16);
      border: 1px solid rgba(255,255,255,0.22);
      display: grid; place-items: center;
      font-size: 3.2rem;
      font-weight: 900;
    }
    .release-mark img {
      width: 80%;
      height: 80%;
      object-fit: contain;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.9);
      padding: .35rem;
    }

    .filters {
      margin-top: .9rem;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      align-items: end;
    }
    .filter-label { font-weight: 700; color: rgba(15, 23, 42, 0.75); margin-bottom: .35rem; }
    .select-wrap {
      position: relative;
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      border: 1px solid rgba(15, 23, 42, 0.14);
      border-radius: 999px;
      padding: .35rem .45rem .35rem .85rem;
      background: #fff;
      box-shadow: 0 8px 16px rgba(15, 23, 42, 0.06);
    }
    select {
      border: 0;
      outline: none;
      font-weight: 700;
      background: transparent;
      padding-right: .5rem;
    }
    .clear {
      width: 34px; height: 34px;
      border-radius: 999px;
      border: 0;
      background: rgba(15, 23, 42, 0.06);
      cursor: pointer;
    }
    .clear:hover { background: rgba(15, 23, 42, 0.1); }

    .search input {
      width: 100%;
      border-radius: 999px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      padding: .85rem 1rem;
      outline: none;
      box-shadow: 0 8px 16px rgba(15, 23, 42, 0.06);
    }

    .apps-grid {
      margin-top: 1.2rem;
      display: grid;
      grid-template-columns: repeat(4, minmax(220px, 1fr));
      gap: 1.2rem;
    }
    .app-card {
      border: 1px solid rgba(15, 23, 42, 0.16);
      border-radius: 1.1rem;
      padding: 1.1rem 1rem 1.2rem;
      background: #fff;
      box-shadow: 0 16px 28px rgba(15, 23, 42, 0.08);
      display: grid;
      gap: .55rem;
      min-height: 290px;
    }
    .app-icon {
      width: 108px;
      height: 108px;
      border-radius: 26px;
      display: grid;
      place-items: center;
      box-shadow: 0 16px 26px rgba(15, 23, 42, 0.14);
    }
    .app-icon span {
      font-weight: 900;
      font-size: 2.4rem;
      color: rgba(15, 23, 42, 0.75);
    }
    .app-icon img {
      width: 84%;
      height: 84%;
      object-fit: contain;
      border-radius: 18px;
      background: #fff;
      padding: .3rem;
    }
    h3 { margin: .2rem 0 0; font-size: 1.15rem; }
    .subtitle { margin: 0; color: rgba(15, 23, 42, 0.68); line-height: 1.35; }
    .app-actions { margin-top: auto; }
    .btn {
      width: 100%;
      border-radius: .75rem;
      border: 0;
      background: #ff0000;
      color: #fff;
      font-weight: 800;
      padding: .75rem 1rem;
      cursor: pointer;
      box-shadow: 0 14px 20px rgba(255, 0, 0, 0.22);
      text-decoration: none;
      display: inline-flex;
      justify-content: center;
      align-items: center;
    }
    .btn:hover { filter: brightness(0.96); transform: translateY(-1px); }
    .btn.ghost {
      background: #fff;
      color: #ff0000;
      border: 1px solid rgba(255, 0, 0, 0.35);
      box-shadow: 0 12px 18px rgba(15, 23, 42, 0.06);
    }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    @media (max-width: 1100px) {
      .apps-grid { grid-template-columns: repeat(3, minmax(200px, 1fr)); }
      .release-track { grid-auto-columns: minmax(440px, 1fr); }
    }
    @media (max-width: 860px) {
      .filters { grid-template-columns: 1fr; }
      .apps-grid { grid-template-columns: repeat(2, minmax(180px, 1fr)); }
      .release-track { grid-auto-columns: minmax(340px, 1fr); }
      .release-card { grid-template-columns: 1fr; gap: .9rem; }
      .release-right { justify-content: start; }
    }
    @media (max-width: 520px) {
      .apps-shell { padding: 1.1rem 1rem 2rem; }
      .apps-grid { grid-template-columns: 1fr; }
    }
  `
})
export class SoftwarePageComponent implements OnInit {
  @ViewChild('releaseTrack') releaseTrack?: ElementRef<HTMLElement>;
  readonly fallbackHero = 'linear-gradient(135deg, #0b5cff 0%, #0636c6 55%, #0b5cff 100%)';

  readonly selectedCategory = signal('All');
  readonly searchText = signal('');
  readonly softwareCategoryOptions = signal<string[]>([]);
  readonly softwareProducts = signal<Product[]>([]);

  constructor(
    readonly apps: SoftwareAppsService,
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {}

  readonly categories = computed(() => {
    return ['All', ...this.softwareCategoryOptions()];
  });

  ngOnInit(): void {
    this.api.getProducts(false, undefined, undefined, undefined, true).subscribe({
      next: (items) => {
        const softwareOnly = (items ?? []).filter((product) => product.isApp === true);
        this.softwareProducts.set(softwareOnly);
        const options = [...new Set(
          softwareOnly
            .map((product) => (product.productCategoryName || '').trim())
            .filter((name) => !!name)
        )].sort((a, b) => a.localeCompare(b));
        this.softwareCategoryOptions.set(options);
      },
      error: () => {
        this.softwareProducts.set([]);
        this.softwareCategoryOptions.set([]);
      }
    });

    this.api.getProductCategories(true).subscribe({
      next: (items) => {
        if (this.softwareCategoryOptions().length > 0) {
          return;
        }
        const options = [...new Set((items ?? [])
          .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'software')
          .map((category) => category.title.trim())
          .filter((title) => !!title))]
          .sort((a, b) => a.localeCompare(b));
        this.softwareCategoryOptions.set(options);
      },
      error: () => this.softwareCategoryOptions.set([])
    });
  }

  readonly visibleApps = computed(() => {
    const allowedIds = new Set(this.softwareProducts().map((p) => p.productId));
    if (allowedIds.size === 0) {
      return this.apps.apps();
    }
    return this.apps.apps().filter((app) => allowedIds.has(app.softwareAppId));
  });

  readonly newReleases = computed(() => this.visibleApps().filter((a) => !!a.isNewRelease));

  readonly filtered = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.visibleApps().filter((app) => {
      const catMatch = cat === 'All' || app.category === cat;
      const text = `${app.name} ${app.subtitle} ${app.description}`.toLowerCase();
      const qMatch = !query || text.includes(query);
      return catMatch && qMatch;
    });
  });

  setCategory(value: string): void {
    this.selectedCategory.set(value || 'All');
  }

  reset(): void {
    this.selectedCategory.set('All');
    this.searchText.set('');
  }

  addToCart(app: SoftwareApp): void {
    this.cart.addItem(
      {
        productId: app.softwareAppId,
        isSoftware: true,
        name: app.name,
        price: Number(app.price),
        shippingPrice: 0,
        discountPrice: 0,
        gstTax: 0
      },
      1
    );
    this.toast.show(`${app.name} added to cart.`);
    void this.router.navigateByUrl('/cart');
  }

  openSoftwareDetails(app: SoftwareApp): void {
    void this.router.navigate(['/products', app.softwareAppId], {
      queryParams: { from: 'software' }
    });
  }

  logoSrc(app: SoftwareApp): string | null {
    const value = app.logoFileNameBase64?.trim();
    if (!value) {
      return null;
    }

    if (value.startsWith('data:image/')) {
      return value;
    }

    return `data:image/png;base64,${value}`;
  }

  scrollRelease(direction: -1 | 1): void {
    const el = this.releaseTrack?.nativeElement;
    if (!el) return;
    el.scrollBy({ left: direction * Math.max(320, el.clientWidth * 0.85), behavior: 'smooth' });
  }
}
