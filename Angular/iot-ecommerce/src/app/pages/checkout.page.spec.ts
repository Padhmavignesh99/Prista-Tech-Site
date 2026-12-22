import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { CheckoutPageComponent } from './checkout.page';

describe('Checkout payment verification', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('rechecks a pending capture without collecting payment twice or granting access early', () => {
    const clear = vi.fn();
    const refreshMyApps = vi.fn();
    const navigate = vi.fn();
    const verifyRazorpayPayment = vi.fn()
      .mockReturnValueOnce(throwError(() => ({ status: 409, error: { code: 'payment_pending' } })))
      .mockReturnValueOnce(of({ message: 'Verified' }));
    const args = [{ clear }, { verifyRazorpayPayment }, {}, {}, {}, { refreshMyApps }, { navigate }, {}];
    const page = new CheckoutPageComponent(...args as unknown as ConstructorParameters<typeof CheckoutPageComponent>);
    const opened = vi.fn();
    vi.stubGlobal('Razorpay', class {
      constructor(private options: { handler: (data: object) => void }) {}
      on() {}
      open() {
        opened();
        this.options.handler({ razorpay_order_id: 'order_fixture', razorpay_payment_id: 'pay_fixture',
          razorpay_signature: 'synthetic-proof' });
      }
    });
    page['openRazorpay'](1, { key: 'rzp_test_checkout', orderId: 1, razorpayOrderId: 'order_fixture', amount: 10, currency: 'INR' });
    expect(page.awaitingConfirmation).toBe(true);
    expect(page.message()).toContain('awaiting capture');
    expect(clear).not.toHaveBeenCalled();
    expect(refreshMyApps).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();

    page.payNow();
    expect(opened).toHaveBeenCalledTimes(1);
    expect(verifyRazorpayPayment).toHaveBeenCalledTimes(2);
    expect(verifyRazorpayPayment.mock.calls[0]).toEqual(verifyRazorpayPayment.mock.calls[1]);
    expect(clear).toHaveBeenCalledTimes(1);
    expect(refreshMyApps).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(page.awaitingConfirmation).toBe(false);
  });
});
