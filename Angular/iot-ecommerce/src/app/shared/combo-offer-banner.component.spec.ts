import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ComboOffer } from '../core/models';
import { ComboOfferBannerComponent } from './combo-offer-banner.component';

describe('ComboOfferBannerComponent carousel', () => {
  const offer = (id: number, title: string): ComboOffer => ({
    id, title, hardwareProductId: 1, hardwareTitle: 'Device', hardwareShippingPrice: 0,
    hardwareGstTax: 18, softwarePlanId: 2, softwareProductId: 2, softwareTitle: 'App',
    durationInMonths: 12, planPoints: [], hardwarePrice: 1000, softwarePrice: 500,
    discountPercent: 10, offerStartUtc: '2020-01-01T00:00:00Z',
    offerEndUtc: '2099-01-01T00:00:00Z', isActive: true
  });

  it('shows one offer at a time and navigates through all offers', async () => {
    await TestBed.configureTestingModule({
      imports: [ComboOfferBannerComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getComboOffers: () => of([offer(1, 'First bundle'), offer(2, 'Second bundle')]) } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(ComboOfferBannerComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.combo-offer-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.combo-offer-card').textContent).toContain('First bundle');

    fixture.nativeElement.querySelector('[aria-label="Next combo offer"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.combo-offer-card')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('.combo-offer-card').textContent).toContain('Second bundle');

    fixture.nativeElement.querySelector('[aria-label="Next combo offer"]').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.combo-offer-card').textContent).toContain('First bundle');
  });

  it('keeps the offer section visible when there are no active offers', async () => {
    await TestBed.configureTestingModule({
      imports: [ComboOfferBannerComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: { getComboOffers: () => of([]) } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(ComboOfferBannerComponent);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.combo-banner')).toBeTruthy();
    expect(root.querySelector('.empty-offer-card')?.textContent).toContain('Fresh offers are on the way');
    expect(root.querySelector<HTMLAnchorElement>('.empty-offer-card a')?.getAttribute('href')).toBe('/categories');
  });
});
