import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ComboOffer, Product, ProductPlan } from '../core/models';

type HardwareRow = { productId: number; price: number | null };
type SoftwareRow = { productId: number; productPlanId: number; price: number | null };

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
          <label>Unique combo ID <small>Auto-incremented when the combo is created</small>
            <input name="code" [value]="editingId ? code : 'Assigned automatically'" readonly aria-readonly="true" /></label>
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
            <div class="group-title"><div><span class="step">2</span><h2>Software plans</h2><p>Add an available individual or group plan.</p></div>
              <button class="secondary" type="button" (click)="addSoftware()" [disabled]="!canAddSoftware()">+ Add software</button></div>
            @for (row of softwareRows; track $index; let i = $index) {
              <div class="item-row software-row">
                <label>Software<select [name]="'software-' + i" [(ngModel)]="row.productId" (ngModelChange)="row.productPlanId = 0" required>
                  <option [ngValue]="0">Select software</option>
                  @for (product of availableSoftware(i); track product.productId) { <option [ngValue]="product.productId">{{ product.title }}</option> }
                </select></label>
                <label>Plan<select [name]="'plan-' + i" [(ngModel)]="row.productPlanId" required>
                  <option [ngValue]="0">Select plan</option>
                  @for (plan of plansFor(row.productId); track plan.productPlanId) {
                    <option [ngValue]="plan.productPlanId">{{ plan.planType }} plan · {{ plan.durationInMonths }} months · {{ plan.effectivePrice | currency:'INR' }}</option>
                  }
                </select></label>
                <label>Offer price<input [name]="'software-price-' + i" type="number" min="0.01" step="0.01" [(ngModel)]="row.price" placeholder="₹" required /></label>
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
          <div class="total"><span>{{ itemCount() }} products · final combo price</span><strong>{{ totalPrice() | currency:'INR' }}</strong></div>
        </section>
        <div class="actions"><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : (editingId ? 'Update combo' : 'Create combo') }}</button>
          @if (editingId) { <button class="secondary" type="button" (click)="reset()">Cancel edit</button> }</div>
      </form>

      @if (message()) { <p class="message" role="status">{{ message() }}</p> }
      <section class="offers"><div class="list-heading"><h2>Saved combo offers</h2><span>{{ offers().length }} total</span></div>
        @for (offer of offers(); track offer.id) {
          <article class="offer"><div class="offer-main"><span class="code">{{ offer.code || ('COMBO-' + offer.id) }}</span>
            <h3>{{ offer.title || (offer.hardwareTitle + ' + ' + offer.softwareTitle) }}</h3>
            <p>{{ offer.hardwareItems?.length || 1 }} hardware + {{ offer.softwareItems?.length || 1 }} software · {{ offer.offerStartUtc | date:'mediumDate' }} — {{ offer.offerEndUtc | date:'mediumDate' }}</p></div>
            <div class="offer-price"><strong>{{ offerTotal(offer) | currency:'INR' }}</strong><span>{{ offer.discountPercent ? offer.discountPercent + '% off · ' : '' }}{{ offerStatus(offer) }}</span></div>
            <div class="offer-actions"><button type="button" (click)="edit(offer)">Edit</button><button type="button" (click)="toggle(offer)" [disabled]="isExpired(offer)">{{ isExpired(offer) ? 'Expired' : (offer.isActive ? 'Deactivate' : 'Activate') }}</button><button class="delete" type="button" (click)="requestDelete(offer)">Delete permanently</button></div>
          </article>
        } @empty { <p class="empty">No combo offers created yet.</p> }
      </section>

      @if (pendingDelete(); as offer) {
        <div class="modal-backdrop" (click)="cancelDelete()" (keydown.escape)="cancelDelete()">
          <section class="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-combo-title" (click)="$event.stopPropagation()">
            <div class="danger-icon" aria-hidden="true">!</div>
            <h2 id="delete-combo-title">Delete combo permanently?</h2>
            <p><strong>{{ offer.title }}</strong> ({{ offer.code || ('COMBO-' + offer.id) }}) will be permanently removed. This action cannot be undone.</p>
            @if (deleteError()) { <p class="delete-error" role="alert">{{ deleteError() }}</p> }
            <div class="modal-actions">
              <button type="button" (click)="cancelDelete()" [disabled]="deleting()">Cancel</button>
              <button class="danger" type="button" (click)="confirmDelete()" [disabled]="deleting()">{{ deleting() ? 'Deleting…' : 'Delete permanently' }}</button>
            </div>
          </section>
        </div>
      }
    </main>`,
  styles: [`
    :host{display:block;background:#f7f9fc;min-height:100vh;color:#162033}.wrap{max-width:1180px;margin:auto;padding:2rem 1rem 4rem}.back{color:#d92d20;font-weight:700;text-decoration:none}header{margin:1.4rem 0}.eyebrow,.code{color:#d92d20;font-size:.75rem;font-weight:900;letter-spacing:.1em}h1{margin:.3rem 0;font-size:clamp(2rem,4vw,3rem)}header p,.group-title p,.offer p{margin:.25rem 0;color:#68778b}form,.offers{background:#fff;border:1px solid #dfe6ef;border-radius:18px;box-shadow:0 10px 30px #22334a0d;overflow:hidden}.identity,.settings{display:grid;grid-template-columns:repeat(2,minmax(220px,1fr));gap:1rem;padding:1.35rem;background:#fbfcfe}.builder{display:grid;gap:1rem;padding:1.35rem}.group{border:1px solid #e0e6ee;border-radius:14px;padding:1rem}.group-title{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.8rem}.group-title>div{display:grid;grid-template-columns:auto 1fr;column-gap:.7rem}.group-title p{grid-column:2}.group-title h2{margin:0}.step{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#fff0ee;color:#d92d20;font-weight:900}.item-row{display:grid;grid-template-columns:minmax(220px,1fr) 180px auto;gap:.75rem;align-items:end;padding:.8rem;border-radius:10px;background:#f7f9fc;margin-top:.6rem}.software-row{grid-template-columns:minmax(180px,1fr) minmax(220px,1fr) 160px auto}label{display:grid;gap:.35rem;font-weight:700;font-size:.86rem}label small{color:#778496;font-weight:400}input,select{width:100%;box-sizing:border-box;padding:.7rem;border:1px solid #b9c5d3;border-radius:8px;background:white;color:#172033}input[readonly]{background:#eef2f6;color:#657489;cursor:not-allowed}.settings{grid-template-columns:repeat(4,minmax(150px,1fr));align-items:end;border-top:1px solid #e5eaf0}.check{display:flex;align-items:center;gap:.5rem}.check input{width:auto}.total{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;padding:1rem;border-radius:10px;background:#172033;color:#fff}.total strong{font-size:1.5rem}.actions{display:flex;gap:.7rem;padding:1.1rem 1.35rem}button{padding:.65rem .9rem;border:1px solid #c8d1dd;border-radius:8px;background:white;font-weight:800;cursor:pointer}button:disabled{opacity:.5;cursor:not-allowed}.primary,.danger{background:#d92d20;color:#fff;border-color:#d92d20}.secondary{color:#27364a}.remove,.delete{color:#b42318}.message{padding:.8rem 1rem;border-radius:9px;background:#fff4e5;color:#934f00}.offers{margin-top:1.4rem;padding:1.2rem}.list-heading,.offer{display:flex;align-items:center;justify-content:space-between;gap:1rem}.list-heading h2{margin:.2rem 0}.offer{padding:1rem 0;border-top:1px solid #e3e8ef}.offer-main{flex:1}.offer-main h3{margin:.25rem 0}.offer-price{display:grid;text-align:right}.offer-price span{color:#667589;font-size:.85rem}.offer-actions{display:flex;gap:.5rem;flex-wrap:wrap}.empty{text-align:center;color:#718096;padding:2rem}.modal-backdrop{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:1rem;background:#111827a8;backdrop-filter:blur(3px)}.confirm-modal{width:min(100%,440px);box-sizing:border-box;padding:1.6rem;border-radius:16px;background:#fff;box-shadow:0 24px 70px #10182866;text-align:center}.confirm-modal h2{margin:.75rem 0 .5rem}.confirm-modal p{margin:.25rem 0;color:#5d697a;line-height:1.55}.danger-icon{display:grid;place-items:center;width:44px;height:44px;margin:auto;border-radius:50%;background:#fee4e2;color:#b42318;font-size:1.5rem;font-weight:900}.modal-actions{display:flex;justify-content:flex-end;gap:.7rem;margin-top:1.4rem}.delete-error{padding:.65rem;border-radius:8px;background:#fff1f0;color:#b42318!important}@media(max-width:800px){.identity,.settings{grid-template-columns:1fr}.item-row,.software-row{grid-template-columns:1fr}.group-title,.offer{align-items:stretch;flex-direction:column}.offer-price{text-align:left}.offer-actions button{flex:1}.total{grid-column:auto}.modal-actions{flex-direction:column-reverse}}
  `]
})
export class AdminComboOffersPageComponent implements OnInit {
  readonly hardware = signal<Product[]>([]); readonly software = signal<Product[]>([]);
  readonly plans = signal<ProductPlan[]>([]); readonly offers = signal<ComboOffer[]>([]);
  readonly message = signal(''); readonly saving = signal(false); readonly deleting = signal(false);
  readonly pendingDelete = signal<ComboOffer | null>(null); readonly deleteError = signal('');
  editingId = 0; title = ''; code = ''; hardwareRows: HardwareRow[] = [{ productId: 0, price: null }];
  softwareRows: SoftwareRow[] = [{ productId: 0, productPlanId: 0, price: null }];
  discountPercent: number | null = null; offerStartLocal = ''; offerEndLocal = ''; isActive = true;

  constructor(private readonly api: ApiService) {}
  ngOnInit(): void {
    forkJoin({ products: this.api.getProducts(true), offers: this.api.getComboOffers(undefined, undefined, true) }).subscribe({ next: ({products, offers}) => {
      this.hardware.set(products.filter(x => x.isActive !== false && !x.isApp));
      const software = products.filter(x => x.isActive !== false && x.isApp); this.software.set(software); this.offers.set(offers);
      const loads = software.map(x => this.api.getProductPlans(x.productId));
      (loads.length ? forkJoin(loads) : of([] as ProductPlan[][])).subscribe(all => this.plans.set(all.flat().filter(x =>
        (x.planType === 'Individual' || x.planType === 'Group') && x.isActive !== false && x.durationInMonths > 0)));
    }, error: () => this.message.set('Unable to load combo offers.') });
  }
  plansFor(productId: number): ProductPlan[] { return this.plans().filter(x => x.productId === productId); }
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
  addSoftware(): void { if (this.canAddSoftware()) this.softwareRows.push({ productId: 0, productPlanId: 0, price: null }); }
  removeSoftware(i: number): void { if (this.softwareRows.length > 1) this.softwareRows.splice(i, 1); }
  edit(offer: ComboOffer): void {
    this.editingId = offer.id; this.title = offer.title || ''; this.code = offer.code || `COMBO-${offer.id}`;
    this.hardwareRows = (offer.hardwareItems?.length ? offer.hardwareItems : [{ productId: offer.hardwareProductId, price: offer.hardwarePrice }]).map(x => ({ productId: x.productId, price: x.price }));
    this.softwareRows = (offer.softwareItems?.length ? offer.softwareItems : [{ productId: offer.softwareProductId, productPlanId: offer.softwarePlanId, price: offer.softwarePrice }]).map(x => ({ productId: x.productId, productPlanId: x.productPlanId, price: x.price }));
    this.discountPercent = offer.discountPercent ?? null; this.offerStartLocal = this.toLocalDateTime(offer.offerStartUtc); this.offerEndLocal = this.toLocalDateTime(offer.offerEndUtc); this.isActive = offer.isActive;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  reset(): void { this.editingId = 0; this.title = this.code = ''; this.hardwareRows = [{ productId: 0, price: null }]; this.softwareRows = [{ productId: 0, productPlanId: 0, price: null }]; this.discountPercent = null; this.offerStartLocal = this.offerEndLocal = ''; this.isActive = true; }
  save(): void {
    const start = new Date(this.offerStartLocal); const end = new Date(this.offerEndLocal);
    const invalid = !this.title.trim() ||
      this.hardwareRows.some(x => !x.productId || !(Number(x.price) > 0)) || this.softwareRows.some(x => !x.productId || !x.productPlanId || !(Number(x.price) > 0)) ||
      new Set(this.hardwareRows.map(x => x.productId)).size !== this.hardwareRows.length || new Set(this.softwareRows.map(x => x.productId)).size !== this.softwareRows.length ||
      new Set(this.softwareRows.map(x => x.productPlanId)).size !== this.softwareRows.length ||
      !this.offerStartLocal || !this.offerEndLocal || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start >= end || end <= new Date() || (this.discountPercent != null && !(this.discountPercent > 0 && this.discountPercent <= 100));
    if (invalid) { this.message.set('Complete all fields, remove duplicate products or plans, and choose a valid future offer period.'); return; }
    this.saving.set(true); this.api.saveComboOffer({ title: this.title.trim(),
      hardwareItems: this.hardwareRows.map(x => ({ productId: x.productId, price: Number(x.price) })), softwareItems: this.softwareRows.map(x => ({ productPlanId: x.productPlanId, price: Number(x.price) })),
      discountPercent: this.discountPercent ?? undefined, offerStartUtc: start.toISOString(), offerEndUtc: end.toISOString(), isActive: this.isActive }, this.editingId || undefined).subscribe({
      next: () => { this.saving.set(false); this.message.set('Combo offer saved successfully.'); this.reset(); this.refresh(); },
      error: err => { this.saving.set(false); this.message.set(err.error?.title || err.error || 'Unable to save combo offer.'); }
    });
  }
  toggle(offer: ComboOffer): void {
    const hardwareItems = (offer.hardwareItems || []).map(x => ({ productId: x.productId, price: x.price }));
    const softwareItems = (offer.softwareItems || []).map(x => ({ productPlanId: x.productPlanId, price: x.price }));
    this.api.saveComboOffer({ title: offer.title || `Combo Offer ${offer.id}`, code: offer.code || `COMBO-${offer.id}`, hardwareItems, softwareItems,
      discountPercent: offer.discountPercent, offerStartUtc: offer.offerStartUtc, offerEndUtc: offer.offerEndUtc, isActive: !offer.isActive }, offer.id).subscribe({ next: () => this.refresh(), error: () => this.message.set('Unable to update combo offer.') });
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
  itemCount(): number { return this.hardwareRows.length + this.softwareRows.length; }
  totalPrice(): number { const subtotal = [...this.hardwareRows, ...this.softwareRows].reduce((sum, x) => sum + Number(x.price || 0), 0); return subtotal * (1 - Number(this.discountPercent || 0) / 100); }
  offerTotal(offer: ComboOffer): number { return (Number(offer.hardwarePrice) + Number(offer.softwarePrice)) * (1 - Number(offer.discountPercent || 0) / 100); }
  isExpired(offer: ComboOffer): boolean { return new Date(offer.offerEndUtc).getTime() <= Date.now(); }
  offerStatus(offer: ComboOffer): string { if (this.isExpired(offer)) return 'Expired'; if (!offer.isActive) return 'Inactive'; if (new Date(offer.offerStartUtc).getTime() > Date.now()) return 'Scheduled'; return 'Active'; }
  private toLocalDateTime(value: string): string { const date = new Date(value); return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }
}
