import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { CartPageComponent } from './cart.page';

describe('CartPageComponent combo presentation', () => {
  beforeEach(() => localStorage.clear());

  it('renders a multi-product combo in the same cart-row columns as a normal product', () => {
    TestBed.configureTestingModule({
      imports: [CartPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
        { provide: ToastService, useValue: { show: () => undefined } }
      ]
    });
    const cart = TestBed.inject(CartService);
    cart.addComboItems([
      { productId: 1, name: 'Direct IoT', price: 150 },
      { productId: 2, name: 'InDirect IoT', price: 150 },
      { productId: 3, productPlanId: 31, isSoftware: true, name: 'IoT Nexus', price: 200, durationInMonths: 3 },
      { productId: 4, productPlanId: 41, isSoftware: true, name: 'SPC', price: 200, durationInMonths: 3 }
    ], 2, 0, 'Smart Industry Combo');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CartPageComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent || '';
    const comboRow = element.querySelector<HTMLElement>('.combo-row');

    expect(element.querySelectorAll('.combo-row').length).toBe(1);
    expect(comboRow?.tagName).toBe('DIV');
    expect(getComputedStyle(comboRow!).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(comboRow!).boxShadow).not.toBe('none');
    expect(element.querySelectorAll('.combo-row .qty-btn').length).toBe(0);
    expect(element.querySelectorAll('.combo-row .trash-btn').length).toBe(1);
    expect(element.querySelectorAll('.combo-row .remove-combo-btn').length).toBe(0);
    expect(element.querySelectorAll('.combo-row .qty').length).toBe(1);
    expect(element.querySelectorAll('.combo-row .price').length).toBe(1);
    expect(element.querySelectorAll('.combo-row .total').length).toBe(1);
    expect(element.querySelectorAll('.combo-row .combo-product-name').length).toBe(4);
    expect(text).toContain('Smart Industry Combo');
    expect(text).toContain('Direct IoT');
    expect(text).toContain('InDirect IoT');
    expect(text).toContain('IoT Nexus');
    expect(text).toContain('SPC');
    expect(text).toContain('1 Combo');
    expect(text).not.toContain('Items: 4');
    expect(text).not.toContain('Fixed bundle');
    expect(text).not.toContain('Combined price');

    const comboProductName = element.querySelector<HTMLAnchorElement>('.combo-product-name');
    expect(comboProductName?.getAttribute('href')).toBe('/products/1');
    comboProductName?.click();
    expect(navigate).toHaveBeenCalledWith(['/products', 1]);

    element.querySelector<HTMLButtonElement>('.combo-row .trash-btn')?.click();
    expect(cart.items().length).toBe(0);
  });

  it('keeps names visually separate from the image and opens the selected product details page', () => {
    TestBed.configureTestingModule({
      imports: [CartPageComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => true } },
        { provide: ToastService, useValue: { show: () => undefined } }
      ]
    });
    const cart = TestBed.inject(CartService);
    cart.addItem({ productId: 42, name: 'Industrial Sensor', price: 300 });
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const fixture = TestBed.createComponent(CartPageComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const name = element.querySelector<HTMLAnchorElement>('.product-name-link');

    expect(name?.textContent).toContain('Industrial Sensor');
    expect(name?.tagName).toBe('A');
    expect(name?.getAttribute('href')).toBe('/products/42');
    expect(name?.querySelector('img')).toBeNull();
    expect(getComputedStyle(name!).boxShadow).toBe('none');
    expect(getComputedStyle(name!).color).toBe('rgb(30, 31, 38)');
    expect(getComputedStyle(name!).textDecoration).toContain('none');
    name?.click();
    expect(navigate).toHaveBeenCalledWith(['/products', 42]);
  });
});
