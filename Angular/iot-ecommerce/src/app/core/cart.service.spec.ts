import { CartService } from './cart.service';

describe('CartService combo offers', () => {
  beforeEach(() => localStorage.clear());

  function addCombo(cart: CartService): void {
    cart.addCombo(
      { productId: 11, name: 'Gateway', price: 1000, isSoftware: false },
      { productId: 22, productPlanId: 33, name: 'Dashboard', price: 500, isSoftware: true },
      4, 10
    );
  }

  it('links both items and changes their quantities together', () => {
    const cart = new CartService();
    addCombo(cart);
    expect(cart.items().length).toBe(2);
    expect(cart.discountTotal()).toBe(150);
    cart.increment(cart.items()[0].lineKey);
    expect(cart.items().map(x => x.quantity)).toEqual([2, 2]);
    expect(cart.discountTotal()).toBe(300);
    cart.remove(cart.items()[1].lineKey);
    expect(cart.items().length).toBe(1);
    expect(cart.items()[0].comboLinkId).toBeUndefined();
    expect(cart.discountTotal()).toBe(0);
  });

  it('restores the linked purchase from storage', () => {
    const cart = new CartService();
    addCombo(cart);
    const restored = new CartService();
    expect(restored.items().length).toBe(2);
    expect(restored.items()[0].comboLinkId).toBe(restored.items()[1].comboLinkId);
    expect(restored.discountTotal()).toBe(150);
  });
});
