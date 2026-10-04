import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ComboOffer, Product, ProductPlan } from '../core/models';

@Component({
  selector: 'app-admin-combo-offers',
  standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <main class="wrap">
      <a routerLink="/admin" [queryParams]="{tab:'products'}">← Back to products</a>
      <h1>Hardware + software combo offers</h1>
      <p>Pair an active hardware product with a specific individual software plan.</p>
      <form (ngSubmit)="save()">
        <label>Hardware <select name="hardware" [(ngModel)]="hardwareProductId" required>
          <option [ngValue]="0">Select hardware</option>
          @for (product of hardware(); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}</option> }
        </select></label>
        <label>Software <select name="software" [(ngModel)]="softwareProductId" (ngModelChange)="loadPlans()" required>
          <option [ngValue]="0">Select software</option>
          @for (product of software(); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}</option> }
        </select></label>
        <label>Plan <select name="plan" [(ngModel)]="softwarePlanId" required>
          <option [ngValue]="0">Select plan</option>
          @for (plan of plans(); track plan.productPlanId) {
            <option [ngValue]="plan.productPlanId">{{ plan.durationInMonths }} months · {{ plan.effectivePrice | currency:'INR' }}</option>
          }
        </select></label>
        <label>Hardware price <small>One-time</small><input name="hardwarePrice" type="number" min="0.01" step="0.01" [(ngModel)]="hardwarePrice" required /></label>
        <label>Software price <small>Full {{ selectedMonths() || 0 }}-month plan</small><input name="softwarePrice" type="number" min="0.01" step="0.01" [(ngModel)]="softwarePrice" required /></label>
        <label>Discount (%) <small>Optional</small><input name="discount" type="number" min="0.01" max="100" step="0.01" [(ngModel)]="discountPercent" placeholder="No discount" /></label>
        <label>Offer starts <input name="offerStart" type="datetime-local" [(ngModel)]="offerStartLocal" required /></label>
        <label>Offer ends <input name="offerEnd" type="datetime-local" [(ngModel)]="offerEndLocal" required /></label>
        <div class="total"><span>Combo offer price</span><strong>{{ totalPrice() | currency:'INR' }}</strong></div>
        <label class="check"><input name="active" type="checkbox" [(ngModel)]="isActive" /> Active</label>
        <button type="submit" [disabled]="saving()">{{ editingId ? 'Update offer' : 'Create offer' }}</button>
        @if (editingId) { <button type="button" (click)="reset()">Cancel edit</button> }
      </form>
      @if (message()) { <p role="status">{{ message() }}</p> }
      <h2>Offers</h2>
      @for (offer of offers(); track offer.id) {
        <article class="offer">
          <span><strong>{{ offer.hardwareTitle }}</strong> + {{ offer.softwareTitle }} ({{ offer.durationInMonths }} months)</span>
          <span>{{ offer.hardwarePrice | currency:'INR' }} hardware + {{ offer.softwarePrice | currency:'INR' }} software</span>
          <strong>{{ offerTotal(offer) | currency:'INR' }} total</strong>
          <span>{{ offer.offerStartUtc | date:'medium' }} — {{ offer.offerEndUtc | date:'medium' }}</span>
          <span>{{ offer.discountPercent ? offer.discountPercent + '% off · ' : '' }}{{ offerStatus(offer) }}</span>
          <button type="button" (click)="edit(offer)">Edit</button>
          <button type="button" (click)="toggle(offer)" [disabled]="isExpired(offer)">{{ isExpired(offer) ? 'Expired' : (offer.isActive ? 'Deactivate' : 'Activate') }}</button>
        </article>
      }
    </main>
  `,
  styles: [`
    .wrap { max-width: 1000px; margin: 2rem auto; padding: 1rem; }
    form { display: flex; flex-wrap: wrap; gap: 1rem; align-items: end; padding: 1rem; background: #f4f7fa; border-radius: .75rem; }
    label { display: grid; gap: .35rem; min-width: 170px; }
    label small { color: #63727c; font-size: .75rem; }
    .check { display: flex; align-items: center; min-width: auto; }
    .total { display: grid; gap: .25rem; min-width: 130px; padding: .45rem .75rem; border-left: 3px solid #e31b23; }
    .total span { color: #55656f; font-size: .82rem; }
    select, input { padding: .55rem; border: 1px solid #afbeca; border-radius: .35rem; }
    button { padding: .6rem .9rem; cursor: pointer; }
    .offer { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; border-bottom: 1px solid #d6e0e8; padding: .8rem 0; }
    .offer span:first-child { flex: 1; }
  `]
})
export class AdminComboOffersPageComponent implements OnInit {
  readonly hardware = signal<Product[]>([]);
  readonly software = signal<Product[]>([]);
  readonly plans = signal<ProductPlan[]>([]);
  readonly offers = signal<ComboOffer[]>([]);
  readonly message = signal('');
  readonly saving = signal(false);
  editingId = 0;
  hardwareProductId = 0;
  softwareProductId = 0;
  softwarePlanId = 0;
  hardwarePrice: number | null = null;
  softwarePrice: number | null = null;
  discountPercent: number | null = null;
  offerStartLocal = '';
  offerEndLocal = '';
  isActive = true;

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    forkJoin({ products: this.api.getProducts(true), offers: this.api.getComboOffers() }).subscribe({
      next: ({products, offers}) => {
        this.hardware.set(products.filter(x => x.isActive !== false && !x.isApp));
        this.software.set(products.filter(x => x.isActive !== false && x.isApp));
        this.offers.set(offers);
      },
      error: () => this.message.set('Unable to load combo offers.')
    });
  }

  loadPlans(): void {
    this.softwarePlanId = 0;
    this.plans.set([]);
    if (!this.softwareProductId) return;
    this.api.getProductPlans(this.softwareProductId).subscribe({
      next: plans => this.plans.set(plans.filter(x => x.planType === 'Individual' && x.isActive !== false && x.durationInMonths > 0)),
      error: () => this.message.set('Unable to load software plans.')
    });
  }

  edit(offer: ComboOffer): void {
    this.editingId = offer.id;
    this.hardwareProductId = offer.hardwareProductId;
    this.softwareProductId = offer.softwareProductId;
    this.loadPlans();
    this.softwarePlanId = offer.softwarePlanId;
    this.hardwarePrice = offer.hardwarePrice;
    this.softwarePrice = offer.softwarePrice;
    this.discountPercent = offer.discountPercent ?? null;
    this.offerStartLocal = this.toLocalDateTime(offer.offerStartUtc);
    this.offerEndLocal = this.toLocalDateTime(offer.offerEndUtc);
    this.isActive = offer.isActive;
  }

  reset(): void {
    this.editingId = this.hardwareProductId = this.softwareProductId = this.softwarePlanId = 0;
    this.hardwarePrice = this.softwarePrice = this.discountPercent = null;
    this.offerStartLocal = this.offerEndLocal = '';
    this.isActive = true;
  }

  save(): void {
    const start = new Date(this.offerStartLocal);
    const end = new Date(this.offerEndLocal);
    if (!this.hardwareProductId || !this.softwarePlanId || !this.hardwarePrice || !this.softwarePrice ||
        !this.offerStartLocal || !this.offerEndLocal || !Number.isFinite(start.getTime()) ||
        !Number.isFinite(end.getTime()) || start >= end || end <= new Date() ||
        (this.discountPercent != null && !(this.discountPercent > 0 && this.discountPercent <= 100))) {
      this.message.set('Choose the products, enter valid prices, and select a valid offer start and future end time.'); return;
    }
    this.saving.set(true);
    this.api.saveComboOffer({ hardwareProductId: this.hardwareProductId, softwarePlanId: this.softwarePlanId,
      hardwarePrice: this.hardwarePrice, softwarePrice: this.softwarePrice,
      discountPercent: this.discountPercent ?? undefined, offerStartUtc: start.toISOString(),
      offerEndUtc: end.toISOString(), isActive: this.isActive }, this.editingId || undefined).subscribe({
      next: () => { this.saving.set(false); this.message.set('Offer saved.'); this.reset(); this.api.getComboOffers().subscribe(x => this.offers.set(x)); },
      error: err => { this.saving.set(false); this.message.set(err.error?.title || err.error || 'Unable to save offer.'); }
    });
  }

  toggle(offer: ComboOffer): void {
    this.api.saveComboOffer({ hardwareProductId: offer.hardwareProductId, softwarePlanId: offer.softwarePlanId,
      hardwarePrice: offer.hardwarePrice, softwarePrice: offer.softwarePrice,
      discountPercent: offer.discountPercent, offerStartUtc: offer.offerStartUtc,
      offerEndUtc: offer.offerEndUtc, isActive: !offer.isActive }, offer.id).subscribe({
      next: () => this.api.getComboOffers().subscribe(x => this.offers.set(x)),
      error: () => this.message.set('Unable to update offer.')
    });
  }

  totalPrice(): number {
    const subtotal = Number(this.hardwarePrice || 0) + Number(this.softwarePrice || 0);
    return subtotal * (1 - Number(this.discountPercent || 0) / 100);
  }

  offerTotal(offer: ComboOffer): number {
    return (Number(offer.hardwarePrice) + Number(offer.softwarePrice)) * (1 - Number(offer.discountPercent || 0) / 100);
  }

  selectedMonths(): number {
    return this.plans().find(x => x.productPlanId === this.softwarePlanId)?.durationInMonths ?? 0;
  }

  isExpired(offer: ComboOffer): boolean { return new Date(offer.offerEndUtc).getTime() <= Date.now(); }

  offerStatus(offer: ComboOffer): string {
    if (this.isExpired(offer)) return 'Expired';
    if (!offer.isActive) return 'Inactive';
    if (new Date(offer.offerStartUtc).getTime() > Date.now()) return 'Scheduled';
    return 'Active';
  }

  private toLocalDateTime(value: string): string {
    const date = new Date(value);
    const offset = date.getTimezoneOffset() * 60_000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  }
}
