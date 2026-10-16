import { computed, signal } from '@angular/core';
import { ProductViewPageComponent } from './product-view.page';

describe('ProductViewPageComponent combo carousel', () => {
  it('shows one selected combo at a time and wraps in both directions', () => {
    const selectedComboIndex = signal(0);
    const offers = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const carousel = {
      selectedComboIndex,
      visibleComboOffers: () => offers,
      activeComboIndex: computed(() => Math.min(selectedComboIndex(), offers.length - 1))
    } as unknown as ProductViewPageComponent;

    ProductViewPageComponent.prototype.moveComboOffer.call(carousel, -1);
    expect(selectedComboIndex()).toBe(2);
    ProductViewPageComponent.prototype.moveComboOffer.call(carousel, 1);
    expect(selectedComboIndex()).toBe(0);
    ProductViewPageComponent.prototype.goToComboOffer.call(carousel, 1);
    expect(selectedComboIndex()).toBe(1);
    ProductViewPageComponent.prototype.goToComboOffer.call(carousel, 5);
    expect(selectedComboIndex()).toBe(1);
  });
});
