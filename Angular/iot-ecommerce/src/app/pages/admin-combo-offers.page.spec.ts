import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ComboOffer } from '../core/models';
import { AdminComboOffersPageComponent } from './admin-combo-offers.page';

describe('AdminComboOffersPageComponent publication', () => {
  it('defaults a new active offer to a live schedule and confirms storefront publication', () => {
    const saved = { id: 42, title: 'Factory launch kit', code: 'COMBO-42' } as ComboOffer;
    const api = {
      saveComboOffer: vi.fn(() => of(saved)),
      getComboOffers: vi.fn(() => of([saved]))
    } as unknown as ApiService;
    const component = new AdminComboOffersPageComponent(api);

    expect(new Date(component.offerStartLocal).getTime()).toBeLessThanOrEqual(Date.now());
    expect(new Date(component.offerEndLocal).getTime()).toBeGreaterThan(Date.now());
    expect(component.isActive).toBe(true);

    component.title = 'Factory launch kit';
    component.hardwareRows = [{ productId: 1, price: 900 }];
    component.softwareRows = [{
      productId: 10, individualPlanId: 20, individualPrice: 250,
      groupPlanId: 21, groupPrice: 450
    }];
    component.save();

    expect(api.saveComboOffer).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Factory launch kit',
      isActive: true,
      softwareItems: [
        { productPlanId: 20, price: 250 },
        { productPlanId: 21, price: 450 }
      ]
    }), undefined);
    expect(component.message()).toContain('saved and published');
    expect(component.message()).toContain('Home, Products, Software');
    expect(component.offers()).toEqual([saved]);
    expect(api.getComboOffers).not.toHaveBeenCalled();
  });

  it('counts software once when the same product includes both plan types', () => {
    const component = new AdminComboOffersPageComponent({} as ApiService);
    component.hardwareRows = [{ productId: 1, price: 900 }];
    component.softwareRows = [{
      productId: 10, individualPlanId: 20, individualPrice: 250,
      groupPlanId: 21, groupPrice: 450
    }];

    expect(component.selectedProductCount()).toBe(2);
    expect(component.totalPrice()).toBe(1600);
  });

  it('republishes an expired active offer with a new live window', () => {
    const expired = {
      id: 2, title: 'Combo Offer', code: 'COMBO-2', isActive: true,
      offerStartUtc: '2026-10-08T16:30:00Z', offerEndUtc: '2026-10-09T17:30:00Z',
      hardwareProductId: 1, hardwareTitle: 'Gateway', hardwareShippingPrice: 0, hardwareGstTax: 18,
      softwareProductId: 10, softwarePlanId: 20, softwareTitle: 'Monitor', durationInMonths: 12,
      planPoints: [], hardwarePrice: 900, softwarePrice: 250,
      hardwareItems: [{ productId: 1, title: 'Gateway', price: 900, shippingPrice: 0, gstTax: 18 }],
      softwareItems: [{ productId: 10, productPlanId: 20, title: 'Monitor', price: 250, durationInMonths: 12, planPoints: [] }]
    } as ComboOffer;
    const api = {
      saveComboOffer: vi.fn(() => of(expired)),
      getComboOffers: vi.fn(() => of([expired]))
    } as unknown as ApiService;
    const component = new AdminComboOffersPageComponent(api);

    component.toggle(expired);

    const payload = vi.mocked(api.saveComboOffer).mock.calls[0][0];
    expect(payload.isActive).toBe(true);
    expect(new Date(payload.offerStartUtc).getTime()).toBeLessThanOrEqual(Date.now());
    expect(new Date(payload.offerEndUtc).getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60_000);
    expect(component.message()).toContain('republished and visible');
  });

  it('renders the delete confirmation inside an opaque white bordered card', async () => {
    const pending = {
      id: 7, title: 'Delete me', code: 'COMBO-7', isActive: true,
      offerStartUtc: '2026-01-01T00:00:00Z', offerEndUtc: '2027-01-01T00:00:00Z'
    } as ComboOffer;

    await TestBed.configureTestingModule({
      imports: [AdminComboOffersPageComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getProducts: () => of([]), getComboOffers: () => of([]) } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminComboOffersPageComponent);
    fixture.componentInstance.pendingDelete.set(pending);
    fixture.componentInstance.hardwareRows = [{ productId: 1, price: 900 }];
    fixture.componentInstance.softwareRows = [{
      productId: 10, individualPlanId: 20, individualPrice: 250,
      groupPlanId: 21, groupPrice: 450
    }];
    fixture.detectChanges();

    const modal = fixture.nativeElement.querySelector('.confirm-modal') as HTMLElement;
    const style = getComputedStyle(modal);
    expect(modal).toBeTruthy();
    expect(style.backgroundColor).toBe('rgb(255, 255, 255)');
    expect(style.borderTopStyle).toBe('solid');
    expect(style.boxShadow).not.toBe('none');
    expect(fixture.nativeElement.querySelector('input[name="code"]')).toBeNull();
    expect(getComputedStyle(fixture.nativeElement.querySelector('.total-label')).color).toBe('rgb(255, 255, 255)');
    expect(fixture.nativeElement.querySelector('.total-label').textContent).toContain('2 products');
    expect(fixture.nativeElement.querySelectorAll('.plan-choice')).toHaveLength(2);
    expect(fixture.nativeElement.textContent).toContain('Individual plan');
    expect(fixture.nativeElement.textContent).toContain('Group plan');
  });
});
