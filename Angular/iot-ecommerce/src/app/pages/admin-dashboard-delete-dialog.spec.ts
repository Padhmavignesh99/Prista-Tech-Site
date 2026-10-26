import { of } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { AdminDashboardPageComponent } from './admin-dashboard.page';

function createSubject() {
  const api = {
    deleteUser: vi.fn(() => of(undefined)),
    deleteProduct: vi.fn(() => of(undefined)),
    deleteProductCategory: vi.fn(() => of(undefined)),
    deleteProductSubcategory: vi.fn(() => of(undefined)),
    deleteOrder: vi.fn(() => of(undefined)),
    deleteAssignLicense: vi.fn(() => of(undefined)),
    deleteCareerSubmission: vi.fn(() => of(undefined)),
    blockUser: vi.fn(() => of({ message: 'User blocked.' })),
    getUsers: vi.fn(() => of([])),
    getProducts: vi.fn(() => of([])),
    getProductCategories: vi.fn(() => of([])),
    getProductSubcategories: vi.fn(() => of([])),
    getOrders: vi.fn(() => of([])),
    getAssignLicenses: vi.fn(() => of([])),
    getCareerSubmissions: vi.fn(() => of([]))
  };
  const confirm = new ConfirmDialogService();
  const component = TestBed.runInInjectionContext(() => new AdminDashboardPageComponent(
    api as never,
    { snapshot: { queryParamMap: { get: () => null } } } as never,
    { navigate: vi.fn() } as never,
    confirm
  ));

  return { api, component, confirm };
}

function deleteActions(component: AdminDashboardPageComponent) {
  return [
    { label: 'user "Ada Lovelace"', run: () => component.deleteUser({ id: 'user-1', fullName: 'Ada Lovelace' } as never) },
    { label: 'product "Sensor Hub"', run: () => component.deleteProduct({ productId: 2, title: 'Sensor Hub' } as never) },
    { label: 'product category "Hardware"', run: () => component.deleteProductCategory({ productCategoryId: 3, title: 'Hardware' } as never) },
    { label: 'product subcategory "Gateways"', run: () => component.deleteProductSubcategory({ productSubcategoryId: 4, title: 'Gateways' } as never) },
    { label: 'order #5', run: () => component.deleteOrder({ id: 5 } as never) },
    { label: 'subscription #6', run: () => component.deleteSubscription({ subscriptionId: 6 } as never) },
    { label: 'assigned license #7', run: () => component.deleteAssignLicense({ assignLicenseId: 7, groupId: 8 } as never) },
    { label: 'career submission #9', run: () => component.deleteCareerSubmission({ careerSubmissionId: 9 } as never) },
    { label: 'business request #10', run: () => component.deleteBusinessRequest({ careerSubmissionId: 10 } as never) }
  ];
}

describe('admin dashboard delete confirmations', () => {
  it('opens the application popup for delete actions in every admin tab', async () => {
    const { api, component, confirm } = createSubject();
    const nativeConfirm = vi.spyOn(window, 'confirm');

    for (const action of deleteActions(component)) {
      const pendingDelete = action.run();
      expect(confirm.dialog()).toMatchObject({
        title: 'Delete confirmation',
        confirmText: 'Delete',
        cancelText: 'Cancel',
        destructive: true
      });
      expect(confirm.dialog()?.message).toContain(action.label);
      confirm.close(false);
      await pendingDelete;
    }

    expect(nativeConfirm).not.toHaveBeenCalled();
    expect(api.deleteUser).not.toHaveBeenCalled();
    expect(api.deleteProduct).not.toHaveBeenCalled();
    expect(api.deleteProductCategory).not.toHaveBeenCalled();
    expect(api.deleteProductSubcategory).not.toHaveBeenCalled();
    expect(api.deleteOrder).not.toHaveBeenCalled();
    expect(api.deleteAssignLicense).not.toHaveBeenCalled();
    expect(api.deleteCareerSubmission).not.toHaveBeenCalled();
  });

  it('runs each deletion only after the popup Delete button is confirmed', async () => {
    const { api, component, confirm } = createSubject();
    component.subscriptions.set([{ subscriptionId: 6 }] as never);

    for (const action of deleteActions(component)) {
      const pendingDelete = action.run();
      expect(confirm.dialog()).not.toBeNull();
      confirm.close(true);
      await pendingDelete;
    }

    expect(api.deleteUser).toHaveBeenCalledWith('user-1');
    expect(api.deleteProduct).toHaveBeenCalledWith(2);
    expect(api.deleteProductCategory).toHaveBeenCalledWith(3);
    expect(api.deleteProductSubcategory).toHaveBeenCalledWith(4);
    expect(api.deleteOrder).toHaveBeenCalledWith(5);
    expect(component.subscriptions()).toEqual([]);
    expect(api.deleteAssignLicense).toHaveBeenCalledWith(7, 8);
    expect(api.deleteCareerSubmission).toHaveBeenNthCalledWith(1, 9);
    expect(api.deleteCareerSubmission).toHaveBeenNthCalledWith(2, 10);
  });
});

describe('admin dashboard block user popup', () => {
  it('opens an in-page popup instead of the native browser prompt', () => {
    const { api, component } = createSubject();
    const nativePrompt = vi.spyOn(window, 'prompt');
    const user = { id: 'user-1', fullName: 'Ada Lovelace' } as never;

    component.blockUser(user);

    expect(component.selectedUserToBlock()).toBe(user);
    expect(component.blockReason()).toBe('Account blocked by PristaTech admin.');
    expect(nativePrompt).not.toHaveBeenCalled();
    expect(api.blockUser).not.toHaveBeenCalled();
  });

  it('blocks only after the popup action is confirmed', () => {
    const { api, component } = createSubject();

    component.blockUser({ id: 'user-1', fullName: 'Ada Lovelace' } as never);
    component.blockReason.set('Repeated policy violation.');
    component.confirmBlockUser();

    expect(api.blockUser).toHaveBeenCalledWith('user-1', 'Repeated policy violation.');
    expect(component.selectedUserToBlock()).toBeNull();
    expect(component.blockUserSubmitting()).toBe(false);
  });
});
