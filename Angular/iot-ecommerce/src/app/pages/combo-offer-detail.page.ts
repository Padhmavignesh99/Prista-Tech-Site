import { CurrencyPipe, DatePipe, Location } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { productLogoImageSrc } from '../core/image-data-url';
import { ComboHardwareItem, ComboOffer, ComboSoftwareItem, Product } from '../core/models';
import { ToastService } from '../core/toast.service';
import { WishlistService } from '../core/wishlist.service';

@Component({
  selector: 'app-combo-offer-detail-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <main class="combo-detail-shell">
      <button type="button" class="back-button" (click)="goBack()">← Back</button>

      @if (loading()) {
        <p class="combo-state">Loading combo offer details...</p>
      } @else if (message()) {
        <section class="combo-state error">
          <h1>Combo offer unavailable</h1>
          <p>{{ message() }}</p>
          <a routerLink="/products">Browse products</a>
        </section>
      } @else if (offer(); as activeOffer) {
        <section class="combo-hero">
          <div class="hero-copy">
            <span class="limited-badge">LIMITED-TIME COMBO</span>
            <h1>{{ activeOffer.title || (activeOffer.hardwareTitle + ' + ' + activeOffer.softwareTitle) }}</h1>
            <p><strong>{{ activeOffer.code }}</strong> · One complete hardware and software solution at a special combined price.</p>
            <div class="offer-countdown">Offer ends {{ activeOffer.offerEndUtc | date:'medium' }}</div>
          </div>
          <div class="price-card">
            <span>Combo offer price</span>
            <strong>{{ comboPrice(activeOffer) | currency:'INR' }}</strong>
            <div class="component-prices">
              <span>Hardware {{ activeOffer.hardwarePrice | currency:'INR' }}</span>
              <span>Software {{ activeOffer.softwarePrice | currency:'INR' }}</span>
            </div>
            @if (activeOffer.discountPercent) {
              <b>Save {{ saving(activeOffer) | currency:'INR' }} ({{ activeOffer.discountPercent }}%)</b>
            }
          </div>
        </section>

        <section class="included-heading">
          <span>WHAT IS INCLUDED</span>
          <h2>{{ componentCount(activeOffer) === 2 ? 'Two' : componentCount(activeOffer) }} products. One complete offer.</h2>
        </section>

        @if (activeOffer.hardwareItems?.length || activeOffer.softwareItems?.length) {
          <div class="bundle-list">
            @for (item of activeOffer.hardwareItems || []; track item.productId) {
              <div><span>Hardware</span><strong>{{ item.title }}</strong><b>{{ item.price | currency:'INR' }}</b></div>
            }
            @for (item of activeOffer.softwareItems || []; track item.productPlanId) {
              <div><span>Software plan · {{ item.durationInMonths }} months</span><strong>{{ item.title }}</strong><b>{{ item.price | currency:'INR' }}</b></div>
            }
          </div>
        }

        <div class="product-components">
          @for (entry of hardwareEntries(activeOffer); track entry.item.productId) {
            <article class="included-card hardware-card">
              <div class="card-label">Hardware product</div>
              <div class="product-title">
                <img [src]="logo(entry.product)" [alt]="entry.product.title" />
                <div><h2>{{ entry.product.title }}</h2><span>{{ entry.product.productCategoryName }}</span></div>
              </div>
              <p class="component-price">{{ entry.item.price | currency:'INR' }} once</p>
              <p class="lead">{{ entry.product.shortDescription || entry.product.productDescription || entry.product.whatisit }}</p>
              <div class="detail-list">
                @for (detail of details(entry.product); track detail.label) {
                  <div><strong>{{ detail.label }}</strong><p>{{ detail.value }}</p></div>
                }
              </div>
            </article>
          }

          @for (entry of softwareEntries(activeOffer); track entry.item.productPlanId) {
            <article class="included-card software-card">
              <div class="card-label">Software product</div>
              <div class="product-title">
                <img [src]="logo(entry.product)" [alt]="entry.product.title" />
                <div><h2>{{ entry.product.title }}</h2><span>{{ entry.product.productCategoryName }}</span></div>
              </div>
              <div class="plan-pill">{{ entry.item.durationInMonths }} month {{ entry.item.planType === 'Group' ? 'group' : 'individual' }} plan</div>
              <p class="component-price">{{ entry.item.price | currency:'INR' }}@if (entry.item.noOfLicensesAssigned) { · {{ entry.item.noOfLicensesAssigned }} licenses }</p>
              <p class="lead">{{ entry.product.shortDescription || entry.product.productDescription || entry.product.whatisit }}</p>
              @if (entry.item.planPoints.length) {
                <ul class="plan-points">
                  @for (point of entry.item.planPoints; track point) { <li>✓ {{ point }}</li> }
                </ul>
              }
              <div class="detail-list">
                @for (detail of details(entry.product); track detail.label) {
                  <div><strong>{{ detail.label }}</strong><p>{{ detail.value }}</p></div>
                }
              </div>
            </article>
          }
        </div>

        <section class="purchase-bar">
          <div><span>Total combo price</span><strong>{{ comboPrice(activeOffer) | currency:'INR' }}</strong></div>
          <button type="button" class="cart-action" (click)="addToCart(activeOffer)">Add to Cart</button>
          <button type="button" class="wishlist-action" [class.active]="isInWishlist(activeOffer.id)" (click)="toggleWishlist(activeOffer)">
            {{ isInWishlist(activeOffer.id) ? 'Remove from Wishlist' : 'Add to Wishlist' }}
          </button>
        </section>
      }
    </main>
  `,
  styles: `
    :host { display:block; }
    .combo-detail-shell { max-width:1380px; margin:0 auto; padding:1rem 1rem 3rem; color:#172033; }
    .back-button { margin-bottom:1rem; border:0; background:transparent; color:#dd331f; font-weight:800; cursor:pointer; }
    .combo-state { min-height:320px; display:grid; place-content:center; gap:.7rem; text-align:center; }
    .combo-state h1,.combo-state p { margin:0; }
    .combo-state a { color:#d62d1e; font-weight:800; }
    .combo-hero { display:grid; grid-template-columns:minmax(0,1.5fr) minmax(290px,.65fr); gap:1.5rem; padding:2.2rem; border:1px solid #f4a67c; border-radius:24px; background:linear-gradient(135deg,#fff7ed 0%,#fff 48%,#fff1f2 100%); box-shadow:0 22px 55px rgba(130,44,20,.17); overflow:hidden; }
    .limited-badge { display:inline-flex; padding:.45rem .75rem; border-radius:999px; background:linear-gradient(135deg,#ff3d19,#e11236); color:white; font-size:.75rem; font-weight:900; letter-spacing:.08em; }
    .hero-copy h1 { margin:.9rem 0 .55rem; font-size:clamp(2rem,4.5vw,4rem); line-height:1.05; color:#19243b; }
    .hero-copy h1 .hardware-name { color:#ec3f1f; }
    .hero-copy h1 .join-mark { color:#14213b; }
    .hero-copy h1 .software-name { color:#5b4bd8; }
    .hero-copy p { max-width:720px; margin:0; color:#596981; font-size:1.08rem; }
    .offer-countdown { margin-top:1rem; color:#b42318; font-weight:800; }
    .price-card { display:grid; align-content:center; gap:.55rem; padding:1.4rem; border:1px solid #ffd1bf; border-radius:20px; background:white; box-shadow:0 15px 35px rgba(111,40,16,.12); }
    .price-card>span { color:#6c778b; font-weight:800; text-transform:uppercase; letter-spacing:.05em; }
    .price-card>strong { color:#e6341d; font-size:clamp(2rem,4vw,3.2rem); }
    .price-card>b { color:#078452; }
    .component-prices { display:grid; gap:.25rem; color:#536178; }
    .included-heading { margin:2.4rem 0 1.2rem; text-align:center; }
    .included-heading span { color:#ef3b22; font-weight:900; letter-spacing:.12em; }
    .included-heading h2 { margin:.35rem 0 0; font-size:clamp(1.55rem,3vw,2.35rem); }
    .bundle-list { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:.75rem; margin-bottom:1.2rem; }
    .bundle-list>div { display:grid; gap:.25rem; padding:1rem; border:1px solid #dce4ef; border-radius:14px; background:#fff; }
    .bundle-list span { color:#718096; font-size:.75rem; font-weight:800; text-transform:uppercase; }
    .bundle-list b { color:#e6351c; }
    .product-components { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); align-items:start; gap:1rem; }
    .included-card { padding:1.5rem; border:1px solid #dce4ef; border-radius:22px; background:white; box-shadow:0 16px 40px rgba(22,42,68,.14); }
    .hardware-card { border-top:6px solid #ff5b2e; }
    .software-card { border-top:6px solid #6557e8; }
    .card-label { color:#7c8799; font-size:.75rem; font-weight:900; letter-spacing:.08em; text-transform:uppercase; }
    .product-title { display:flex; align-items:center; gap:1rem; margin:1rem 0; }
    .product-title img { width:92px; height:92px; padding:.45rem; object-fit:contain; border:1px solid #e4e9f0; border-radius:18px; background:#f8fafc; }
    .product-title h2 { margin:0 0 .2rem; color:#182238; font-size:1.65rem; }
    .product-title span { color:#718096; }
    .lead { margin:.5rem 0 1rem; color:#4e6077; line-height:1.65; }
    .component-price { margin:.4rem 0; color:#e84b20; font-weight:900; }
    .plan-pill { display:inline-flex; padding:.45rem .75rem; border-radius:999px; background:#efedff; color:#5144c7; font-weight:800; }
    .plan-points { display:grid; gap:.45rem; padding:0; list-style:none; color:#2f475f; }
    .plan-points li { padding:.55rem .7rem; border-radius:10px; background:#f5f7ff; }
    .detail-list { display:grid; gap:.7rem; margin-top:1rem; }
    .detail-list>div { padding:.85rem 1rem; border:1px solid #e5eaf1; border-radius:12px; background:#fafcff; }
    .detail-list strong { color:#24364b; }
    .detail-list p { margin:.3rem 0 0; color:#617187; line-height:1.55; white-space:pre-line; }
    .plus-mark { align-self:center; display:grid; place-items:center; width:58px; height:58px; border-radius:50%; background:linear-gradient(135deg,#ff5a2b,#e41e42); color:white; font-size:2rem; font-weight:900; box-shadow:0 10px 25px rgba(218,49,36,.28); }
    .purchase-bar { position:sticky; z-index:10; bottom:1rem; display:grid; grid-template-columns:1fr auto auto; align-items:center; gap:.8rem; margin-top:1.5rem; padding:1rem 1.2rem; border:1px solid #d9e2ec; border-radius:18px; background:rgba(255,255,255,.96); box-shadow:0 18px 50px rgba(17,35,58,.2); backdrop-filter:blur(10px); }
    .purchase-bar>div { display:grid; }
    .purchase-bar span { color:#69788d; font-size:.8rem; font-weight:800; text-transform:uppercase; }
    .purchase-bar strong { color:#e6351c; font-size:1.75rem; }
    .purchase-bar button { min-height:48px; padding:.75rem 1.15rem; border-radius:12px; font-weight:900; cursor:pointer; }
    .cart-action { border:1px solid #ff5a2b; background:#fff; color:#e84b20; }
    .cart-action:hover { background:#ff5a2b; color:#fff; }
    .wishlist-action { border:1px solid #d7deea; background:white; color:#d73525; }
    .wishlist-action.active { border-color:#e51d36; background:#fff1f2; }
    @media(max-width:800px){
      .combo-hero,.product-components{grid-template-columns:1fr}.purchase-bar{grid-template-columns:1fr 1fr}.purchase-bar>div{grid-column:1/-1}.combo-hero{padding:1.3rem}.included-card{padding:1.1rem}.product-title img{width:72px;height:72px}}
    @media(max-width:480px){.purchase-bar{position:static;grid-template-columns:1fr}.purchase-bar>div{grid-column:auto}.combo-detail-shell{padding-inline:.35rem}}
  `
})
export class ComboOfferDetailPageComponent implements OnInit, OnDestroy {
  readonly offer = signal<ComboOffer | null>(null);
  readonly hardwareProducts = signal<Product[]>([]);
  readonly softwareProducts = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly now = signal(Date.now());
  readonly isExpired = computed(() => !this.offer() || new Date(this.offer()!.offerEndUtc).getTime() <= this.now());
  private clock?: ReturnType<typeof setInterval>;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly wishlist: WishlistService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router,
    private readonly location: Location
  ) {}

  ngOnInit(): void {
    this.clock = setInterval(() => {
      this.now.set(Date.now());
      if (this.offer() && this.isExpired()) this.message.set('This combo offer has ended.');
    }, 1000);
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(id) || id <= 0) { this.fail('Invalid combo offer.'); return; }
    this.api.getComboOffers().subscribe({
      next: offers => {
        const now = Date.now();
        const offer = offers.find(item => item.id === id && item.isActive &&
          new Date(item.offerStartUtc).getTime() <= now && now < new Date(item.offerEndUtc).getTime());
        if (!offer) { this.fail('This combo offer is inactive, expired, or no longer available.'); return; }
        this.offer.set(offer);
        const hardwareIds = [...new Set((offer.hardwareItems?.length ? offer.hardwareItems.map(item => item.productId) : [offer.hardwareProductId]))];
        const softwareIds = [...new Set((offer.softwareItems?.length ? offer.softwareItems.map(item => item.productId) : [offer.softwareProductId]))];
        const hardware = hardwareIds.length ? forkJoin(hardwareIds.map(productId => this.api.getProductById(productId))) : of([] as Product[]);
        const software = softwareIds.length ? forkJoin(softwareIds.map(productId => this.api.getProductById(productId))) : of([] as Product[]);
        forkJoin({ hardware, software }).subscribe({
          next: result => { this.hardwareProducts.set(result.hardware); this.softwareProducts.set(result.software); this.loading.set(false); },
          error: () => this.fail('Unable to load the products included in this combo.')
        });
      },
      error: () => this.fail('Unable to load this combo offer.')
    });
  }

  ngOnDestroy(): void { if (this.clock) clearInterval(this.clock); }
  goBack(): void { this.location.back(); }
  logo(product: Product): string { return productLogoImageSrc(product, '/nav-logo.svg'); }
  comboPrice(offer: ComboOffer): number { return (Number(offer.hardwarePrice) + Number(offer.softwarePrice)) * (1 - Number(offer.discountPercent || 0) / 100); }
  componentCount(offer: ComboOffer): number {
    const hardwareCount = new Set(offer.hardwareItems?.length ? offer.hardwareItems.map(item => item.productId) : [offer.hardwareProductId]).size;
    const softwareCount = new Set(offer.softwareItems?.length ? offer.softwareItems.map(item => item.productId) : [offer.softwareProductId]).size;
    return hardwareCount + softwareCount;
  }
  saving(offer: ComboOffer): number { return Number(offer.hardwarePrice) + Number(offer.softwarePrice) - this.comboPrice(offer); }
  isInWishlist(id: number): boolean { return this.wishlist.items().some(item => item.comboOfferId === id); }

  details(product: Product): Array<{label:string;value:string}> {
    return [
      ['Product description', product.productDescription], ['What it is', product.whatisit], ['Key features', product.keyFeatures],
      ['Where it is used', product.whereisused], ['Features', product.features], ['Uniformity', product.uniformity],
      ['Enhanced performance', product.enhancedPerformance], ['Quality improvement', product.qualityImprovement],
      ['Efficiency', product.efficiency], ['Scope', product.scope]
    ].filter((item): item is [string,string] => !!item[1]?.trim()).map(([label,value]) => ({label,value}));
  }

  hardwareEntries(offer: ComboOffer): Array<{ item: ComboHardwareItem; product: Product }> {
    const items: ComboHardwareItem[] = offer.hardwareItems?.length ? offer.hardwareItems : [{
      productId: offer.hardwareProductId, title: offer.hardwareTitle, price: offer.hardwarePrice,
      shippingPrice: offer.hardwareShippingPrice, gstTax: offer.hardwareGstTax,
      logoFileNameBase64: offer.hardwareLogoFileNameBase64
    }];
    return items.flatMap(item => {
      const product = this.hardwareProducts().find(candidate => candidate.productId === item.productId);
      return product ? [{ item, product }] : [];
    });
  }

  softwareEntries(offer: ComboOffer): Array<{ item: ComboSoftwareItem; product: Product }> {
    const items: ComboSoftwareItem[] = offer.softwareItems?.length ? offer.softwareItems : [{
      productPlanId: offer.softwarePlanId, productId: offer.softwareProductId, title: offer.softwareTitle,
      durationInMonths: offer.durationInMonths, planType: offer.planType, noOfLicensesAssigned: offer.noOfLicensesAssigned,
      planPoints: offer.planPoints, price: offer.softwarePrice
    }];
    return items.flatMap(item => {
      const product = this.softwareProducts().find(candidate => candidate.productId === item.productId);
      return product ? [{ item, product }] : [];
    });
  }

  addToCart(offer: ComboOffer): void {
    const hardware = this.hardwareProducts()[0];
    if (!hardware || this.isExpired()) return;
    const hardwareItems = offer.hardwareItems?.length ? offer.hardwareItems.map(item => ({
      productId: item.productId, name: item.title, price: Number(item.price), shippingPrice: item.shippingPrice,
      gstTax: item.gstTax, imageUrl: item.productId === hardware.productId ? this.logo(hardware) : undefined
    })) : [{ productId: offer.hardwareProductId, name: offer.hardwareTitle, price: Number(offer.hardwarePrice), shippingPrice: offer.hardwareShippingPrice, gstTax: offer.hardwareGstTax, imageUrl: this.logo(hardware) }];
    const softwareItems = offer.softwareItems?.length ? offer.softwareItems.map(item => ({
      productId: item.productId, productPlanId: item.productPlanId, isSoftware: true, name: item.title,
      isGroupPlan: item.planType === 'Group', planName: `${item.planType || 'Individual'} plan`, durationInMonths: item.durationInMonths, price: Number(item.price)
    })) : [{ productId: offer.softwareProductId, productPlanId: offer.softwarePlanId, isSoftware: true, isGroupPlan: offer.planType === 'Group', name: offer.softwareTitle, planName: `${offer.planType || 'Individual'} plan`, durationInMonths: offer.durationInMonths, price: Number(offer.softwarePrice) }];
    this.cart.addComboItems([...hardwareItems, ...softwareItems], offer.id, Number(offer.discountPercent || 0), offer.title || `Combo Offer ${offer.id}`);
    this.toast.show('Combo added to cart.');
    void this.router.navigateByUrl('/cart');
  }

  toggleWishlist(offer: ComboOffer): void {
    if (!this.auth.isAuthenticated()) { this.toast.show('Login to add items to wishlist.'); void this.router.navigateByUrl('/login'); return; }
    if (this.isInWishlist(offer.id)) { this.wishlist.remove(offer.hardwareProductId, offer.id); this.toast.show('Combo offer removed from wishlist.'); return; }
    this.wishlist.addComboOffer(offer);
    this.toast.show('Combo offer saved to wishlist.');
  }

  private fail(message: string): void { this.loading.set(false); this.message.set(message); }
}
