import { CartService } from './cart.service';

describe('CartService combo offers', () => {
  const services: CartService[] = [];
  function createService() {
    const service = new CartService();
    services.push(service);
    return service;
  }
  afterEach(() => {
    for (const service of services.splice(0)) service.ngOnDestroy();
  });

  beforeEach(() => localStorage.clear());

  function addCombo(cart: CartService): void {
    cart.addCombo(
      { productId: 11, name: 'Gateway', price: 1000, isSoftware: false },
      { productId: 22, productPlanId: 33, name: 'Dashboard', price: 500, isSoftware: true },
      4, 10
    );
  }

  it('keeps a combo as one fixed bundle and removes it as a whole', () => {
    const cart = createService();
    addCombo(cart);
    expect(cart.items().length).toBe(2);
    expect(cart.totalItems()).toBe(1);
    expect(cart.discountTotal()).toBe(150);
    cart.increment(cart.items()[0].lineKey);
    expect(cart.items().map(x => x.quantity)).toEqual([1, 1]);
    expect(cart.discountTotal()).toBe(150);
    cart.remove(cart.items()[1].lineKey);
    expect(cart.items().length).toBe(0);
    expect(cart.discountTotal()).toBe(0);
  });

  it('restores the linked purchase from storage', () => {
    const cart = createService();
    addCombo(cart);
    const restored = createService();
    expect(restored.items().length).toBe(2);
    expect(restored.items()[0].comboLinkId).toBe(restored.items()[1].comboLinkId);
    expect(restored.discountTotal()).toBe(150);
  });

  it('adds every product in a multi-product combo as one linked purchase', () => {
    const cart = createService();
    cart.addComboItems([
      { productId: 1, name: 'Gateway', price: 1000 },
      { productId: 2, name: 'Sensor', price: 250 },
      { productId: 3, productPlanId: 30, name: 'Monitor', price: 500, isSoftware: true }
    ], 9, 10, 'Factory Combo');

    expect(cart.items().length).toBe(3);
    expect(cart.totalItems()).toBe(1);
    expect(cart.items().every(item => item.comboTitle === 'Factory Combo')).toBe(true);
    expect(new Set(cart.items().map(item => item.comboLinkId)).size).toBe(1);
    cart.increment(cart.items()[0].lineKey);
    expect(cart.items().map(item => item.quantity)).toEqual([1, 1, 1]);

    const restored = createService();
    expect(restored.items().length).toBe(3);
    expect(restored.items().every(item => item.comboTitle === 'Factory Combo')).toBe(true);
  });
});
