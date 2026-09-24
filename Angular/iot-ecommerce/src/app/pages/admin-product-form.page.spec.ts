import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ToastService } from '../core/toast.service';
import { AdminProductFormPageComponent } from './admin-product-form.page';

describe('AdminProductFormPageComponent', () => {
  beforeEach(async () => {
    const api = {
      getProductCategories: () => of([
        { productCategoryId: 1, title: 'Manufacturing', type: 'Product', watchVideoLinks: [], downloadFiles: [], softwareFiles: [], tools: [], isActive: true },
        { productCategoryId: 2, title: 'Software', type: 'Software', watchVideoLinks: [], downloadFiles: [], softwareFiles: [], tools: [], isActive: true }
      ]),
      getProductSubcategories: () => of([
        { productSubcategoryId: 11, title: 'Sensors', productCategoryId: 1, productCategoryName: 'Manufacturing', isActive: true },
        { productSubcategoryId: 12, title: 'Legacy devices', productCategoryId: 1, productCategoryName: 'Manufacturing', isActive: false },
        { productSubcategoryId: 21, title: 'Applications', productCategoryId: 2, productCategoryName: 'Software', isActive: true }
      ])
    };

    await TestBed.configureTestingModule({
      imports: [AdminProductFormPageComponent],
      providers: [
        provideRouter([]),
        { provide: ApiService, useValue: api },
        { provide: ConfirmDialogService, useValue: {} },
        { provide: ToastService, useValue: { show: () => undefined } },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({})),
            snapshot: { queryParamMap: convertToParamMap({}) }
          }
        }
      ]
    }).compileComponents();
  });

  it('lists active subcategories from the selected category', async () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.onCategoryChange(1);
    fixture.detectChanges();
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const selects = root.querySelectorAll<HTMLSelectElement>('.field select');
    const labels = [...selects[1].options].map((option) => option.textContent?.trim());

    expect(labels).toEqual(['Select subcategory', 'Sensors']);
  });

  it('shows a saved inactive subcategory on edit and clears it when category changes', async () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.productCategoryId = 1;
    component.subcategoryId = 12;
    fixture.detectChanges();
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const selects = root.querySelectorAll<HTMLSelectElement>('.field select');
    expect(selects[1].selectedOptions[0].textContent?.trim()).toBe('Legacy devices (Inactive)');

    component.onCategoryChange(2);
    expect(component.subcategoryId).toBeNull();
  });

  it('places each add-plan button after the last plan in its section', async () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const component = fixture.componentInstance;
    component.onIsAppChange(true);
    component.addPlan('Individual');
    component.addPlan('Group');
    fixture.detectChanges();
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const sections = root.querySelectorAll<HTMLElement>('.plan-table-section');

    expect(sections.length).toBe(2);
    for (const section of sections) {
      expect(section.querySelector('.plan-section-header .add-plan')).toBeNull();
      const list = section.querySelector<HTMLElement>('.plans-list');
      expect(list?.lastElementChild?.classList.contains('plan-add-footer')).toBe(true);
      expect(list?.querySelector('.plan-add-footer .add-plan')).toBeTruthy();
    }
  });

  it('shows offer scheduling and plan offer price fields only for advertisements', async () => {
    const fixture = TestBed.createComponent(AdminProductFormPageComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('input[type="datetime-local"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Offer Price');

    fixture.componentInstance.isAdvertisement = true;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('input[type="datetime-local"]').length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Offer Price');
  });
});
