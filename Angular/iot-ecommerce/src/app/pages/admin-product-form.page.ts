import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { ProductSubcategory } from '../core/models';
import { ToastService } from '../core/toast.service';

type AdminPlanRow = {
  _key: string;
  productPlanId?: number;
  planType: 'Individual' | 'Group';
  price: number;
  offerPrice?: number;
  durationInMonths: number;
  noOfLicensesAssigned: number;
  groupPlanMonth: number;
  groupPlanPrice: number;
  groupNoOfLicenses: number;
  freePlan: boolean;
  freeMonth: number;
  planPoints: string[];
};

@Component({
  selector: 'app-admin-product-form-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="form-shell">
      <div class="page-wrap">
        <p class="breadcrumb">
          <a class="crumb-link" [routerLink]="['/admin']" [queryParams]="{ tab: 'products' }">Admin</a>
          <span class="slash">/</span>
          <strong>{{ isEdit() ? (isApp() ? 'Update Software' : 'Update Product') : (isApp() ? 'Add Software' : 'Add Product') }}</strong>
        </p>

        <div class="form-card">
      <div class="form-grid">
        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isAppValue" (ngModelChange)="onIsAppChange(!!$event)" />
          <span>IsApp (Software)</span>
        </label>

        <label class="field">
          <span>Product Title <span class="req">*</span></span>
          <input [(ngModel)]="title" placeholder="Enter product title" />
        </label>

        <label class="field">
          <span>Product Category <span class="req">*</span></span>
          <select [(ngModel)]="productCategoryId" (ngModelChange)="onCategoryChange($event)">
            <option [ngValue]="0">Select category</option>
            @for (category of productCategories; track category.productCategoryId) {
              <option [ngValue]="category.productCategoryId">{{ category.title }}</option>
            }
          </select>
        </label>

        <label class="field">
          <span>Subcategory</span>
          <select [(ngModel)]="subcategoryId" [disabled]="!productCategoryId">
            <option [ngValue]="null">
              {{ productCategoryId ? (subcategoriesForSelectedCategory().length ? 'Select subcategory' : 'No subcategories available') : 'Select category first' }}
            </option>
            @for (subcategory of subcategoriesForSelectedCategory(); track subcategory.productSubcategoryId) {
              <option [ngValue]="subcategory.productSubcategoryId">
                {{ subcategory.title }}{{ subcategory.isActive === false ? ' (Inactive)' : '' }}
              </option>
            }
          </select>
        </label>

        <div class="section-title full">{{ isApp() ? 'Software Plans' : 'Product Price' }}</div>
        <div class="field full">
          <div class="plans" [class.software-plan-sections]="isApp()">
            <section class="plan-table-section individual-plan-section">
              <div class="plan-section-header">
                <div>
                  <h4>{{ isApp() ? 'Individual Plans' : 'Price' }}</h4>
                  @if (isApp()) { <small>One license is fixed for every individual plan.</small> }
                </div>
              </div>
              <div class="plans-list">
                @for (plan of individualPlans(); track plan._key) {
                  <div class="plan-row">
                    <label class="mini">
                      <span>Plan Price <span class="req">*</span></span>
                      <input type="number" min="0" step="0.01" [(ngModel)]="plan.price" />
                    </label>
                    @if (isApp()) {
                      <label class="mini">
                        <span>Plan Duration (Months) <span class="req">*</span></span>
                        <input type="number" min="1" step="1" [(ngModel)]="plan.durationInMonths" />
                      </label>
                      <label class="mini">
                        <span>No. of Licenses <span class="req">*</span></span>
                        <input type="number" min="1" step="1" [(ngModel)]="plan.noOfLicensesAssigned" readonly />
                      </label>
                    }
                    @if (isAdvertisement) {
                      <label class="mini"><span>Offer Price <span class="req">*</span></span><input type="number" min="0" step="0.01" [(ngModel)]="plan.offerPrice" /></label>
                    }
                    @if (isApp()) {
                      <label class="mini plan-free-check">
                        <span>Free Plan</span>
                        <input type="checkbox" [(ngModel)]="plan.freePlan" />
                      </label>
                      <label class="mini">
                        <span>Free Month</span>
                        <input type="number" min="1" step="1" [(ngModel)]="plan.freeMonth" [disabled]="!plan.freePlan" />
                      </label>
                    }
                    @if (isApp()) {
                      <label class="mini plan-points">
                        <span>Plan Points</span>
                        @for (point of plan.planPoints; track $index; let pointIndex = $index) {
                          <input [(ngModel)]="plan.planPoints[pointIndex]" placeholder="Enter plan point" />
                        }
                        <button type="button" class="secondary" (click)="addPlanPoint(plan)">+ Add point</button>
                      </label>
                    }
                    <button type="button" class="remove-btn" (click)="removePlan(plan)" [disabled]="individualPlans().length <= 1 && !isApp()">Remove Plan</button>
                  </div>
                }
                @if (isApp()) {
                  <div class="plan-add-footer">
                    <button type="button" class="secondary add-plan" (click)="addPlan('Individual')" [disabled]="individualPlans().length >= 3">+ Add Individual Plan</button>
                  </div>
                }
              </div>
            </section>

            @if (isApp()) {
              <section class="plan-table-section group-plan-section">
                <div class="plan-section-header">
                  <div>
                    <h4>Group Plans</h4>
                    <small>Set the duration, price, licenses, free plan, and points for each group plan.</small>
                  </div>
                </div>
                <div class="plans-list">
                  @for (plan of groupPlans(); track plan._key) {
                    <div class="plan-row">
                      <label class="mini"><span>Plan Price <span class="req">*</span></span><input type="number" min="0" step="0.01" [(ngModel)]="plan.price" /></label>
                      <label class="mini"><span>Plan Duration (Months) <span class="req">*</span></span><input type="number" min="1" step="1" [(ngModel)]="plan.durationInMonths" /></label>
                      <label class="mini"><span>No. of Licenses <span class="req">*</span></span><input type="number" min="1" step="1" [(ngModel)]="plan.noOfLicensesAssigned" /></label>
                      @if (isAdvertisement) { <label class="mini"><span>Offer Price <span class="req">*</span></span><input type="number" min="0" step="0.01" [(ngModel)]="plan.offerPrice" /></label> }
                      <label class="mini plan-free-check"><span>Free Plan</span><input type="checkbox" [(ngModel)]="plan.freePlan" /></label>
                      <label class="mini"><span>Free Month</span><input type="number" min="1" step="1" [(ngModel)]="plan.freeMonth" [disabled]="!plan.freePlan" /></label>
                      <label class="mini plan-points">
                        <span>Plan Points</span>
                        @for (point of plan.planPoints; track $index; let pointIndex = $index) { <input [(ngModel)]="plan.planPoints[pointIndex]" placeholder="Enter plan point" /> }
                        <button type="button" class="secondary" (click)="addPlanPoint(plan)">+ Add point</button>
                      </label>
                      <button type="button" class="remove-btn" (click)="removePlan(plan)">Remove Plan</button>
                    </div>
                  }
                  <div class="plan-add-footer">
                    <button type="button" class="secondary add-plan" (click)="addPlan('Group')" [disabled]="groupPlans().length >= 3">+ Add Group Plan</button>
                  </div>
                </div>
              </section>
            }

            <small class="hint">
              {{ isApp() ? 'Individual plans are for one user only. Group plans define their own duration, price, licenses, and points.' : 'Products have one price only.' }}
              @if (isApp()) {
                Maximum 3 individual plans and 3 group plans.
              }
            </small>
          </div>
        </div>

        @if (!isApp()) {
          <label class="field">
            <span>Shipping Price <span class="req">*</span></span>
            <input type="number" min="0" step="0.01" [(ngModel)]="shippingPrice" placeholder="Enter shipping price" />
          </label>

          <label class="field">
            <span>GST / Tax (%) <span class="req">*</span></span>
            <input type="number" min="0" step="0.01" [(ngModel)]="gstTax" placeholder="Enter GST percent (e.g. 10 for 10%)" />
          </label>
        }

        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isUpcoming" />
          <span>Upcoming product</span>
        </label>

        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isAdvertisement" />
          <span>Give Advertisement</span>
        </label>

        @if (isAdvertisement) {
          <label class="field"><span>Offer Start <span class="req">*</span></span><input type="datetime-local" [(ngModel)]="offerStartLocal" /></label>
          <label class="field"><span>Offer End <span class="req">*</span></span><input type="datetime-local" [(ngModel)]="offerEndLocal" /></label>
        }

        <label class="check-row">
          <input type="checkbox" [(ngModel)]="isActive" />
          <span>Active product</span>
        </label>

        <div class="field full">
          <span>Admin Settings</span>
          <div class="admin-flags">
            <label class="check-row">
              <input type="checkbox" [(ngModel)]="isHomeBanner" />
              <span>Home Banner</span>
            </label>
            <label class="check-row">
              <input type="checkbox" [(ngModel)]="isSmallBanner" />
              <span>Small Banner</span>
            </label>
            <label class="check-row">
              <input type="checkbox" [(ngModel)]="showUserReviews" />
              <span>Show User Reviews</span>
            </label>
            <label class="check-row">
              <input type="checkbox" [(ngModel)]="showUserReviewForm" />
              <span>Show Review Form</span>
            </label>
          </div>
        </div>


        @if (!isApp()) {
          <label class="field">
            <span>Sensor Types <span class="req">*</span></span>
            <details class="check-dropdown">
              <summary>{{ selectedSensorLabel() }}</summary>
              <div class="check-options">
                @for (sensor of sensorTypeOptions; track sensor) {
                  <label class="check-item">
                    <input type="checkbox" [checked]="selectedSensorTypes.includes(sensor)" (change)="toggleSensorType(sensor)" />
                    <span>{{ sensor }}</span>
                  </label>
                }
              </div>
            </details>
          </label>

          <label class="field">
            <span>Interface Types <span class="req">*</span></span>
            <details class="check-dropdown">
              <summary>{{ selectedInterfaceLabel() }}</summary>
              <div class="check-options">
                @for (item of interfaceTypeOptions; track item) {
                  <label class="check-item">
                    <input type="checkbox" [checked]="selectedInterfaceTypes.includes(item)" (change)="toggleInterfaceType(item)" />
                    <span>{{ item }}</span>
                  </label>
                }
              </div>
            </details>
          </label>
        }

        <label class="field full">
          <span>Description (What is it) <span class="req">*</span></span>
          <textarea [(ngModel)]="whatisit" placeholder="Enter product description"></textarea>
        </label>
        <label class="field full">
          <span>Key Features <span class="req">*</span></span>
          <textarea [(ngModel)]="keyFeatures" placeholder="Enter key features"></textarea>
        </label>
        <label class="field full">
          <span>Where is it used <span class="req">*</span></span>
          <textarea [(ngModel)]="whereisused" placeholder="Enter usage details"></textarea>
        </label>
        <div class="field full link-field">
          <span>YouTube Video Link</span>
          @if (youtubeVideoLink.trim()) {
            <div class="link-pill">
              <a [href]="youtubeVideoLink" target="_blank" rel="noopener noreferrer">{{ youtubeVideoLink }}</a>
              <button type="button" class="remove-btn" (click)="removeYoutubeVideoLink()">Remove</button>
            </div>
          } @else if (showYoutubeVideoLinkInput) {
            <div class="link-editor">
              <input [(ngModel)]="youtubeVideoLinkInput" placeholder="https://www.youtube.com/watch?v=..." />
              <div class="link-editor-actions">
                <button type="button" class="secondary" (click)="addYoutubeVideoLink()">Add</button>
                <button type="button" class="cancel-btn inline-cancel" (click)="cancelYoutubeVideoLinkInput()">Cancel</button>
              </div>
            </div>
          } @else {
            <button type="button" class="secondary inline-add" (click)="openYoutubeVideoLinkInput()">+ Add YouTube Video Link</button>
          }
        </div>

        <div class="field full link-field">
          <span>Site URL</span>
          @if (siteUrl.trim()) {
            <div class="link-pill">
              <a [href]="siteUrl" target="_blank" rel="noopener noreferrer">{{ siteUrl }}</a>
              <button type="button" class="remove-btn" (click)="removeSiteUrl()">Remove</button>
            </div>
          } @else if (showSiteUrlInput) {
            <div class="link-editor">
              <input [(ngModel)]="siteUrlInput" placeholder="https://..." />
              <div class="link-editor-actions">
                <button type="button" class="secondary" (click)="addSiteUrl()">Add</button>
                <button type="button" class="cancel-btn inline-cancel" (click)="cancelSiteUrlInput()">Cancel</button>
              </div>
            </div>
          } @else {
            <button type="button" class="secondary inline-add" (click)="openSiteUrlInput()">+ Add Site URL</button>
          }
        </div>

        <div class="field full link-field">
          <span>Software Drive URL</span>
          @if (softwareDriveUrl.trim()) {
            <div class="link-pill">
              <a [href]="softwareDriveUrl" target="_blank" rel="noopener noreferrer">{{ softwareDriveUrl }}</a>
              <button type="button" class="remove-btn" (click)="removeSoftwareDriveUrl()">Remove</button>
            </div>
          } @else if (showSoftwareDriveUrlInput) {
            <div class="link-editor">
              <input [(ngModel)]="softwareDriveUrlInput" placeholder="https://drive.google.com/..." />
              <div class="link-editor-actions">
                <button type="button" class="secondary" (click)="addSoftwareDriveUrl()">Add</button>
                <button type="button" class="cancel-btn inline-cancel" (click)="cancelSoftwareDriveUrlInput()">Cancel</button>
              </div>
            </div>
          } @else {
            <button type="button" class="secondary inline-add" (click)="openSoftwareDriveUrlInput()">+ Add Software Drive URL</button>
          }
        </div>

        <label class="field full">
          <span>Short Description</span>
          <textarea [(ngModel)]="shortDescription" placeholder="Short description"></textarea>
        </label>

        <label class="field full">
          <span>Product Description</span>
          <textarea [(ngModel)]="productDescription" placeholder="Detailed description"></textarea>
        </label>

        <label class="field full">
          <span>Features</span>
          <textarea [(ngModel)]="features" placeholder="Features"></textarea>
        </label>

        <label class="field full">
          <span>Uniformity</span>
          <textarea [(ngModel)]="uniformity" placeholder="Uniformity"></textarea>
        </label>

        <label class="field full">
          <span>Enhanced Performance</span>
          <textarea [(ngModel)]="enhancedPerformance" placeholder="Enhanced performance"></textarea>
        </label>

        <label class="field full">
          <span>Quality Improvement</span>
          <textarea [(ngModel)]="qualityImprovement" placeholder="Quality improvement"></textarea>
        </label>

        <label class="field full">
          <span>Efficiency</span>
          <textarea [(ngModel)]="efficiency" placeholder="Efficiency"></textarea>
        </label>

        <label class="field full">
          <span>Scope</span>
          <textarea [(ngModel)]="scope" placeholder="Scope"></textarea>
        </label>

        <div class="section-title full">Product Files</div>
        <label class="file-row">
          <span>Product Logo Image</span>
          <input type="file" accept="image/*" (change)="onLogoFileChange($event)" />
        </label>

        @if (logoFileNameBase64) {
          <div class="full">
            <img [src]="previewImageSrc(logoFileNameBase64)" alt="Product logo preview" class="logo-preview-image" />
            <button type="button" class="remove-btn" (click)="removeLogoImage()">Remove Logo</button>
          </div>
        }

        <label class="file-row">
          <span>Product Preview Images (3 or more)</span>
          <input type="file" accept="image/*" multiple (change)="onPreviewImagesChange($event)" />
          <small>Add at least 3 preview images. You can add more.</small>
        </label>

        @if (productPreviewImagesBase64.length > 0) {
          <div class="preview-grid">
            @for (image of productPreviewImagesBase64; track $index; let i = $index) {
              <div class="preview-tile">
                <img [src]="previewImageSrc(image)" [alt]="'Preview image ' + (i + 1)" class="logo-preview-image" />
                <button type="button" class="remove-btn" (click)="removePreviewImage(i)">Remove</button>
              </div>
            }
          </div>
        }

        <label class="file-row">
          <span>Product PDF</span>
          <input type="file" accept="application/pdf" (change)="onProductPdfFileChange($event)" />
        </label>

        @if (productPdfBase64) {
          <div class="full">
            <a [href]="previewPdfSrc(productPdfBase64)" target="_blank" rel="noopener noreferrer">View uploaded PDF</a>
            <div class="pdf-preview">
              <object
                [data]="previewPdfSrc(productPdfBase64)"
                type="application/pdf"
                width="100%"
                height="320">
                <p>Your browser cannot display the PDF. <a [href]="previewPdfSrc(productPdfBase64)" target="_blank" rel="noopener noreferrer">Open PDF</a></p>
              </object>
            </div>
            <button type="button" class="remove-btn" (click)="removeProductPdf()">Remove PDF</button>
          </div>
        }

      </div>

      <div class="actions">
        <button type="button" class="cancel-btn" (click)="goBack()">Cancel</button>
        @if (isEdit()) {
          <button type="button" class="danger" (click)="deleteCurrent()" [disabled]="loading()">Delete</button>
        }
        <button type="button" class="save-btn" (click)="save()" [disabled]="loading()">Save</button>
      </div>
      </div>
      </div>
    </section>
  `,
  styles: `
    :host { display: block; width: 100%; margin: 0; }
    .form-shell {
      width: 100%;
      min-height: calc(100vh - var(--header-height, 0px));
      box-sizing: border-box;
      background: #f3f4f6;
      padding: 1.25rem 1.25rem 2rem;
    }
    .page-wrap {
      width: 100%;
      max-width: none;
      margin: 0;
      display: grid;
      gap: .9rem;
    }
    .breadcrumb {
      margin: 0;
      color: #5a5f67;
      font-size: 1.25rem;
      font-weight: 500;
    }
    .crumb-link {
      color: #1f4a6a;
      text-decoration: none;
      font-weight: 500;
      cursor: pointer;
    }
    .crumb-link:hover {
      color: #e43030;
      text-decoration: underline;
    }
    .breadcrumb .slash {
      margin: 0 .45rem;
      color: #8e939a;
    }
    .breadcrumb strong {
      color: #e43030;
      font-weight: 700;
    }
    .form-card {
      border: 1px solid #e5e7eb;
      border-radius: .35rem;
      background: #eeeff2;
      box-shadow: 0 3px 12px rgba(17, 24, 39, .05);
      padding: 1.3rem 1.2rem 1.05rem;
    }
    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: .9rem .75rem;
    }
    .field { display: grid; gap: .35rem; color: #2f3339; font-weight: 600; }
    .field span { font-size: .88rem; }
    .req { color: #c53232; font-weight: 900; }
    .field.full { grid-column: 1 / -1; }
    input, select, textarea {
      border: 1px solid #d7dbe1;
      border-radius: .2rem;
      padding: .5rem .65rem;
      background: #fff;
      color: #252a33;
      font: inherit;
    }
    textarea { min-height: 90px; resize: vertical; grid-column: 1 / -1; }
    .check-dropdown { border: 1px solid #d7dbe1; border-radius: .2rem; background: #fff; }
    .check-dropdown > summary { list-style: none; cursor: pointer; padding: .5rem .65rem; color: #3a4350; font-weight: 500; }
    .check-dropdown > summary::-webkit-details-marker { display: none; }
    .check-options { border-top: 1px solid #eceff3; max-height: 180px; overflow: auto; padding: .4rem .65rem; display: grid; gap: .35rem; }
    .check-item { display: flex; align-items: flex-start; gap: .45rem; color: #424a56; font-weight: 500; font-size: .88rem; }
    .check-item input { margin-top: .15rem; }
    .check-row { display: inline-flex; align-items: center; gap: .45rem; font-weight: 600; color: #383d46; min-height: 40px; }
    .file-row {
      display: grid;
      gap: .35rem;
      border: 1px solid #dde1e7;
      border-radius: .2rem;
      padding: .48rem .6rem;
      color: #353b45;
      font-weight: 600;
      background: #fff;
    }
    .file-row input { border: none; padding: 0; }
    .file-row small { color: #727884; font-size: .78rem; font-weight: 500; }
    .section-title {
      grid-column: 1 / -1;
      margin-top: .15rem;
      padding-top: .9rem;
      border-top: 1px solid #dadde2;
      color: #3d4047;
      font-weight: 700;
      font-size: 1.42rem;
      letter-spacing: .01em;
    }
    .preview-grid { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: .75rem; align-items: start; }
    .remove-btn {
      background: #fff;
      color: #dc2d2d;
      border: 1px solid #f0c0c0;
      border-radius: .25rem;
      padding: .4rem .55rem;
      font-size: .8rem;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      width: auto;
      justify-self: start;
    }
    .remove-btn[disabled] { opacity: .55; cursor: not-allowed; }
    .actions {
      margin-top: 1.1rem;
      border-top: 1px solid #dadde2;
      padding-top: 1rem;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: .55rem;
      flex-wrap: wrap;
    }
    .actions button {
      min-width: 128px;
      border-radius: .35rem;
      border: 1px solid transparent;
      padding: .58rem 1rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 5px 10px rgba(25, 32, 44, .08);
    }
    .cancel-btn {
      background: #fff;
      color: #d52f2f;
      border-color: #e5e7eb;
    }
    .save-btn {
      background: #fff;
      color: #d52f2f;
      border-color: #e5e7eb;
    }
    .danger { background: #c53232; color: #fff; border-color: #c53232; }
    .secondary {
      background: #fff;
      color: #d52f2f;
      border: 1px solid #e5e7eb;
      border-radius: .35rem;
      padding: .48rem .9rem;
      font-weight: 700;
      box-shadow: 0 5px 10px rgba(25, 32, 44, .08);
    }
    .plans { display: grid; gap: .8rem; padding: .6rem; border: 1px solid #dce2ea; border-radius: .3rem; background: #fff; }
    /* Keep the two plan types one after another so their fields never visually mingle. */
    .software-plan-sections { grid-template-columns: minmax(0, 1fr); align-items: start; }
    .plan-table-section { display: grid; gap: .65rem; min-width: 0; padding: .75rem; border: 1px solid #dce2ea; border-radius: .35rem; background: #fbfcfe; }
    .individual-plan-section { border-top: 3px solid #2879b8; }
    .group-plan-section { border-top: 3px solid #6c4bb5; }
    .plan-section-header { display: flex; align-items: flex-start; justify-content: space-between; gap: .6rem; }
    .plan-section-header h4 { margin: 0; color: #243a52; font-size: 1rem; }
    .plan-section-header small { display: block; margin-top: .18rem; color: #687383; font-weight: 500; }
    .plans-list { display: grid; gap: .6rem; }
    .plan-row { display: grid; grid-template-columns: repeat(4, 1fr) auto; gap: .45rem; align-items: end; }
    .mini { display: grid; gap: .25rem; font-weight: 700; color: #3b4048; }
    .mini span { font-size: .82rem; }
    .plan-add-footer { display: flex; justify-content: flex-end; padding-top: .15rem; }
    .add-plan:disabled { opacity: .55; cursor: not-allowed; }
    .hint { color: #787d88; font-size: .8rem; font-weight: 500; }
    .admin-flags { display: flex; flex-wrap: wrap; gap: .75rem 1rem; padding: .25rem 0; }
    .logo-preview-image { margin: .2rem 0; width: 100%; max-width: 100%; height: 130px; max-height: 130px; object-fit: cover; border: 1px solid #dce2ea; border-radius: .3rem; background: #fff; }
    .preview-tile { display: grid; gap: .45rem; align-content: start; border: 1px solid #e2e6ed; border-radius: .35rem; background: #fff; padding: .5rem; }
    .pdf-preview { margin: .5rem 0; border: 1px solid #dce2ea; border-radius: .3rem; overflow: hidden; background: #fff; }
    .link-field { gap: .5rem; }
    .inline-add { justify-self: start; }
    .link-editor { display: grid; gap: .45rem; }
    .link-editor-actions { display: flex; gap: .45rem; flex-wrap: wrap; }
    .inline-cancel {
      min-width: auto;
      padding: .48rem .9rem;
      box-shadow: none;
      font-weight: 700;
    }
    .link-pill {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .6rem;
      flex-wrap: wrap;
      border: 1px solid #dce2ea;
      border-radius: .28rem;
      padding: .45rem .55rem;
      background: #fff;
    }
    .link-pill a {
      color: #1f4a6a;
      text-decoration: underline;
      word-break: break-all;
      font-weight: 500;
    }
    @media (max-width: 900px) {
      .form-grid { grid-template-columns: 1fr; }
      .actions { justify-content: stretch; }
      .actions button { width: 100%; }
      .plan-row { grid-template-columns: 1fr; }
      .software-plan-sections { grid-template-columns: 1fr; }
      .plan-add-footer .add-plan { width: 100%; }
      .form-shell { padding: 1rem .75rem 1.4rem; }
      .form-card { padding: .9rem .8rem; }
      .breadcrumb { font-size: 1.05rem; }
      .inline-cancel { width: auto; }
    }
  `
})
export class AdminProductFormPageComponent implements OnInit {
  readonly loading = signal(false);
  readonly isEdit = signal(false);
  readonly sensorTypeOptions = [
    'Temperature',
    'Vibration',
    'Multi Sensors',
    'Custom (Make Your Own Solution)'
  ] as const;
  readonly interfaceTypeOptions = [
    'LORA',
    'RS485',
    'WIFI',
    'Cellular IOT (GSM)',
    'Bluetooth',
    'Multi Interface',
    'Custom (Make Your Own Solution)'
  ] as const;
  productCategories: Array<{ productCategoryId: number; title: string }> = [];
  productSubcategories: ProductSubcategory[] = [];
  isAppValue = false;
  isApp(): boolean {
    return this.isAppValue === true;
  }

  title = '';
  productCategoryId = 0;
  subcategoryId: number | null = null;
  shippingPrice = 0;
  gstTax = 0;
  siteUrl = '';
  softwareDriveUrl = '';
  shortDescription = '';
  productDescription = '';
  features = '';
  uniformity = '';
  enhancedPerformance = '';
  qualityImprovement = '';
  efficiency = '';
  scope = '';
  whatisit = '';
  keyFeatures = '';
  whereisused = '';
  youtubeVideoLink = '';
  showYoutubeVideoLinkInput = false;
  youtubeVideoLinkInput = '';
  showSiteUrlInput = false;
  siteUrlInput = '';
  showSoftwareDriveUrlInput = false;
  softwareDriveUrlInput = '';
  selectedSensorTypes: string[] = [];
  selectedInterfaceTypes: string[] = [];
  isUpcoming = false;
  isAdvertisement = false;
  offerStartLocal = '';
  offerEndLocal = '';
  isActive = true;
  logoFileNameBase64 = '';
  productPreviewImagesBase64: string[] = [];
  productPdfBase64 = '';
  productId: number | null = null;

  productPlans: AdminPlanRow[] = [];

  individualPlans(): AdminPlanRow[] {
    return this.productPlans.filter((plan) => plan.planType === 'Individual');
  }

  groupPlans(): AdminPlanRow[] {
    return this.productPlans.filter((plan) => plan.planType === 'Group');
  }

  isHomeBanner = false;
  isSmallBanner = false;
  showUserReviews = false;
  showUserReviewForm = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly confirm: ConfirmDialogService,
    private readonly toast: ToastService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadSubcategories();
    this.route.paramMap.subscribe((params) => {
      const idRaw = params.get('id');
      if (!idRaw) {
        this.productId = null;
        this.isEdit.set(false);
        const isAppQuery = this.route.snapshot.queryParamMap.get('isApp');
        if (isAppQuery !== null) {
          this.isAppValue = String(isAppQuery).toLowerCase() === 'true';
        }
        this.ensurePlansForMode();
        return;
      }

      const parsedId = Number(idRaw);
      if (!Number.isFinite(parsedId) || parsedId <= 0) {
        this.toast.show('Invalid product id.');
        void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
        return;
      }

      this.productId = parsedId;
      this.isEdit.set(true);
      this.loadProduct(parsedId);
    });
  }

  onIsAppChange(next: boolean): void {
    this.isAppValue = !!next;
    if (this.isApp()) {
      // Software doesn't use these fields in UI, keep defaults for payload.
      this.shippingPrice = 0;
      this.gstTax = 0;
      this.selectedSensorTypes = [];
      this.selectedInterfaceTypes = [];
    }

    this.ensurePlansForMode();
  }

  private ensurePlansForMode(): void {
    if (this.productPlans.length === 0) {
      this.productPlans = [
        {
          _key: crypto.randomUUID(),
          planType: 'Individual',
          price: 0,
          offerPrice: undefined,
          durationInMonths: this.isApp() ? 1 : 0,
          noOfLicensesAssigned: 1,
          groupPlanMonth: 0,
          groupPlanPrice: 0,
          groupNoOfLicenses: 0,
          freePlan: false,
          freeMonth: 1,
          planPoints: this.defaultPlanPoints()
        }
      ];
    }

    let normalized = this.productPlans.map((p) => ({
      ...p,
      planType: p.planType === 'Group' && this.isApp() ? 'Group' as const : 'Individual' as const,
      price: Number(p.price) || 0,
      offerPrice: p.offerPrice == null ? undefined : Number(p.offerPrice),
      durationInMonths: this.isApp() ? Math.max(1, Number(p.durationInMonths) || 0) : Math.max(0, Number(p.durationInMonths) || 0),
      groupPlanMonth: 0,
      groupPlanPrice: 0,
      groupNoOfLicenses: 0,
      noOfLicensesAssigned: p.planType === 'Individual' ? 1 : Math.max(1, Number(p.noOfLicensesAssigned) || 1),
      freePlan: this.isApp() && p.freePlan === true,
      freeMonth: this.isApp() && p.freePlan ? Math.max(1, Number(p.freeMonth) || 1) : 0,
      planPoints: Array.isArray(p.planPoints) ? p.planPoints : []
    }));

    this.productPlans = normalized;
  }

  async onLogoFileChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.logoFileNameBase64 = '';
      return;
    }

    try {
      this.logoFileNameBase64 = await this.fileToDataUrl(file);
    } catch {
      this.toast.show('Unable to load selected logo image.');
    }

    input.value = '';
  }

  async onProductPdfFileChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      this.productPdfBase64 = '';
      return;
    }

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      this.toast.show('Please select a valid PDF file.');
      input.value = '';
      return;
    }

    try {
      this.productPdfBase64 = await this.fileToDataUrl(file);
    } catch {
      this.toast.show('Unable to load selected PDF file.');
    }

    input.value = '';
  }

  async onPreviewImagesChange(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) {
      return;
    }

    try {
      const encoded = await Promise.all(files.map((file) => this.fileToDataUrl(file)));
      this.productPreviewImagesBase64 = [...this.productPreviewImagesBase64, ...encoded.filter((item) => !!item.trim())];
    } catch {
      this.toast.show('Unable to load selected preview images.');
    }

    input.value = '';
  }

  save(): void {
    if (!this.title.trim()) {
      this.toast.show('Product title is required.');
      return;
    }
    if (!this.productCategoryId) {
      this.toast.show('Product category is required.');
      return;
    }
    if (!this.whatisit.trim() || !this.keyFeatures.trim() || !this.whereisused.trim()) {
      this.toast.show('Description, key features, and where used are required.');
      return;
    }
    if (this.productPreviewImagesBase64.length > 0 && this.productPreviewImagesBase64.length < 3) {
      this.toast.show('Please upload at least 3 product preview images.');
      return;
    }
    const individualPlans = this.productPlans.filter((plan) => plan.planType === 'Individual');
    const groupPlans = this.productPlans.filter((plan) => plan.planType === 'Group');
    if (individualPlans.length < 1) {
      this.toast.show('Please add at least 1 product plan.');
      return;
    }
    if (!this.isApp() && (individualPlans.length !== 1 || individualPlans[0].durationInMonths !== 0)) {
      this.toast.show('Products must have exactly one price plan.');
      return;
    }
    if (this.isApp() && (individualPlans.length > 3 || groupPlans.length > 3)) {
      this.toast.show('Software products allow maximum 3 individual and 3 group plans.');
      return;
    }

    const normalizedPlans = this.productPlans.map((p) => ({
      productPlanId: p.productPlanId,
      planType: p.planType,
      price: Number(p.price),
      offerPrice: p.offerPrice == null ? undefined : Number(p.offerPrice),
      durationInMonths: Number(p.durationInMonths),
      noOfLicensesAssigned: p.planType === 'Individual' ? 1 : Number(p.noOfLicensesAssigned),
      freePlan: this.isApp() && p.freePlan === true,
      freeMonth: this.isApp() && p.freePlan ? Math.max(1, Number(p.freeMonth) || 1) : undefined,
      planPoints: this.isApp() ? p.planPoints.map((point) => point.trim()).filter(Boolean) : []
    }));

    if (normalizedPlans.some((p) => !Number.isFinite(p.price) || p.price < 0 || !Number.isFinite(p.durationInMonths) || p.durationInMonths < 0 || !Number.isFinite(p.noOfLicensesAssigned) || p.noOfLicensesAssigned < 1)) {
      this.toast.show('Please enter valid price, duration, and license count for all product plans.');
      return;
    }

    const offerStartUtc = this.localDateTimeToUtc(this.offerStartLocal);
    const offerEndUtc = this.localDateTimeToUtc(this.offerEndLocal);
    if (this.isAdvertisement && (!offerStartUtc || !offerEndUtc || new Date(offerEndUtc) <= new Date(offerStartUtc))) {
      this.toast.show('Enter a valid offer start and end time.');
      return;
    }
    if (this.isAdvertisement && normalizedPlans.some((p) => p.offerPrice == null || !Number.isFinite(p.offerPrice) || p.offerPrice < 0 || p.offerPrice >= p.price)) {
      this.toast.show('Every advertised plan requires an offer price lower than its normal price.');
      return;
    }

    if (this.isApp() && normalizedPlans.some((p) => p.durationInMonths < 1)) {
      this.toast.show('For software, Duration (Months) must be at least 1.');
      return;
    }

    const payload = {
      title: this.title.trim(),
      productCategoryId: this.productCategoryId,
      subcategoryId: this.subcategoryId ?? undefined,
      logoFileNameBase64: this.logoFileNameBase64 || undefined,
      productPreviewImagesBase64: this.productPreviewImagesBase64,
      productPdfBase64: this.productPdfBase64 || undefined,
      isApp: this.isApp(),
      siteUrl: this.siteUrl.trim() || undefined,
      softwareDriveUrl: this.softwareDriveUrl.trim() || undefined,
      shortDescription: this.shortDescription.trim() || undefined,
      productDescription: this.productDescription.trim() || undefined,
      features: this.features.trim() || undefined,
      uniformity: this.uniformity.trim() || undefined,
      enhancedPerformance: this.enhancedPerformance.trim() || undefined,
      qualityImprovement: this.qualityImprovement.trim() || undefined,
      efficiency: this.efficiency.trim() || undefined,
      scope: this.scope.trim() || undefined,
      whatisit: this.whatisit.trim(),
      keyFeatures: this.keyFeatures.trim(),
      whereisused: this.whereisused.trim(),
      youtubeVideoLink: this.youtubeVideoLink.trim() || undefined,
      shippingPrice: this.isApp() ? 0 : Number(this.shippingPrice),
      gstTax: this.isApp() ? 0 : Number(this.gstTax),
      sensorTypes: this.isApp() ? [] : this.selectedSensorTypes,
      interfaceTypes: this.isApp() ? [] : this.selectedInterfaceTypes,
      isUpcoming: this.isUpcoming,
      isAdvertisement: this.isAdvertisement,
      offerStartUtc: this.isAdvertisement ? offerStartUtc : undefined,
      offerEndUtc: this.isAdvertisement ? offerEndUtc : undefined,
      isActive: this.isActive
    };

    const editing = this.isEdit();
    if (editing && !this.productId) {
      this.toast.show('Unable to update product: missing product id.');
      return;
    }

    this.loading.set(true);
    const request$ = editing
      ? this.api.updateProduct(this.productId!, payload)
      : this.api.createProduct(payload);

    request$.subscribe({
      next: (created) => {
        const id = created?.productId ?? this.productId ?? null;
        if (!id) {
          this.loading.set(false);
          this.toast.show(this.isEdit() ? 'Product updated successfully.' : 'Product created successfully.');
          void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
          return;
        }

        const plansPayload = normalizedPlans.map((p) => ({
          productPlanId: p.productPlanId,
          planType: p.planType,
          price: p.price,
          offerPrice: this.isAdvertisement ? p.offerPrice : undefined,
          durationInMonths: p.durationInMonths,
          noOfLicensesAssigned: p.noOfLicensesAssigned,
          freePlan: p.freePlan,
          freeMonth: p.freeMonth,
          planPoints: p.planPoints,
          isActive: true
        }));

        this.api.replaceProductPlans(id, plansPayload).subscribe({
          next: () => {
            this.applyAdminSettings(id).subscribe({
              next: () => {
                this.loading.set(false);
                this.toast.show(
                  this.isEdit()
                    ? (this.isApp() ? 'Software updated successfully.' : 'Product updated successfully.')
                    : (this.isApp() ? 'Software created successfully.' : 'Product created successfully.')
                );
                void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
              },
              error: () => {
                this.loading.set(false);
                this.toast.show('Saved, but failed to update admin settings.');
                void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
              }
            });
          },
          error: () => {
            this.loading.set(false);
            this.toast.show('Saved, but failed to update product plans.');
          }
        });
      },
      error: () => {
        this.loading.set(false);
        this.toast.show(this.isEdit() ? 'Failed to update product.' : 'Failed to create product.');
      }
    });
  }

  private applyAdminSettings(productId: number) {
    const calls = [
      this.api.setProductHomeBanner(productId, this.isHomeBanner),
      this.api.setProductSmallBanner(productId, this.isSmallBanner),
      this.api.setProductReviewVisibility(productId, this.showUserReviews),
      this.api.setProductReviewFormVisibility(productId, this.showUserReviewForm)
    ];

    return forkJoin(calls);
  }

  async deleteCurrent(): Promise<void> {
    if (!this.productId || !this.isEdit()) {
      return;
    }

    const shouldDelete = await this.confirm.confirm({
      title: 'Delete product',
      message: `Delete product "${this.title || `#${this.productId}`}"?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      destructive: true
    });

    if (!shouldDelete) {
      return;
    }

    this.loading.set(true);
    this.api.deleteProduct(this.productId).subscribe({
      next: () => {
        this.loading.set(false);
        this.toast.show('Product deleted.');
        void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Failed to delete product.');
      }
    });
  }

  goBack(): void {
    void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
  }

  toggleSensorType(value: string): void {
    this.selectedSensorTypes = this.selectedSensorTypes.includes(value)
      ? this.selectedSensorTypes.filter((item) => item !== value)
      : [...this.selectedSensorTypes, value];
  }

  toggleInterfaceType(value: string): void {
    this.selectedInterfaceTypes = this.selectedInterfaceTypes.includes(value)
      ? this.selectedInterfaceTypes.filter((item) => item !== value)
      : [...this.selectedInterfaceTypes, value];
  }

  selectedSensorLabel(): string {
    return this.selectedSensorTypes.length > 0 ? this.selectedSensorTypes.join(', ') : 'Select sensor types';
  }

  selectedInterfaceLabel(): string {
    return this.selectedInterfaceTypes.length > 0 ? this.selectedInterfaceTypes.join(', ') : 'Select interface types';
  }

  openYoutubeVideoLinkInput(): void {
    this.showYoutubeVideoLinkInput = true;
    this.youtubeVideoLinkInput = '';
  }

  cancelYoutubeVideoLinkInput(): void {
    this.showYoutubeVideoLinkInput = false;
    this.youtubeVideoLinkInput = '';
  }

  addYoutubeVideoLink(): void {
    const value = this.youtubeVideoLinkInput.trim();
    if (!value) {
      this.toast.show('Please enter a YouTube video link.');
      return;
    }
    this.youtubeVideoLink = value;
    this.showYoutubeVideoLinkInput = false;
    this.youtubeVideoLinkInput = '';
  }

  removeYoutubeVideoLink(): void {
    this.youtubeVideoLink = '';
    this.youtubeVideoLinkInput = '';
    this.showYoutubeVideoLinkInput = false;
  }

  openSiteUrlInput(): void {
    this.showSiteUrlInput = true;
    this.siteUrlInput = '';
  }

  cancelSiteUrlInput(): void {
    this.showSiteUrlInput = false;
    this.siteUrlInput = '';
  }

  addSiteUrl(): void {
    const value = this.siteUrlInput.trim();
    if (!value) {
      this.toast.show('Please enter a site URL.');
      return;
    }
    this.siteUrl = value;
    this.showSiteUrlInput = false;
    this.siteUrlInput = '';
  }

  removeSiteUrl(): void {
    this.siteUrl = '';
    this.siteUrlInput = '';
    this.showSiteUrlInput = false;
  }

  openSoftwareDriveUrlInput(): void {
    this.showSoftwareDriveUrlInput = true;
    this.softwareDriveUrlInput = '';
  }

  cancelSoftwareDriveUrlInput(): void {
    this.showSoftwareDriveUrlInput = false;
    this.softwareDriveUrlInput = '';
  }

  addSoftwareDriveUrl(): void {
    const value = this.softwareDriveUrlInput.trim();
    if (!value) {
      this.toast.show('Please enter a software drive URL.');
      return;
    }
    this.softwareDriveUrl = value;
    this.showSoftwareDriveUrlInput = false;
    this.softwareDriveUrlInput = '';
  }

  removeSoftwareDriveUrl(): void {
    this.softwareDriveUrl = '';
    this.softwareDriveUrlInput = '';
    this.showSoftwareDriveUrlInput = false;
  }

  private loadProduct(id: number): void {
    this.loading.set(true);
    this.api.getProductById(id, true).subscribe({
      next: (product) => {
        this.title = product.title;
        this.productCategoryId = product.productCategoryId;
        this.subcategoryId = product.subcategoryId ?? null;
        this.isAppValue = !!product.isApp;
        this.shippingPrice = product.shippingPrice;
        this.gstTax = product.gstTax;
        this.siteUrl = product.siteUrl ?? '';
        this.softwareDriveUrl = product.softwareDriveUrl ?? '';
        this.shortDescription = product.shortDescription ?? '';
        this.productDescription = product.productDescription ?? '';
        this.features = product.features ?? '';
        this.uniformity = product.uniformity ?? '';
        this.enhancedPerformance = product.enhancedPerformance ?? '';
        this.qualityImprovement = product.qualityImprovement ?? '';
        this.efficiency = product.efficiency ?? '';
        this.scope = product.scope ?? '';
        this.whatisit = product.whatisit;
        this.keyFeatures = product.keyFeatures;
        this.whereisused = product.whereisused;
        this.youtubeVideoLink = product.youtubeVideoLink ?? '';
        this.selectedSensorTypes = [...product.sensorTypes];
        this.selectedInterfaceTypes = [...product.interfaceTypes];
        this.isUpcoming = product.isUpcoming;
        this.isAdvertisement = product.isAdvertisement;
        this.offerStartLocal = this.utcToLocalDateTime(product.offerStartUtc);
        this.offerEndLocal = this.utcToLocalDateTime(product.offerEndUtc);
        this.isActive = product.isActive ?? true;
        this.logoFileNameBase64 = product.logoFileNameBase64 ?? '';
        this.productPreviewImagesBase64 = [...(product.productPreviewImagesBase64 ?? [])];
        this.productPdfBase64 = product.productPdfBase64 ?? '';
        this.isHomeBanner = product.isHomeBanner;
        this.isSmallBanner = product.isSmallBanner;
        this.showUserReviews = product.showUserReviews;
        this.showUserReviewForm = product.showUserReviewForm;

        this.api.getProductPlans(id).subscribe({
          next: (plans) => {
            if (plans.length > 0) {
              this.productPlans = plans.map((p) => ({
                _key: crypto.randomUUID(),
                productPlanId: p.productPlanId,
                planType: p.planType,
                price: p.price,
                offerPrice: p.offerPrice,
                durationInMonths: p.durationInMonths,
                noOfLicensesAssigned: p.noOfLicensesAssigned,
                groupPlanMonth: 0,
                groupPlanPrice: 0,
                groupNoOfLicenses: 0,
          freePlan: p.freePlan,
          freeMonth: p.freeMonth ?? 0,
          planPoints: [...p.planPoints]
              }));
            } else {
              this.productPlans = [
                {
                  _key: crypto.randomUUID(),
                  planType: 'Individual',
                  price: Number(product.price) || 0,
                  offerPrice: undefined,
                  durationInMonths: product.isApp ? 1 : 0,
                  noOfLicensesAssigned: 1,
                  groupPlanMonth: 0,
                  groupPlanPrice: 0,
                  groupNoOfLicenses: 0,
                  freePlan: false,
                  freeMonth: 0,
                  planPoints: []
                }
              ];
            }

            this.ensurePlansForMode();
            this.loading.set(false);
          },
          error: () => {
            this.ensurePlansForMode();
            this.loading.set(false);
          }
        });
      },
      error: () => {
        this.loading.set(false);
        this.toast.show('Unable to load product.');
        void this.router.navigate(['/admin'], { queryParams: { tab: 'products' } });
      }
    });
  }

  addPlan(planType: 'Individual' | 'Group' = 'Individual'): void {
    const existing = this.productPlans.filter((plan) => plan.planType === planType);
    if (this.isApp() && existing.length >= 3) {
      this.toast.show(`Software products allow maximum 3 ${planType.toLowerCase()} plans.`);
      return;
    }

    const previous = existing.at(-1);

    this.productPlans = [
      ...this.productPlans,
      {
        _key: crypto.randomUUID(),
        planType,
        price: previous?.price ?? 0,
        offerPrice: undefined,
        durationInMonths: this.isApp() ? Math.max(1, Number(previous?.durationInMonths) || 1) : 0,
        noOfLicensesAssigned: planType === 'Individual' ? 1 : Math.max(1, Number(previous?.noOfLicensesAssigned) || 1),
        groupPlanMonth: 0,
        groupPlanPrice: 0,
        groupNoOfLicenses: 0,
        freePlan: previous?.freePlan ?? false,
        freeMonth: previous?.freeMonth ?? 0,
        planPoints: [...(previous?.planPoints ?? [])]
      }
    ];

    this.ensurePlansForMode();
  }

  addPlanPoint(plan: { planPoints: string[] }): void {
    plan.planPoints = [...plan.planPoints, ''];
  }

  private defaultPlanPoints(): string[] {
    return [
      'Full software dashboard',
      'Standard updates included',
      'Email support',
      'Secure cloud backup'
    ];
  }

  removePlan(plan: { _key: string; planType: 'Individual' | 'Group' }): void {
    const sameType = this.productPlans.filter((item) => item.planType === plan.planType);
    if (sameType.length <= 1 && plan.planType === 'Individual' && !this.isApp()) {
      this.toast.show('At least one product plan is required.');
      return;
    }
    this.productPlans = this.productPlans.filter((item) => item._key !== plan._key);
    this.ensurePlansForMode();
  }

  private loadCategories(): void {
    this.api.getProductCategories(true).subscribe({
      next: (categories) => {
        this.productCategories = categories
          .filter((item) => item.isActive !== false)
          .sort((a, b) => a.title.localeCompare(b.title));
      },
      error: () => {
        this.toast.show('Unable to load product categories.');
      }
    });
  }

  private loadSubcategories(): void {
    this.api.getProductSubcategories(undefined, true).subscribe({
      next: (subcategories) => {
        this.productSubcategories = [...subcategories].sort((a, b) => a.title.localeCompare(b.title));
      },
      error: () => {
        this.toast.show('Unable to load product subcategories.');
      }
    });
  }

  subcategoriesForSelectedCategory(): ProductSubcategory[] {
    return this.productSubcategories.filter((subcategory) =>
      subcategory.productCategoryId === this.productCategoryId
      && (subcategory.isActive !== false || subcategory.productSubcategoryId === this.subcategoryId)
    );
  }

  onCategoryChange(value: number): void {
    this.productCategoryId = Number(value);
    this.subcategoryId = null;
  }

  private localDateTimeToUtc(value: string): string | undefined {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }

  private utcToLocalDateTime(value?: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  }

  private async fileToDataUrl(file: File): Promise<string> {
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  }

  removeProductPdf(): void {
    this.productPdfBase64 = '';
  }

  removeLogoImage(): void {
    this.logoFileNameBase64 = '';
  }

  removePreviewImage(index: number): void {
    if (index < 0 || index >= this.productPreviewImagesBase64.length) {
      return;
    }
    this.productPreviewImagesBase64 = this.productPreviewImagesBase64.filter((_, i) => i !== index);
  }

  previewImageSrc(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      return '';
    }

    if (trimmed.startsWith('data:image/')) {
      return trimmed;
    }

    return `data:${this.inferImageMimeFromBase64(trimmed)};base64,${trimmed}`;
  }

  previewPdfSrc(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
      return '';
    }

    if (trimmed.startsWith('data:application/pdf')) {
      return trimmed;
    }

    return `data:application/pdf;base64,${trimmed}`;
  }

  private inferImageMimeFromBase64(base64: string): string {
    if (base64.startsWith('/9j/')) return 'image/jpeg';
    if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
    if (base64.startsWith('R0lGOD')) return 'image/gif';
    if (base64.startsWith('UklGR')) return 'image/webp';
    if (base64.startsWith('Qk')) return 'image/bmp';
    if (base64.startsWith('PHN2Zy')) return 'image/svg+xml';
    return 'image/png';
  }

}
