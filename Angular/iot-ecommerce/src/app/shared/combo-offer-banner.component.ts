import { CurrencyPipe, DatePipe, isPlatformBrowser } from '@angular/common';
import { Component, computed, EventEmitter, Inject, Input, OnDestroy, OnInit, Output, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { ComboOffer } from '../core/models';

@Component({
  selector: 'app-combo-offer-banner',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    @if (visibleOffers().length) {
      <section class="combo-banner" aria-label="Hardware and software combo offers">
        <div class="banner-copy">
          <span class="eyebrow">LIMITED TIME</span>
          <h2>Combo Offer</h2>
          <p>Pair the right device with the software plan built for it.</p>
          @if (visibleOffers().length > 1) {
            <div class="carousel-controls" aria-label="Combo offer carousel controls">
              <button type="button" (click)="scrollOffers(-1)" aria-label="Previous combo offer">‹</button>
              <span class="carousel-count" aria-live="polite">{{ activeIndex() + 1 }} / {{ visibleOffers().length }}</span>
              <button type="button" (click)="scrollOffers(1)" aria-label="Next combo offer">›</button>
            </div>
          }
        </div>
        <div class="offer-list" aria-live="polite">
          @for (offer of visibleOffers(); track offer.id; let index = $index) {
            @if (index === activeIndex()) {
              <article class="combo-offer-card">
                <strong>{{ offer.title || 'Combo Offer' }}</strong>
                <div class="names">
                  <a class="product-link" [routerLink]="['/combo-offers', offer.id]" [queryParams]="detailParams()">{{ offer.hardwareItems?.length || 1 }} hardware</a>
                  <span>+</span>
                  <a class="product-link" [routerLink]="['/combo-offers', offer.id]" [queryParams]="detailParams()">{{ offer.softwareItems?.length || 1 }} software</a>
                </div>
                <span class="duration">ID: {{ offer.code || ('COMBO-' + offer.id) }}</span>
                <div class="parts"><span>Hardware {{ offer.hardwarePrice | currency:'INR' }} once</span><span>Software {{ offer.softwarePrice | currency:'INR' }} for the plan</span></div>
                <div class="price"><strong>{{ total(offer) | currency:'INR' }}</strong><span>total</span></div>
                <span class="ends">Ends {{ offer.offerEndUtc | date:'medium' }}</span>
                @if (offer.discountPercent) { <span class="saving">Save {{ offer.discountPercent }}%</span> }
                <a class="view-combo" [routerLink]="['/combo-offers', offer.id]" [queryParams]="detailParams()">View full combo details</a>
              </article>
            }
          }
          @if (visibleOffers().length > 1) {
            <div class="carousel-dots" aria-label="Choose a combo offer">
              @for (offer of visibleOffers(); track offer.id; let index = $index) {
                <button type="button" [class.active]="index === activeIndex()" (click)="goToOffer(index)" [attr.aria-label]="'Show combo offer ' + (index + 1)" [attr.aria-current]="index === activeIndex() ? 'true' : null"></button>
              }
            </div>
          }
        </div>
      </section>
    }
  `,
  styles: [`
    .combo-banner { display: grid; grid-template-columns: minmax(220px, .7fr) minmax(0, 1.3fr); gap: 1.4rem; margin: 1rem auto 1.5rem; padding: 1.5rem; max-width: 1380px; border-radius: 1rem; color: white; background: linear-gradient(120deg, #11182a, #263c5f 62%, #b71921 155%); box-shadow: 0 14px 34px #14213d24; }
    .banner-copy { align-self: center; }
    .eyebrow { display: inline-block; padding: .38rem .6rem; border-radius: .35rem; background: #e31b23; font-size: .7rem; font-weight: 800; letter-spacing: .08em; }
    h2 { margin: .7rem 0 .35rem; font-size: clamp(1.45rem, 3vw, 2.2rem); line-height: 1.06; }
    p { margin: 0; color: #dce6f2; }
    .offer-list { display: grid; min-width: 0; gap: .85rem; }
    article { position: relative; display: grid; gap: .52rem; padding: 1rem; min-width: 0; border: 1px solid #ffffff30; border-radius: .8rem; background: #ffffff12; scroll-snap-align: start; }
    .names { display: flex; gap: .45rem; flex-wrap: wrap; align-items: center; }
    .product-link { padding: 0; color: white; background: transparent; text-decoration: underline; text-underline-offset: .18rem; }
    .duration, .parts, .ends { color: #dce6f2; font-size: .78rem; }
    .parts { display: flex; gap: .7rem; flex-wrap: wrap; }
    .price { display: flex; align-items: baseline; gap: .2rem; }
    .price strong { font-size: 1.55rem; }
    .price span { font-size: .75rem; }
    .saving { position: absolute; top: .75rem; right: .75rem; color: #b9f8c9; font-size: .75rem; font-weight: 800; }
    .view-combo { justify-self: start; padding: .55rem .8rem; border-radius: .45rem; color: white; background: #e31b23; font-weight: 700; text-decoration: none; }
    .carousel-controls { display:flex; gap:.55rem; margin-top:1rem; }
    .carousel-count { align-self:center; min-width:3.5rem; text-align:center; color:#dce6f2; font-size:.8rem; font-weight:800; }
    .carousel-controls button { display:grid; place-items:center; width:38px; height:38px; padding:0; border:1px solid #ffffff70; border-radius:50%; background:#ffffff18; color:#fff; font-size:1.5rem; font-weight:800; cursor:pointer; }
    .carousel-controls button:hover { background:#fff; color:#e84b20; }
    .carousel-dots { display:flex; justify-content:center; flex-wrap:wrap; gap:.5rem; }
    .carousel-dots button { width:9px; height:9px; padding:0; border:0; border-radius:999px; background:#ffffff80; cursor:pointer; }
    .carousel-dots button.active { width:24px; background:#fff; }
    @media (max-width: 760px) { .combo-banner { grid-template-columns: 1fr; margin-inline: .75rem; } }
  `]
})
export class ComboOfferBannerComponent implements OnInit, OnDestroy {
  @Input() returnFrom?: string;
  @Input() set productIds(value: number[] | undefined) {
    this.filterEnabled.set(true);
    const next = [...new Set((value || []).map(Number).filter(id => id > 0))].sort((a, b) => a - b);
    if (next.join(',') !== this.filterProductIds().join(',')) {
      this.filterProductIds.set(next);
      this.selectedIndex.set(0);
      this.notifyVisibility();
    }
  }
  @Output() readonly visibleChange = new EventEmitter<boolean>();
  readonly offers = signal<ComboOffer[]>([]);
  readonly selectedIndex = signal(0);
  readonly now = signal(Date.now());
  private readonly filterEnabled = signal(false);
  private readonly filterProductIds = signal<number[]>([]);
  readonly visibleOffers = computed(() => {
    const filter = new Set(this.filterProductIds());
    return this.offers().filter(offer => offer.isActive &&
      new Date(offer.offerStartUtc).getTime() <= this.now() && this.now() < new Date(offer.offerEndUtc).getTime() &&
      (!this.filterEnabled() || ((offer.hardwareItems?.some(item => filter.has(item.productId)) ?? filter.has(offer.hardwareProductId)) ||
        (offer.softwareItems?.some(item => filter.has(item.productId)) ?? filter.has(offer.softwareProductId)))));
  });
  readonly activeIndex = computed(() => Math.min(this.selectedIndex(), Math.max(0, this.visibleOffers().length - 1)));
  private clock?: ReturnType<typeof setInterval>;
  private reportedVisibility?: boolean;

  constructor(private readonly api: ApiService, @Inject(PLATFORM_ID) platformId: object) {
    if (isPlatformBrowser(platformId)) this.clock = setInterval(() => {
      this.now.set(Date.now());
      this.notifyVisibility();
    }, 1000);
  }

  ngOnInit(): void {
    this.api.getComboOffers().subscribe({
      next: offers => { this.offers.set(offers); this.selectedIndex.set(0); this.notifyVisibility(); },
      error: () => { this.offers.set([]); this.selectedIndex.set(0); this.notifyVisibility(); }
    });
  }

  ngOnDestroy(): void { if (this.clock) clearInterval(this.clock); }

  total(offer: ComboOffer): number {
    const subtotal = Number(offer.hardwarePrice) + Number(offer.softwarePrice);
    return subtotal * (1 - Number(offer.discountPercent || 0) / 100);
  }

  scrollOffers(direction: -1 | 1): void {
    const count = this.visibleOffers().length;
    if (count < 2) return;
    this.selectedIndex.set((this.activeIndex() + direction + count) % count);
  }

  goToOffer(index: number): void {
    if (index >= 0 && index < this.visibleOffers().length) this.selectedIndex.set(index);
  }

  detailParams(): Record<string, string> {
    return { from: this.returnFrom || 'products' };
  }

  private notifyVisibility(): void {
    queueMicrotask(() => {
      const visible = this.visibleOffers().length > 0;
      if (visible === this.reportedVisibility) return;
      this.reportedVisibility = visible;
      this.visibleChange.emit(visible);
    });
  }
}
