import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ComboOffer, Product, ProductPlan } from '../core/models';

type HardwareRow = { productId: number; price: number | null };
type SoftwareRow = {
  productId: number;
  individualPlanId: number;
  individualPrice: number | null;
  groupPlanId: number;
  groupPrice: number | null;
};

@Component({
  selector: 'app-admin-combo-offers', standalone: true,
  imports: [FormsModule, CurrencyPipe, DatePipe, RouterLink],
  template: `
    <main class="wrap">
      <a class="back" routerLink="/admin" [queryParams]="{tab:'products'}">← Back to products</a>
      <header><div><span class="eyebrow">COMBO OFFER MANAGER</span><h1>Create a multi-product combo</h1>
        <p>Bundle one or more hardware products with one or more software plans.</p></div></header>

      <form (ngSubmit)="save()">
        <section class="identity">
          <label>Combo title <small>A clear customer-facing name</small>
            <input name="title" maxlength="160" [(ngModel)]="title" placeholder="Smart Factory Starter Bundle" required /></label>
        </section>

        <section class="builder">
          <div class="group">
            <div class="group-title"><div><span class="step">1</span><h2>Hardware products</h2><p>Add at least one product.</p></div>
              <button class="secondary" type="button" (click)="addHardware()" [disabled]="!canAddHardware()">+ Add hardware</button></div>
            @for (row of hardwareRows; track $index; let i = $index) {
              <div class="item-row">
                <label>Product<select [name]="'hardware-' + i" [(ngModel)]="row.productId" required>
                  <option [ngValue]="0">Select hardware</option>
                  @for (product of availableHardware(i); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}</option> }
                </select></label>
                <label>Offer price<input [name]="'hardware-price-' + i" type="number" min="0.01" step="0.01" [(ngModel)]="row.price" placeholder="₹" required /></label>
                <button class="remove" type="button" (click)="removeHardware(i)" [disabled]="hardwareRows.length === 1" aria-label="Remove hardware">Remove</button>
              </div>
            }
          </div>

          <div class="group">
            <div class="group-title"><div><span class="step">2</span><h2>Software plans</h2><p>Select an Individual plan, a Group plan, or both for each software product.</p></div>
              <button class="secondary" type="button" (click)="addSoftware()" [disabled]="!canAddSoftware()">+ Add software</button></div>
            @for (row of softwareRows; track $index; let i = $index) {
              <div class="item-row software-row">
                <label>Software product<select [name]="'software-' + i" [(ngModel)]="row.productId" (ngModelChange)="onSoftwareChange(row)" required>
                  <option [ngValue]="0">Select software</option>
                  @for (product of availableSoftware(i); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}</option> }
                </select></label>
                <div class="plan-choice individual-plan">
                  <h3>Individual plan <small>Optional</small></h3>
                  <label>Plan<select [name]="'individual-plan-' + i" [(ngModel)]="row.individualPlanId" (ngModelChange)="onPlanChange(row, 'individual')" [disabled]="!row.productId">
                    <option [ngValue]="0">No Individual plan</option>
                    @for (plan of plansFor(row.productId, 'Individual'); track plan.productPlanId) {
                      <option [ngValue]="plan.productPlanId">{{ plan.durationInMonths }} months · {{ plan.effectivePrice | currency:'INR' }}</option>
                    }
                  </select></label>
                  <label>Offer price<input [name]="'individual-price-' + i" type="number" min="0.01" step="0.01" [(ngModel)]="row.individualPrice" placeholder="₹" [disabled]="!row.individualPlanId" [required]="!!row.individualPlanId" /></label>
                </div>
                <div class="plan-choice group-plan">
                  <h3>Group plan <small>Optional</small></h3>
                  <label>Plan<select [name]="'group-plan-' + i" [(ngModel)]="row.groupPlanId" (ngModelChange)="onPlanChange(row, 'group')" [disabled]="!row.productId">
                    <option [ngValue]="0">No Group plan</option>
                    @for (plan of plansFor(row.productId, 'Group'); track plan.productPlanId) {
                      <option [ngValue]="plan.productPlanId">{{ plan.durationInMonths }} months · {{ plan.noOfLicensesAssigned }} licenses · {{ plan.effectivePrice | currency:'INR' }}</option>
                    }
                  </select></label>
                  <label>Offer price<input [name]="'group-price-' + i" type="number" min="0.01" step="0.01" [(ngModel)]="row.groupPrice" placeholder="₹" [disabled]="!row.groupPlanId" [required]="!!row.groupPlanId" /></label>
                </div>
                <button class="remove" type="button" (click)="removeSoftware(i)" [disabled]="softwareRows.length === 1" aria-label="Remove software">Remove</button>
              </div>
            }
          </div>
        </section>

        <section class="settings">
          <label>Discount (%) <small>Optional</small><input name="discount" type="number" min="0.01" max="100" step="0.01" [(ngModel)]="discountPercent" placeholder="No discount" /></label>
          <label>Offer starts<input name="offerStart" type="datetime-local" [(ngModel)]="offerStartLocal" required /></label>
          <label>Offer ends<input name="offerEnd" type="datetime-local" [(ngModel)]="offerEndLocal" required /></label>
          <label class="check"><input name="active" type="checkbox" [(ngModel)]="isActive" /> Active</label>
          <div class="total"><span class="total-label"><b>{{ selectedProductCount() }}</b> {{ selectedProductCount() === 1 ? 'product' : 'products' }} <i>·</i> Final combo price</span><strong>{{ totalPrice() | currency:'INR' }}</strong></div>
        </section>
        <div class="actions"><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : (editingId ? 'Update combo' : 'Create combo') }}</button>
          @if (editingId) { <button class="secondary" type="button" (click)="reset()">Cancel edit</button> }</div>
      </form>

      @if (message()) { <p class="message" role="status">{{ message() }}</p> }
      <section class="offers"><div class="list-heading"><h2>Saved combo offers</h2><span>{{ offers().length }} total</span></div>
        @for (offer of offers(); track offer.id) {
          <article class="offer"><div class="offer-main"><span class="code">{{ offer.code || ('COMBO-' + offer.id) }}</span>
            <h3>{{ offer.title || (offer.hardwareTitle + ' + ' + offer.softwareTitle) }}</h3>
            <p>{{ offer.hardwareItems?.length || 1 }} hardware + {{ softwareProductCount(offer) }} software · {{ softwarePlanCount(offer) }} {{ softwarePlanCount(offer) === 1 ? 'plan' : 'plans' }} · {{ offer.offerStartUtc | date:'mediumDate' }} — {{ offer.offerEndUtc | date:'mediumDate' }}</p></div>
            <div class="offer-price"><strong>{{ offerTotal(offer) | currency:'INR' }}</strong><span>{{ offer.discountPercent ? offer.discountPercent + '% off · ' : '' }}{{ offerStatus(offer) }}</span></div>
            <div class="offer-actions"><button type="button" (click)="edit(offer)">Edit</button><button type="button" (click)="toggle(offer)">{{ isExpired(offer) ? 'Republish for 30 days' : (offer.isActive ? 'Deactivate' : 'Activate') }}</button><button class="delete" type="button" (click)="requestDelete(offer)">Delete permanently</button></div>
          </article>
        } @empty { <p class="empty">No combo offers created yet.</p> }
      </section>

      @if (pendingDelete(); as offer) {
        <div class="modal-backdrop" (click)="cancelDelete()" (keydown.escape)="cancelDelete()">
          <div class="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-combo-title" (click)="$event.stopPropagation()">
            <div class="danger-icon" aria-hidden="true">!</div>
            <h2 id="delete-combo-title">Delete combo permanently?</h2>
            <p><strong>{{ offer.title }}</strong> ({{ offer.code || ('COMBO-' + offer.id) }}) will be permanently removed. This action cannot be undone.</p>
            @if (deleteError()) { <p class="delete-error" role="alert">{{ deleteError() }}</p> }
            <div class="modal-actions">
              <button type="button" (click)="cancelDelete()" [disabled]="deleting()">Cancel</button>
              <button class="danger" type="button" (click)="confirmDelete()" [disabled]="deleting()">{{ deleting() ? 'Deleting…' : 'Delete permanently' }}</button>
            </div>
          </div>
        </div>
      }
    </main>`,
  styles: [`
    :host{display:block;background:#f7f9fc;min-height:100vh;color:#162033}.wrap{max-width:1180px;margin:auto;padding:2rem 1rem 4rem}.back{color:#d92d20;font-weight:700;text-decoration:none}header{margin:1.4rem 0}.eyebrow,.code{color:#d92d20;font-size:.75rem;font-weight:900;letter-spacing:.1em}h1{margin:.3rem 0;font-size:clamp(2rem,4vw,3rem)}header p,.group-title p,.offer p{margin:.25rem 0;color:#68778b}form,.offers{background:#fff;border:1px solid #dfe6ef;border-radius:18px;box-shadow:0 10px 30px #22334a0d;overflow:hidden}.identity,.settings{display:grid;gap:1rem;padding:1.35rem;background:#fbfcfe}.identity{grid-template-columns:minmax(0,1fr)}.builder{display:grid;gap:1rem;padding:1.35rem}.group{border:1px solid #e0e6ee;border-radius:14px;padding:1rem}.group-title{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.8rem}.group-title>div{display:grid;grid-template-columns:auto 1fr;column-gap:.7rem}.group-title p{grid-column:2}.group-title h2{margin:0}.step{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fff0ee;color:#d92d20;font-weight:900}.item-row{display:grid;grid-template-columns:minmax(220px,1fr) 180px auto;gap:.75rem;align-items:end;padding:.8rem;border-radius:10px;background:#f7f9fc;margin-top:.6rem}.software-row{grid-template-columns:minmax(180px,.7fr) repeat(2,minmax(250px,1fr)) auto;align-items:stretch}.software-row>label{align-self:center}.plan-choice{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,.45fr);gap:.6rem;padding:.8rem;border:1px solid #dce4ef;border-radius:12px;background:#fff}.plan-choice h3{grid-column:1/-1;margin:0;font-size:.9rem}.plan-choice h3 small{margin-left:.35rem;color:#778496;font-weight:500}.individual-plan{border-top:4px solid #3978d4}.group-plan{border-top:4px solid #7a55c7}label{display:grid;gap:.35rem;font-weight:700;font-size:.86rem}label small{color:#778496;font-weight:400}input,select{width:100%;box-sizing:border-box;padding:.7rem;border:1px solid #b9c5d3;border-radius:8px;background:white;color:#172033}input:disabled,select:disabled{background:#eef2f6;color:#657489;cursor:not-allowed}.settings{grid-template-columns:repeat(4,minmax(150px,1fr));align-items:end;border-top:1px solid #e5eaf0}.check{display:flex;align-items:center;gap:.5rem}.check input{width:auto}.total{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding:1rem;border:1px solid #253a5c;border-radius:10px;background:#172033;color:#fff}.total-label,.total-label b,.total-label i{color:#fff!important;font-style:normal}.total-label{font-size:1rem;font-weight:700;letter-spacing:.01em}.total-label b{font-size:1.15rem}.total strong{color:#fff!important;font-size:1.5rem}.actions{display:flex;gap:.7rem;padding:1.1rem 1.35rem}button{padding:.65rem .9rem;border:1px solid #c8d1dd;border-radius:8px;background:white;font-weight:800;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}.primary,.danger{background:#d92d20;color:#fff;border-color:#d92d20}.secondary{color:#27364a}.remove,.delete{color:#b42318}.message{padding:.8rem 1rem;border-radius:9px;background:#fff4e5;color:#934f00}.offers{margin-top:1.4rem;padding:1.2rem}.list-heading,.offer{display:flex;align-items:center;justify-content:space-between;gap:1rem}.list-heading h2{margin:.2rem 0}.offer{padding:1rem 0;border-top:1px solid #e3e8ef}.offer-main{flex:1}.offer-main h3{margin:.25rem 0}.offer-price{display:grid;text-align:right}.offer-price span{color:#667589;font-size:.85rem}.offer-actions{display:flex;gap:.5rem;flex-wrap:wrap}.empty{text-align:center;color:#718096;padding:2rem}.modal-backdrop{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:1rem;background:#111827a8;backdrop-filter:blur(3px)}:host .modal-backdrop>.confirm-modal{position:relative;z-index:1;isolation:isolate;display:block;width:min(100%,440px);box-sizing:border-box;padding:1.6rem;overflow:hidden;border:1px solid #d7dee8!important;border-radius:16px;background-color:#fff!important;color:#162033!important;box-shadow:0 24px 70px #10182866!important;opacity:1!important;text-align:center}:host .confirm-modal h2{margin:.75rem 0 .5rem;color:#162033!important}:host .confirm-modal p{margin:.25rem 0;color:#5d697a!important;line-height:1.55}.danger-icon{display:grid;place-items:center;width:44px;height:44px;margin:auto;border-radius:50%;background:#fee4e2;color:#b42318;font-size:1.5rem;font-weight:900}.modal-actions{display:flex;justify-content:flex-end;gap:.7rem;margin-top:1.4rem}.delete-error{padding:.65rem;border-radius:8px;background:#fff1f0;color:#b42318!important}@media(max-width:1050px){.software-row{grid-template-columns:1fr 1fr}.software-row>.remove{grid-column:1/-1}.software-row>label{align-self:stretch}}@media(max-width:800px){.identity,.settings{grid-template-columns:1fr}.item-row,.software-row{grid-template-columns:1fr}.plan-choice{grid-template-columns:1fr}.plan-choice h3,.software-row>.remove{grid-column:auto}.group-title,.offer{align-items:stretch;flex-direction:column}.offer-price{text-align:left}.offer-actions button{flex:1}.total{grid-column:auto;align-items:flex-start;flex-direction:column}.modal-actions{flex-direction:column-reverse}}
  `]
})
export class AdminComboOffersPageComponent implements OnInit {
  readonly hardware = signal<Product[]>([]); readonly software = signal<Product[]>([]);
  readonly plans = signal<ProductPlan[]>([]); readonly offers = signal<ComboOffer[]>([]);
  readonly message = signal(''); readonly saving = signal(false); readonly deleting = signal(false);
  readonly pendingDelete = signal<ComboOffer | null>(null); readonly deleteError = signal('');
  editingId = 0; title = ''; hardwareRows: HardwareRow[] = [{ productId: 0, price: null }];
  softwareRows: SoftwareRow[] = [this.emptySoftwareRow()];
  discountPercent: number | null = null; offerStartLocal = ''; offerEndLocal = ''; isActive = true;

  constructor(private readonly api: ApiService) { this.setDefaultSchedule(); }
  ngOnInit(): void {
    forkJoin({ products: this.api.getProducts(true), offers: this.api.getComboOffers(undefined, undefined, true) }).subscribe({ next: ({products, offers}) => {
      this.hardware.set(products.filter(x => x.isActive !== false && !x.isApp));
      const software = products.filter(x => x.isActive !== false && x.isApp); this.software.set(software); this.offers.set(offers);
      const loads = software.map(x => this.api.getProductPlans(x.productId));
      (loads.length ? forkJoin(loads) : of([] as ProductPlan[][])).subscribe(all => this.plans.set(all.flat().filter(x =>
        (x.planType === 'Individual' || x.planType === 'Group') && x.isActive !== false && x.durationInMonths > 0)));
    }, error: () => this.message.set('Unable to load combo offers.') });
  }
  plansFor(productId: number, planType: 'Individual' | 'Group'): ProductPlan[] {
    return this.plans().filter(x => x.productId === productId && x.planType === planType);
  }
  availableHardware(rowIndex: number): Product[] {
    const selectedElsewhere = new Set(this.hardwareRows.filter((_, index) => index !== rowIndex).map(row => row.productId).filter(Boolean));
    return this.hardware().filter(product => !selectedElsewhere.has(product.productId));
  }
  availableSoftware(rowIndex: number): Product[] {
    const selectedElsewhere = new Set(this.softwareRows.filter((_, index) => index !== rowIndex).map(row => row.productId).filter(Boolean));
    return this.software().filter(product => !selectedElsewhere.has(product.productId));
  }
  canAddHardware(): boolean { return this.hardwareRows.length < this.hardware().length; }
  canAddSoftware(): boolean { return this.softwareRows.length < this.software().length; }
  addHardware(): void { if (this.canAddHardware()) this.hardwareRows.push({ productId: 0, price: null }); }
  removeHardware(i: number): void { if (this.hardwareRows.length > 1) this.hardwareRows.splice(i, 1); }
  addSoftware(): void { if (this.canAddSoftware()) this.softwareRows.push(this.emptySoftwareRow()); }
  removeSoftware(i: number): void { if (this.softwareRows.length > 1) this.softwareRows.splice(i, 1); }
  onSoftwareChange(row: SoftwareRow): void {
    row.individualPlanId = 0; row.individualPrice = null;
    row.groupPlanId = 0; row.groupPrice = null;
  }
  onPlanChange(row: SoftwareRow, kind: 'individual' | 'group'): void {
    if (kind === 'individual' && !row.individualPlanId) row.individualPrice = null;
    if (kind === 'group' && !row.groupPlanId) row.groupPrice = null;
  }
  edit(offer: ComboOffer): void {
    this.editingId = offer.id; this.title = offer.title || '';
    this.hardwareRows = (offer.hardwareItems?.length ? offer.hardwareItems : [{ productId: offer.hardwareProductId, price: offer.hardwarePrice }]).map(x => ({ productId: x.productId, price: x.price }));
    const softwareItems = offer.softwareItems?.length ? offer.softwareItems : [{
      productId: offer.softwareProductId, productPlanId: offer.softwarePlanId, price: offer.softwarePrice,
      planType: offer.planType
    }];
    const softwareByProduct = new Map<number, SoftwareRow>();
    for (const item of softwareItems) {
      const row = softwareByProduct.get(item.productId) ?? { ...this.emptySoftwareRow(), productId: item.productId };
      const planType = item.planType ?? this.plans().find(plan => plan.productPlanId === item.productPlanId)?.planType;
      if (planType === 'Group') { row.groupPlanId = item.productPlanId; row.groupPrice = item.price; }
      else { row.individualPlanId = item.productPlanId; row.individualPrice = item.price; }
      softwareByProduct.set(item.productId, row);
    }
    this.softwareRows = [...softwareByProduct.values()];
    if (!this.softwareRows.length) this.softwareRows = [this.emptySoftwareRow()];
    this.discountPercent = offer.discountPercent ?? null; this.offerStartLocal = this.toLocalDateTime(offer.offerStartUtc); this.offerEndLocal = this.toLocalDateTime(offer.offerEndUtc); this.isActive = offer.isActive;
    if (this.isExpired(offer)) { this.isActive = true; this.setDefaultSchedule(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  reset(): void { this.editingId = 0; this.title = ''; this.hardwareRows = [{ productId: 0, price: null }]; this.softwareRows = [this.emptySoftwareRow()]; this.discountPercent = null; this.isActive = true; this.setDefaultSchedule(); }
  save(): void {
    const start = new Date(this.offerStartLocal); const end = new Date(this.offerEndLocal);
    const softwareItems = this.selectedSoftwareItems();
    const invalid = !this.title.trim() ||
      this.hardwareRows.some(x => !x.productId || !(Number(x.price) > 0)) || this.softwareRows.some(x => !x.productId ||
        (!x.individualPlanId && !x.groupPlanId) || (x.individualPlanId > 0 && !(Number(x.individualPrice) > 0)) ||
        (x.groupPlanId > 0 && !(Number(x.groupPrice) > 0))) ||
      new Set(this.hardwareRows.map(x => x.productId)).size !== this.hardwareRows.length || new Set(this.softwareRows.map(x => x.productId)).size !== this.softwareRows.length ||
      !softwareItems.length || new Set(softwareItems.map(x => x.productPlanId)).size !== softwareItems.length ||
      !this.offerStartLocal || !this.offerEndLocal || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start >= end || end <= new Date() || (this.discountPercent != null && !(this.discountPercent > 0 && this.discountPercent <= 100));
    if (invalid) { this.message.set('Complete all fields, choose at least one software plan per product, remove duplicates, and choose a valid future offer period.'); return; }
    this.saving.set(true); this.api.saveComboOffer({ title: this.title.trim(),
      hardwareItems: this.hardwareRows.map(x => ({ productId: x.productId, price: Number(x.price) })), softwareItems,
      discountPercent: this.discountPercent ?? undefined, offerStartUtc: start.toISOString(), offerEndUtc: end.toISOString(), isActive: this.isActive }, this.editingId || undefined).subscribe({
      next: saved => {
        const publishedNow = this.isActive && start.getTime() <= Date.now();
        this.offers.update(items => [saved, ...items.filter(item => item.id !== saved.id)]);
        this.saving.set(false);
        this.reset();
        this.message.set(publishedNow
          ? 'Combo offer saved and published. It is now visible on the Home, Products, Software, and matching product detail pages.'
          : 'Combo offer saved. It will appear on storefront pages when it is active and its schedule begins.');
      },
      error: err => { this.saving.set(false); this.message.set(err.error?.title || err.error || 'Unable to save combo offer.'); }
    });
  }
  toggle(offer: ComboOffer): void {
    const hardwareItems = (offer.hardwareItems || []).map(x => ({ productId: x.productId, price: x.price }));
    const softwareItems = (offer.softwareItems || []).map(x => ({ productPlanId: x.productPlanId, price: x.price }));
    const expired = this.isExpired(offer);
    const start = expired ? new Date(Date.now() - 5 * 60_000).toISOString() : offer.offerStartUtc;
    const end = expired ? new Date(Date.now() + 30 * 24 * 60 * 60_000).toISOString() : offer.offerEndUtc;
    this.api.saveComboOffer({ title: offer.title || `Combo Offer ${offer.id}`, code: offer.code || `COMBO-${offer.id}`, hardwareItems, softwareItems,
      discountPercent: offer.discountPercent, offerStartUtc: start, offerEndUtc: end, isActive: expired || !offer.isActive }, offer.id).subscribe({
        next: () => { this.message.set(expired ? 'Combo offer republished and visible on storefront offer sections.' : 'Combo offer status updated.'); this.refresh(); },
        error: () => this.message.set('Unable to update combo offer.')
      });
  }
  requestDelete(offer: ComboOffer): void { this.deleteError.set(''); this.pendingDelete.set(offer); }
  cancelDelete(): void { if (!this.deleting()) this.pendingDelete.set(null); }
  confirmDelete(): void {
    const offer = this.pendingDelete(); if (!offer || this.deleting()) return;
    this.deleting.set(true); this.deleteError.set('');
    this.api.deleteComboOffer(offer.id).subscribe({
      next: () => { this.deleting.set(false); this.pendingDelete.set(null); if (this.editingId === offer.id) this.reset(); this.message.set('Combo offer deleted permanently.'); this.refresh(); },
      error: err => { this.deleting.set(false); this.deleteError.set(err.error?.title || err.error || 'Unable to delete this combo offer.'); }
    });
  }
  private refresh(): void { this.api.getComboOffers(undefined, undefined, true).subscribe(x => this.offers.set(x)); }
  selectedProductCount(): number {
    return new Set(this.hardwareRows.map(row => `h-${row.productId}`).filter(id => !id.endsWith('-0'))).size +
      new Set(this.softwareRows.map(row => `s-${row.productId}`).filter(id => !id.endsWith('-0'))).size;
  }
  totalPrice(): number {
    const hardwareTotal = this.hardwareRows.reduce((sum, row) => sum + Number(row.price || 0), 0);
    const softwareTotal = this.selectedSoftwareItems().reduce((sum, item) => sum + Number(item.price || 0), 0);
    return (hardwareTotal + softwareTotal) * (1 - Number(this.discountPercent || 0) / 100);
  }
  softwareProductCount(offer: ComboOffer): number {
    return new Set((offer.softwareItems?.length ? offer.softwareItems.map(item => item.productId) : [offer.softwareProductId])).size;
  }
  softwarePlanCount(offer: ComboOffer): number { return offer.softwareItems?.length || 1; }
  offerTotal(offer: ComboOffer): number { return (Number(offer.hardwarePrice) + Number(offer.softwarePrice)) * (1 - Number(offer.discountPercent || 0) / 100); }
  isExpired(offer: ComboOffer): boolean { return new Date(offer.offerEndUtc).getTime() <= Date.now(); }
  offerStatus(offer: ComboOffer): string { if (this.isExpired(offer)) return 'Expired'; if (!offer.isActive) return 'Inactive'; if (new Date(offer.offerStartUtc).getTime() > Date.now()) return 'Scheduled'; return 'Active'; }
  private setDefaultSchedule(): void {
    const start = new Date(Date.now() - 5 * 60_000);
    const end = new Date(Date.now() + 30 * 24 * 60 * 60_000);
    this.offerStartLocal = this.toLocalDateTime(start.toISOString());
    this.offerEndLocal = this.toLocalDateTime(end.toISOString());
  }
  private emptySoftwareRow(): SoftwareRow {
    return { productId: 0, individualPlanId: 0, individualPrice: null, groupPlanId: 0, groupPrice: null };
  }
  private selectedSoftwareItems(): Array<{ productPlanId: number; price: number }> {
    return this.softwareRows.flatMap(row => [
      ...(row.individualPlanId ? [{ productPlanId: row.individualPlanId, price: Number(row.individualPrice) }] : []),
      ...(row.groupPlanId ? [{ productPlanId: row.groupPlanId, price: Number(row.groupPrice) }] : [])
    ]);
  }
  private toLocalDateTime(value: string): string { const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }
}
