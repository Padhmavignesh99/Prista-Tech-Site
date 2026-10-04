import { vi } from 'vitest';
import { ComboOffer } from './models';
import { WishlistService } from './wishlist.service';

describe('WishlistService combo offers', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-03T08:00:00Z'));
  });

  afterEach(() => vi.useRealTimers());

  const offer = (end: string): ComboOffer => ({
    id: 7,
    hardwareProductId: 11,
    hardwareTitle: 'Gateway',
    hardwareShippingPrice: 50,
    hardwareGstTax: 18,
    softwarePlanId: 33,
    softwareProductId: 22,
    softwareTitle: 'Dashboard',
    durationInMonths: 12,
    planPoints: ['Analytics'],
    hardwarePrice: 1000,
    softwarePrice: 500,
    discountPercent: 10,
    offerStartUtc: '2026-10-03T07:00:00Z',
    offerEndUtc: end,
    isActive: true
  });

  it('stores the complete combo and removes it when its offer time ends', () => {
    const wishlist = new WishlistService();
    wishlist.addComboOffer(offer('2026-10-03T08:00:02Z'));

    expect(wishlist.items()[0]).toMatchObject({ comboOfferId: 7, softwarePlanId: 33, price: 1350 });

    vi.advanceTimersByTime(2050);

    expect(wishlist.items()).toEqual([]);
    expect(JSON.parse(localStorage.getItem('wishlist:v1') || '[]')).toEqual([]);
  });

  it('does not restore an already expired combo from storage', () => {
    localStorage.setItem('wishlist:v1', JSON.stringify([{
      productId: 11,
      title: 'Gateway + Dashboard',
      price: 1350,
      comboOfferId: 7,
      offerEndUtc: '2026-10-03T07:59:59Z'
    }]));

    expect(new WishlistService().items()).toEqual([]);
  });
});
