import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { CartPageComponent } from './cart.page';

describe('CartPageComponent combo presentation', () => {
  beforeEach(() => localStorage.clear());

  it('renders a multi-product combo as one fixed bundle with its title, product names, and combo total', () => {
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

    const fixture = TestBed.createComponent(CartPageComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent || '';

    expect(element.querySelectorAll('.combo-row').length).toBe(1);
    expect(element.querySelectorAll('.combo-row .qty-btn').length).toBe(0);
    expect(element.querySelectorAll('.combo-row .trash-btn').length).toBe(0);
    expect(element.querySelectorAll('.combo-row .remove-combo-btn').length).toBe(0);
    expect(text).toContain('Smart Industry Combo');
    expect(text).toContain('Direct IoT + InDirect IoT + IoT Nexus + SPC');
    expect(text).toContain('Combo Total Price');
    expect(text).not.toContain('Items: 4');
    expect(text).not.toContain('Fixed bundle');
    expect(text).not.toContain('Combined price');
  });
});
