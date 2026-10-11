import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { ComboOffer, Product } from '../core/models';
import { ToastService } from '../core/toast.service';
import { WishlistService } from '../core/wishlist.service';
import { ComboOfferDetailPageComponent } from './combo-offer-detail.page';

describe('ComboOfferDetailPageComponent', () => {
  const offer: ComboOffer = {
    id: 7, hardwareProductId: 11, hardwareTitle: 'Direct IoT', hardwareShippingPrice: 25,
    hardwareGstTax: 18, softwarePlanId: 33, softwareProductId: 22, softwareTitle: 'IoT Nexus',
    durationInMonths: 3, planPoints: ['Secure cloud backup'], hardwarePrice: 200,
    softwarePrice: 200, discountPercent: 10, offerStartUtc: '2026-10-03T00:00:00Z',
    offerEndUtc: '2099-10-04T08:30:00Z', isActive: true,
    hardwareItems: [
      { productId: 11, title: 'Direct IoT', price: 100, shippingPrice: 25, gstTax: 18 },
      { productId: 12, title: 'Indirect IoT', price: 100, shippingPrice: 25, gstTax: 18 }
    ],
    softwareItems: [
      { productPlanId: 33, productId: 22, title: 'IoT Nexus', durationInMonths: 3, planType: 'Individual', planPoints: ['Secure cloud backup'], price: 100 },
      { productPlanId: 34, productId: 23, title: 'SPC', durationInMonths: 3, planType: 'Group', noOfLicensesAssigned: 10, planPoints: ['Team access'], price: 100 }
    ]
  };
  const product = (id: number, title: string, isApp: boolean): Product => ({
    productId: id, title, isApp, productCategoryId: 1, productCategoryName: isApp ? 'Software' : 'Hardware',
    whatisit: `${title} overview`, keyFeatures: `${title} features`, whereisused: `${title} use cases`,
    shippingPrice: 0, discountPrice: 0, gstTax: 18, price: 200, sensorTypes: [], interfaceTypes: [],
    isHomeBanner: false, isSmallBanner: false, isAdvertisement: false, isOfferActive: false,
    showUserReviews: false, showUserReviewForm: false, isUpcoming: false, productPlans: []
  });

  it('renders both included products, the combo price, and purchase actions on one page', () => {
    TestBed.configureTestingModule({
      imports: [ComboOfferDetailPageComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '7' }) } } },
        { provide: ApiService, useValue: {
          getComboOffers: () => of([offer]),
          getProductById: (id: number) => of(product(id, ({ 11: 'Direct IoT', 12: 'Indirect IoT', 22: 'IoT Nexus', 23: 'SPC' } as Record<number, string>)[id], id >= 22))
        } },
        { provide: CartService, useValue: { addComboItems: vi.fn() } },
        { provide: WishlistService, useValue: { items: () => [], addComboOffer: vi.fn(), remove: vi.fn() } },
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
        { provide: ToastService, useValue: { show: vi.fn() } },
        { provide: Location, useValue: { back: vi.fn() } }
      ]
    });

    const fixture = TestBed.createComponent(ComboOfferDetailPageComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';

    expect(text).toContain('Direct IoT');
    expect(text).toContain('Indirect IoT');
    expect(text).toContain('IoT Nexus');
    expect(text).toContain('SPC');
    expect(text).toContain('4 products. One complete offer.');
    expect(text).toContain('group plan');
    expect(text).toContain('Combo offer price');
    expect(text).toContain('Add to Cart');
    expect(text).toContain('Add to Wishlist');
    expect(fixture.nativeElement.querySelectorAll('.included-card').length).toBe(4);
    fixture.destroy();
  });
});
