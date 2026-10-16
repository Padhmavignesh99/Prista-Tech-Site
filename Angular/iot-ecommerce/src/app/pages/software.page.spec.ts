import { signal } from '@angular/core';
import { ComboOffer, Product, SoftwareApp } from '../core/models';
import { SoftwarePageComponent } from './software.page';

describe('SoftwarePageComponent release carousel', () => {
  const app: SoftwareApp = {
    softwareAppId: 22, code: 'NEXUS', name: 'IoT Nexus', subtitle: 'Cloud tools', description: '',
    category: 'Software', price: 500, isNewRelease: true, isInstalled: false
  };
  const product: Product = {
    productId: 22, title: 'IoT Nexus', productCategoryId: 2, productCategoryName: 'Software', isApp: true,
    whatisit: '', keyFeatures: '', whereisused: '', shippingPrice: 0, discountPrice: 0, gstTax: 0,
    price: 450, sensorTypes: [], interfaceTypes: [], isHomeBanner: false, isSmallBanner: false,
    isAdvertisement: true, offerStartUtc: '2026-01-01T00:00:00Z', offerEndUtc: '2099-01-01T00:00:00Z',
    isOfferActive: true, showUserReviews: false, showUserReviewForm: false, isUpcoming: false,
    productPlans: [{ productPlanId: 3, productId: 22, planType: 'Individual', durationInMonths: 12,
      noOfLicensesAssigned: 1, price: 600, offerPrice: 450, effectivePrice: 450, isOfferActive: true,
      freePlan: false, planPoints: [], isActive: true }]
  };
  const combo: ComboOffer = {
    id: 9, hardwareProductId: 11, hardwareTitle: 'Direct IoT', hardwareShippingPrice: 0,
    hardwareGstTax: 18, softwarePlanId: 3, softwareProductId: 22, softwareTitle: 'IoT Nexus',
    durationInMonths: 12, planPoints: [], hardwarePrice: 1000, softwarePrice: 500,
    discountPercent: 10, offerStartUtc: '2026-01-01T00:00:00Z', offerEndUtc: '2099-01-01T00:00:00Z', isActive: true
  };

  function createComponent(): SoftwarePageComponent {
    const apps = { apps: signal([app]), isIndividualPlanSubscribed: () => false,
      isGroupPlanSubscribed: () => false, canViewFromSoftwarePage: () => true };
    return new SoftwarePageComponent(
      apps as never, {} as never, {} as never, { show: () => undefined } as never,
      { items: () => [], remove: () => undefined, addItem: () => undefined, addItems: () => undefined, addComboOffer: () => undefined } as never,
      { isAuthenticated: () => true } as never, { navigate: () => Promise.resolve(true), navigateByUrl: () => Promise.resolve(true) } as never
    );
  }

  it('combines software discounts and combo offers into one carousel', () => {
    const component = createComponent();
    component.softwareProducts.set([product]);
    component.comboOffers.set([combo]);

    expect(component.releaseSlides().map(slide => slide.kind)).toEqual(['offer', 'combo']);
    expect(component.advertisedPrice(product)).toBe(450);
    expect(component.comboPrice(combo)).toBe(1350);
  });

  it('wraps previous and next carousel navigation', () => {
    const component = createComponent();
    component.softwareProducts.set([product]);
    component.comboOffers.set([combo]);

    component.moveRelease(-1, false);
    expect(component.releaseIndex()).toBe(1);
    component.moveRelease(1, false);
    expect(component.releaseIndex()).toBe(0);
  });

  it('keeps multiple combo offers as separate carousel slides', () => {
    const component = createComponent();
    component.comboOffers.set([combo, { ...combo, id: 10, title: 'Second combo' }]);

    expect(component.releaseSlides().map(slide => slide.key)).toEqual(['combo-9', 'combo-10']);
    component.moveRelease(1, false);
    expect(component.releaseSlides()[component.releaseIndex()].key).toBe('combo-10');
    component.moveRelease(1, false);
    expect(component.releaseSlides()[component.releaseIndex()].key).toBe('combo-9');
  });

  it('shows a combo only from its start time until its end time', () => {
    const component = createComponent();
    component.softwareProducts.set([product]);
    component.comboOffers.set([combo]);

    component.now.set(Date.parse('2025-12-31T23:59:59Z'));
    expect(component.releaseSlides().some(slide => slide.kind === 'combo')).toBe(false);

    component.now.set(Date.parse(combo.offerStartUtc));
    expect(component.releaseSlides().some(slide => slide.kind === 'combo')).toBe(true);

    component.now.set(Date.parse(combo.offerEndUtc));
    expect(component.releaseSlides().some(slide => slide.kind === 'combo')).toBe(false);
  });

  it('keeps the product card grid visible', () => {
    const componentStyles = (SoftwarePageComponent as unknown as {
      ɵcmp: { styles: string[] };
    }).ɵcmp.styles.join('\n');

    expect(componentStyles).toMatch(/\.apps-grid[^\{]*\{[^}]*display:\s*grid/);
    expect(componentStyles).not.toMatch(/\.apps-grid[^\{]*\{[^}]*display:\s*none/);
    expect(componentStyles).toMatch(/\.release-card[^\{]*:not\(\.active-slide\)\s*\{\s*display:\s*none/);
  });
});
