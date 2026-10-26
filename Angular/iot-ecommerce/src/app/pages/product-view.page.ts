import { CurrencyPipe, DatePipe, DOCUMENT, Location, isPlatformBrowser } from '@angular/common';
import { Component, computed, ElementRef, Inject, OnDestroy, PLATFORM_ID, ViewChild, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, Meta, SafeResourceUrl, Title } from '@angular/platform-browser';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { ComboOffer, Product, ProductPlan, ProductReview, SoftwareApp } from '../core/models';
import { SoftwareAppsService } from '../core/software-apps.service';
import { ToastService } from '../core/toast.service';
import { WishlistService } from '../core/wishlist.service';
import { AuthService } from '../core/auth.service';
import { productLogoImageSrc, productPreviewImageSources, toImageDataUrl } from '../core/image-data-url';
import { ComboOfferBannerComponent } from '../shared/combo-offer-banner.component';

type SoftwarePlanCard = {
  productPlanId?: number;
  planType: 'Individual' | 'Group';
  price: number;
  durationInMonths: number;
  noOfLicensesAssigned: number;
  offerPrice?: number;
  effectivePrice?: number;
  isOfferActive?: boolean;
  groupPlanMonth?: number;
  groupPlanPrice?: number;
  groupNoOfLicenses?: number;
  freePlan: boolean;
  freeMonth?: number;
  planPoints: string[];
};

@Component({
  selector: 'app-product-view-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, ComboOfferBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="view-shell">
      @if (loading()) {
        <p class="state-message">Loading product details...</p>
      } @else if (message()) {
        <p class="state-message error">{{ message() }}</p>
      } @else if (product()) {
        <div class="detail-back-row">
          <button type="button" class="back-link btn-view" (click)="goBack()">
            <span aria-hidden="true">‹</span> {{ returnLinkLabel() }}
          </button>
        </div>
        <article class="detail-card">
          <div class="title-row">
            <div class="title-meta">
              <h2>
                <img class="title-logo" [src]="logoSrc(product()!)" [alt]="product()!.title + ' logo'" />
                <span class="title-copy">
                  <span class="title-name">{{ product()!.title }}</span>
                  @if (hasText(product()!.productCategoryName)) {
                    <span class="title-category">{{ product()!.productCategoryName }}</span>
                  }
                </span>
              </h2>
            </div>
            @if (isSoftwareProduct(product()!) && !isFromAdmin()) {
              <button
                type="button"
                class="software-wishlist-button"
                [class.active]="isInWishlist(product()!.productId)"
                (click)="onWishlistToggle(product()!)"
                [attr.aria-pressed]="isInWishlist(product()!.productId)"
                [attr.aria-label]="isInWishlist(product()!.productId) ? 'Remove ' + product()!.title + ' from wishlist' : 'Add ' + product()!.title + ' to wishlist'">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
              </button>
            }
          </div>

          <div class="product-head">
            <div class="preview-gallery">
              @if (visiblePreviewImages(product()!).length > 0) {
                <div class="thumb-strip">
                  @for (img of visiblePreviewImages(product()!); track $index; let i = $index) {
                    <button
                      type="button"
                      class="thumb-option"
                      [class.active]="i === currentImageIndex()"
                      (click)="selectImage(i)">
                      <img [src]="imageSrc(img)" [alt]="'Preview thumbnail ' + (i + 1)" />
                    </button>
                  }
                </div>
                <div
                  class="slideshow"
                  (pointerdown)="onSlidePointerDown($event)"
                  (pointermove)="onSlidePointerMove($event)"
                  (pointerup)="onSlidePointerUp($event)"
                  (pointercancel)="onSlidePointerCancel($event)"
                  (pointerleave)="onSlidePointerLeave($event)">
                  @if (previewImages(product()!).length > 1) {
                    <button type="button" class="slide-nav prev" (click)="moveToPreviousImage()" aria-label="Previous image"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
                    <button type="button" class="slide-nav next" (click)="moveToNextImage()" aria-label="Next image"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
                  }
                  <div class="slide-window">
                    <img class="hero-image" [src]="previewImageSrc(product()!)" [alt]="product()!.title + ' preview image'" />
                  </div>
                </div>
              } @else {
                <div class="sample-preview" aria-label="Sample preview image">
                  <img class="thumb-image fallback" [src]="logoSrc(product()!)" [alt]="product()!.title" />
                  <span>Sample Preview Image</span>
                </div>
              }
            </div>
            <div class="head-content">
              @if (product()!.isUpcoming) {
                <div class="head-line">
                  <span class="badge">Upcoming</span>
                </div>
              }
              @if (!isSoftwareProduct(product()!)) {
                <div class="price-row">
                  <p class="price"><strong>Price:</strong> @if (hasVisibleProductOffer(product()!)) { <del>{{ normalProductPrice(product()!) | currency:'INR' }}</del> } {{ displayedProductOfferPrice(product()!) | currency: 'INR' }}</p>
                  @if (hasVisibleProductOffer(product()!)) { <small class="offer-countdown">{{ productOfferTimeLabel(product()!) }}</small> }
                <div class="action-row">
                  @if (isFromAdmin()) {
                    <button type="button" class="primary" (click)="goToUpdateProduct(product()!.productId)">Update Product</button>
                  } @else {
                    <button type="button" (click)="addToCart(product()!)">Add to Cart</button>
                    <button
                      type="button"
                      class="wishlist-fab"
                      [class.active]="isInWishlist(product()!.productId)"
                      (click)="onWishlistToggle(product()!)"
                      [attr.aria-pressed]="isInWishlist(product()!.productId)"
                      [attr.aria-label]="isInWishlist(product()!.productId) ? 'Remove from wishlist' : 'Save to wishlist'">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
                      <span class="sr-only">
                        @if (isInWishlist(product()!.productId)) { Remove from wishlist } @else { Add to wishlist }
                      </span>
                    </button>
                  }
                </div>
                </div>
              }
            </div>
          </div>

          @if (isSoftwareProduct(product()!) && showIndividualPlans() && softwarePlanCards().length > 0) {
            <section class="plans-section">
              <h3>Individual Product Plan</h3>
              <div class="plans-grid">
                @for (plan of softwarePlanCards(); track (plan.productPlanId ?? $index); let i = $index) {
                  <div class="plan-card">
                    <div class="plan-title">{{ planTitle(i) }}</div>
                    <div class="plan-price-wrap">
                      @if (hasVisiblePlanOffer(plan)) {
                        <span class="plan-old-price">{{ displayPlanPrice(plan.price) }}</span>
                      }
                      <span class="plan-price">{{ displayPlanPrice(finalPlanPrice(plan)) }}</span>
                    </div>
                    @if (hasVisiblePlanOffer(plan)) { <small class="offer-countdown">{{ productOfferTimeLabel(product()!) }}</small> }
                    <div class="plan-duration">{{ planDurationLabel(plan) }}</div>
                    <div class="plan-features">
                      <div class="feature-row">✓ {{ plan.durationInMonths }} month access</div>
                      @if (plan.freePlan) {
                        <div class="feature-row">✓ Free plan: {{ plan.freeMonth || 1 }} month{{ (plan.freeMonth || 1) === 1 ? '' : 's' }}</div>
                      } @else {
                        <div class="feature-row">✓ No free plan</div>
                      }
                      <div class="feature-row">✓ {{ plan.noOfLicensesAssigned }} license{{ plan.noOfLicensesAssigned > 1 ? 's' : '' }} included</div>
                      @for (point of plan.planPoints; track $index) {
                        <div class="feature-row">✓ {{ point }}</div>
                      }
                    </div>
                    <button type="button" class="plan-cta" (click)="addSoftwarePlanToCart(product()!, plan, i)">BUY</button>
                  </div>
                }
              </div>
            </section>
          }

          @if (isSoftwareProduct(product()!) && showGroupPlans()) {
            <section class="plans-section">
              <h3>Group Product Plans</h3>
              <div class="plans-grid">
                @for (plan of groupPlanCards(); track (plan.productPlanId ?? $index); let i = $index) {
                  <div class="plan-card group-plan-card">
                    <div class="plan-title">{{ planTitle(i) }}</div>
                    <div class="plan-price-wrap">
                      @if (hasVisiblePlanOffer(plan)) { <span class="plan-old-price">{{ displayPlanPrice(plan.price) }}</span> }
                      <span class="plan-price">{{ displayPlanPrice(finalPlanPrice(plan)) }}</span>
                    </div>
                    @if (hasVisiblePlanOffer(plan)) { <small class="offer-countdown">{{ productOfferTimeLabel(product()!) }}</small> }
                    <div class="plan-duration">{{ planDurationLabel(plan) }}</div>
                    <div class="plan-features">
                      <div class="feature-row">✓ {{ plan.durationInMonths }} month group access</div>
                      @if (plan.freePlan) {
                        <div class="feature-row">✓ Free plan: {{ plan.freeMonth || 1 }} month{{ (plan.freeMonth || 1) === 1 ? '' : 's' }}</div>
                      } @else {
                        <div class="feature-row">✓ No free plan</div>
                      }
                      <div class="feature-row">✓ {{ plan.noOfLicensesAssigned }} licenses included</div>
                      @for (point of plan.planPoints; track $index) {
                        <div class="feature-row">✓ {{ point }}</div>
                      }
                    </div>
                    <button type="button" class="plan-cta" (click)="addGroupSoftwarePlanToCart(product()!, plan, i)">BUY</button>
                  </div>
                }
              </div>
            </section>
          } @else if (isSoftwareProduct(product()!) && !isCurrentSoftwareSubscribed() && groupPlanCards().length > 0) {
            <section class="plans-section group-plan-hint-section">
              <h3>Group Product Plan</h3>
              <p class="group-plan-hint">Once the group is created, the user can view the group plans.</p>
            </section>
          }

          @if (isSoftwareProduct(product()!) && currentSoftwareSubscription(); as subscriptionApp) {
            <div class="section">
              <h3>Subscription</h3>
              @if (subscriptionApp.licenseStartOn) {
                <p><strong>Start Date:</strong> {{ formatDate(subscriptionApp.licenseStartOn) }}</p>
              }
              @if (subscriptionApp.licenseEndOn) {
                <p><strong>End Date:</strong> {{ formatDate(subscriptionApp.licenseEndOn) }}</p>
              }
            </div>
          }

          @if (hasText(product()!.whatisit)) {
            <div class="section">
              <h3>Description</h3>
              <p>{{ product()!.whatisit }}</p>
            </div>
          }

          @if (hasItems(product()!.sensorTypes)) {
            <div class="section">
              <h3>Sensor Type</h3>
              <p>{{ commaSeparated(product()!.sensorTypes) }}</p>
            </div>
          }

          @if (hasItems(product()!.interfaceTypes)) {
            <div class="section">
              <h3>Interface Type</h3>
              <p>{{ commaSeparated(product()!.interfaceTypes) }}</p>
            </div>
          }

          @if (hasText(product()!.keyFeatures)) {
            <div class="section">
              <h3>Key Features</h3>
              <p>{{ product()!.keyFeatures }}</p>
            </div>
          }

          @if (hasText(product()!.whereisused)) {
            <div class="section">
              <h3>Where Is It Used</h3>
              <p>{{ product()!.whereisused }}</p>
            </div>
          }

          @if (hasText(product()!.shortDescription)) {
            <div class="section">
              <h3>Short Description</h3>
              <p>{{ product()!.shortDescription }}</p>
            </div>
          }

          @if (hasText(product()!.productDescription)) {
            <div class="section">
              <h3>Product Description</h3>
              <p>{{ product()!.productDescription }}</p>
            </div>
          }

          @if (hasText(product()!.features)) {
            <div class="section">
              <h3>Features</h3>
              <p>{{ product()!.features }}</p>
            </div>
          }

          @if (hasText(product()!.uniformity)) {
            <div class="section">
              <h3>Uniformity</h3>
              <p>{{ product()!.uniformity }}</p>
            </div>
          }

          @if (hasText(product()!.enhancedPerformance)) {
            <div class="section">
              <h3>Enhanced Performance</h3>
              <p>{{ product()!.enhancedPerformance }}</p>
            </div>
          }

          @if (hasText(product()!.qualityImprovement)) {
            <div class="section">
              <h3>Quality Improvement</h3>
              <p>{{ product()!.qualityImprovement }}</p>
            </div>
          }

          @if (hasText(product()!.efficiency)) {
            <div class="section">
              <h3>Efficiency</h3>
              <p>{{ product()!.efficiency }}</p>
            </div>
          }

          @if (hasText(product()!.scope)) {
            <div class="section">
              <h3>Scope</h3>
              <p>{{ product()!.scope }}</p>
            </div>
          }

          @if (hasText(product()!.softwareDriveUrl)) {
            <div class="section">
              <h3>Software Drive URL</h3>
              <a [href]="externalUrl(product()!.softwareDriveUrl)" target="_blank" rel="noopener noreferrer">
                Open Software Drive Link
              </a>
            </div>
          }

          @if (hasText(product()!.youtubeVideoLink)) {
            <div class="section">
              <h3>YouTube Video</h3>
              @if (youtubeEmbedUrl(product()!.youtubeVideoLink); as _embedUrl) {
                <button type="button" class="video-trigger" (click)="openYoutubeVideo(product()!.youtubeVideoLink)">
                  <img
                    class="video-trigger-thumb"
                    [src]="youtubeThumbnail(product()!.youtubeVideoLink)"
                    alt="YouTube video thumbnail"
                    loading="lazy"
                    decoding="async" />
                  <span class="video-play-indicator material-symbols-outlined" aria-hidden="true">play_circle</span>
                </button>
              } @else {
                <a
                  [href]="externalUrl(product()!.youtubeVideoLink)"
                  target="_blank"
                  rel="noopener noreferrer">
                  Watch on YouTube
                </a>
              }
            </div>
          }

          @if (activeVideoUrl()) {
            <div class="video-modal" (click)="closeYoutubeVideo()">
              <div class="video-modal-card" (click)="$event.stopPropagation()">
                <button type="button" class="video-close" (click)="closeYoutubeVideo()" aria-label="Close video">X</button>
                <iframe
                  [src]="activeVideoUrl()"
                  title="Product YouTube Video"
                  loading="lazy"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowfullscreen>
                </iframe>
              </div>
            </div>
          }

          @if (hasText(product()!.productPdfBase64)) {
            <div class="section">
              <h3>Product PDF</h3>
              <a href="" (click)="openProductPdf($event, product()!.productId)">
                View Product PDF
              </a>
            </div>
          }

          @if (product()!.showUserReviews || product()!.showUserReviewForm) {
            <div class="section reviews-section">
              <div class="section-head">
                <h3>User Reviews</h3>
                <span class="section-sub">
                  @if (product()!.showUserReviewForm) { Share your experience } @else { Reviews only }
                </span>
              </div>

              @if (product()!.showUserReviewForm) {
                <form class="review-form" (ngSubmit)="submitReview()" #reviewForm="ngForm">
                  <div class="form-row">
                    <div>
                      <label for="reviewer">Name</label>
                      <input id="reviewer" name="reviewer" [(ngModel)]="newReview.reviewer" required autocomplete="off" />
                    </div>
                    <div>
                      <label for="rating">Review Value</label>
                      <select id="rating" name="rating" [(ngModel)]="newReview.rating" required>
                        <option [ngValue]="5">5</option>
                        <option [ngValue]="4">4</option>
                        <option [ngValue]="3">3</option>
                        <option [ngValue]="2">2</option>
                        <option [ngValue]="1">1</option>
                      </select>
                    </div>
                  </div>

                  <label for="reason">Reason</label>
                  <textarea
                    id="reason"
                    name="reason"
                    [(ngModel)]="newReview.reason"
                    rows="3"
                    required
                    maxlength="800"></textarea>

                  <div class="review-actions">
                    <button type="submit" [disabled]="reviewForm.invalid || reviewSubmitting()">Post Review</button>
                    @if (reviewForm.invalid) {
                      <span class="hint">Fill all fields to post.</span>
                    } @else if (reviewSubmitting()) {
                      <span class="hint">Posting your review...</span>
                    }
                  </div>
                </form>
              } @else {
                <p class="state-message">Submitting new reviews is currently disabled for this product.</p>
              }

              @if (reviewsLoading()) {
                <p class="state-message">Loading reviews...</p>
              } @else if (reviewsMessage()) {
                <p class="state-message">{{ reviewsMessage() }}</p>
              } @else if (reviews().length === 0) {
                <p class="state-message">No reviews yet. Be the first to share your experience.</p>
              } @else {
                <div class="reviews-grid">
                  @for (review of reviews(); track review.productReviewId) {
                    <article class="review-card">
                      <div class="review-header">
                        <span class="reviewer">{{ review.reviewer }}</span>
                        <span class="rating">{{ review.rating }}/5</span>
                      </div>
                      <p class="review-body">{{ review.reason }}</p>
                    </article>
                  }
                </div>
              }
            </div>
          }

          @if (!isFromAdmin() && comboOffersLoaded() && visibleComboOffers().length) {
            <section class="combo-offers" aria-label="Hardware and software combo offers">
              <div class="combo-heading">
                <span class="combo-badge">COMBO OFFER</span>
                <div><h3>Combo Offer</h3><p>Hardware + software in one limited-time bundle.</p></div>
                @if (visibleComboOffers().length > 1) {
                  <div class="combo-carousel-controls" aria-label="Combo offer carousel controls">
                    <button type="button" (click)="moveComboOffer(-1)" aria-label="Previous combo offer">‹</button>
                    <span aria-live="polite">{{ activeComboIndex() + 1 }} / {{ visibleComboOffers().length }}</span>
                    <button type="button" (click)="moveComboOffer(1)" aria-label="Next combo offer">›</button>
                  </div>
                }
              </div>
              <div class="combo-grid" aria-live="polite">
                @for (offer of visibleComboOffers(); track offer.id; let index = $index) {
                  @if (index === activeComboIndex()) {
                  <article class="combo-card">
                    <div class="combo-label">Combo Offer</div>
                    <div class="combo-products">
                      @if (offer.hardwareItems?.length) {
                        @for (item of offer.hardwareItems || []; track item.productId) {
                          <button type="button" class="combo-product-link" (click)="openComboOffer(offer)">{{ item.title }}</button>
                        }
                      } @else { <button type="button" class="combo-product-link" (click)="openComboOffer(offer)">{{ offer.hardwareTitle }}</button> }
                      <span>+</span>
                      @if (offer.softwareItems?.length) {
                        @for (title of comboSoftwareTitles(offer); track title) {
                          <button type="button" class="combo-product-link" (click)="openComboOffer(offer)">{{ title }}</button>
                        }
                      } @else { <button type="button" class="combo-product-link" (click)="openComboOffer(offer)">{{ offer.softwareTitle }}</button> }
                    </div>
                    <span>{{ comboPlanCount(offer) }} {{ comboPlanCount(offer) === 1 ? 'software plan' : 'software plans' }} included</span>
                    <div class="combo-price-parts">
                      <span>Hardware <strong>{{ offer.hardwarePrice | currency:'INR' }} once</strong></span>
                      <span>Software <strong>{{ offer.softwarePrice | currency:'INR' }}</strong> across included plans</span>
                    </div>
                    <div class="combo-total"><span>Combo offer price</span><strong>{{ comboPrice(product()!, offer) | currency:'INR' }}</strong></div>
                    @if (offer.discountPercent) { <span class="combo-saving">Save {{ comboSaving(product()!, offer) | currency:'INR' }} ({{ offer.discountPercent }}%)</span> }
                    <span class="combo-ends">Offer ends {{ offer.offerEndUtc | date:'medium' }}</span>
                    <div class="combo-actions">
                      <button type="button" class="combo-details" (click)="openComboOffer(offer)">Full Details</button>
                      <button type="button" (click)="addComboToCart(product()!, offer)">Add to Cart</button>
                      <button type="button" class="combo-wishlist" [class.active]="isComboInWishlist(offer.id)" (click)="toggleComboWishlist(offer)">{{ isComboInWishlist(offer.id) ? 'Remove from Wishlist' : 'Add to Wishlist' }}</button>
                    </div>
                  </article>
                  }
                }
              </div>
              @if (visibleComboOffers().length > 1) {
                <div class="combo-carousel-dots" aria-label="Choose a combo offer">
                  @for (offer of visibleComboOffers(); track offer.id; let index = $index) {
                    <button type="button" [class.active]="index === activeComboIndex()" (click)="goToComboOffer(index)" [attr.aria-label]="'Show combo offer ' + (index + 1)" [attr.aria-current]="index === activeComboIndex() ? 'true' : null"></button>
                  }
                </div>
              }
            </section>
          } @else if (!isFromAdmin() && comboOffersLoaded() && product(); as currentProduct) {
            <app-combo-offer-banner returnFrom="products" [productIds]="[currentProduct.productId]" />
          }

          <div class="section similar-section">
            <div class="section-head" style="text-align: center;">
              <h3>Similar Products</h3>
            </div>
            @if (similarLoading()) {
              <p class="state-message">Loading similar products...</p>
            } @else if (similarMessage()) {
              <p class="state-message">{{ similarMessage() }}</p>
            } @else {
              <div class="similar-grid">
                @for (item of similarProducts(); track item.productId) {
                  <article class="similar-card"
                    (click)="openProduct(item)" tabindex="0"
                    (keydown.enter)="openProduct(item)"
                    (keydown.space)="openProduct(item); $event.preventDefault()">
                    <img [src]="logoSrc(item)" [alt]="item.title" />
                    <div class="similar-meta">
                      <p class="title">{{ item.title }}</p>
                      <p class="price">{{ item.price | currency: 'INR' }}</p>
                      @if (hasText(item.productCategoryName)) {
                        <p class="category">{{ item.productCategoryName }}</p>
                      }
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        </article>
      }
    </section>
  `,
  styles: `
    .combo-offers { width: min(100%, 1080px); margin: 1.5rem auto; padding: 1.4rem; border-radius: 1rem; color: white; background: linear-gradient(120deg, #141b2d 0%, #253a5c 62%, #b71921 160%); box-shadow: 0 14px 35px #14213d24; }
    .combo-heading { display: flex; align-items: center; justify-content: center; gap: 1rem; text-align: center; flex-wrap: wrap; }
    .combo-heading h3, .combo-heading p { margin: 0; }
    .combo-heading p { margin-top: .25rem; color: #dce6f2; }
    .combo-badge { padding: .42rem .65rem; border-radius: .35rem; background: #e31b23; font-size: .72rem; font-weight: 800; letter-spacing: .08em; white-space: nowrap; }
    .combo-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; margin-top: 1rem; }
    .combo-carousel-controls { display:flex; align-items:center; gap:.5rem; margin-left:auto; white-space:nowrap; }
    .combo-carousel-controls span { min-width:3rem; font-size:.8rem; font-weight:800; }
    .combo-carousel-controls button { display:grid; place-items:center; width:38px; height:38px; padding:0; border:1px solid #ffffff80; border-radius:50%; background:#ffffff20; color:#fff; font-size:1.5rem; cursor:pointer; }
    .combo-carousel-controls button:hover { background:#fff; color:#e84b20; }
    .combo-carousel-dots { display:flex; justify-content:center; flex-wrap:wrap; gap:.5rem; margin-top:1rem; }
    .combo-carousel-dots button { width:9px; height:9px; padding:0; border:0; border-radius:999px; background:#ffffff80; cursor:pointer; }
    .combo-carousel-dots button.active { width:24px; background:#fff; }
    .combo-card { display: grid; gap: .65rem; padding: 1rem; border: 1px solid #ffffff2e; border-radius: .8rem; background: #ffffff12; backdrop-filter: blur(4px); }
    .combo-products { display: flex; align-items: center; gap: .55rem; flex-wrap: wrap; }
    .combo-products strong { font-size: 1.05rem; }
    .combo-card .combo-product-link { padding: 0; border: 0; background: transparent; color: white; font-size: 1.05rem; font-weight: 800; text-decoration: underline; text-underline-offset: .2rem; }
    .combo-price-parts { display: flex; gap: 1rem; flex-wrap: wrap; color: #dce6f2; }
    .combo-price-parts span { display: grid; font-size: .78rem; }
    .combo-price-parts strong { color: white; font-size: 1rem; }
    .combo-total { display: flex; justify-content: space-between; align-items: baseline; padding-top: .65rem; border-top: 1px solid #ffffff30; }
    .combo-total > strong { font-size: 1.55rem; }
    .combo-total small { margin-left: .18rem; font-size: .72rem; font-weight: 500; }
    .combo-saving { color: #b9f8c9; font-weight: 700; }
    .combo-ends { color: #dce6f2; font-size: .78rem; }
    .combo-label { color:#fff; font-size:.76rem; font-weight:900; letter-spacing:.1em; }
    .combo-card button { padding:.72rem 1rem; background:#fff; color:#e84b20; border:1px solid #ff5a2b; border-radius:.5rem; font-weight:800; cursor:pointer; }
    .combo-card button:not(.combo-product-link):hover { background:#ff5a2b; color:#fff; }
    .combo-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: .65rem; }
    .combo-card .combo-details { border: 1px solid #ffffff70; background: #ffffff1c; }
    .combo-card .combo-wishlist { border: 1px solid #ffffff70; background: #ffffff12; }
    .combo-card .combo-wishlist.active { background: white; color: #9d1c23; }
    @media (max-width: 640px) { .combo-actions { grid-template-columns: 1fr; } .combo-heading { align-items: flex-start; text-align: left; } .combo-carousel-controls { width:100%; justify-content:flex-end; } }
    .view-shell { background: transparent; border: none; border-radius: 0; padding: 1rem 0; }
    .detail-back-row {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      margin: 0 0 .9rem;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      white-space: nowrap;
      color: #ff0000;
      background-color: #ffffff;
      font-weight: 600;
      margin: 0;
      padding: 5px;
      box-shadow: 0 5px 10px #4846461f;
      border: none;
      border-radius: 5px;
      width: auto;
      min-width: 110px;
      padding-inline: 12px;
      cursor: pointer;
      font: inherit;
    }
    .back-link:hover {
      color: #ffffff;
      background-color: #ff0000;
    }
    .state-message { margin: .5rem 0; color: #264b57; }
    .state-message.error { color: #a11f1f; }
    .detail-card { display: grid; gap: .9rem; }
    .title-row { display: flex; align-items: center; justify-content: space-between; gap: .8rem; flex-wrap: wrap; }
    .title-meta {
      display: grid;
      gap: .25rem;
    }
    .software-wishlist-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 46px;
      height: 46px;
      padding: 0;
      border: 1px solid #c9ddea;
      border-radius: .55rem;
      color: #214d67;
      background: #fff;
      font-weight: 700;
      cursor: pointer;
    }
    .software-wishlist-button svg, .wishlist-fab svg { width: 21px; height: 21px; fill: transparent; stroke: currentColor; stroke-width: 1.9; }
    .software-wishlist-button:hover, .software-wishlist-button.active { border-color: #d24141; color: #b91c1c; background: #fff5f5; }
    .software-wishlist-button.active svg, .wishlist-fab.active svg { fill: currentColor; }
    .title-row h2 {
      margin: 0;
      color: #173e4a;
      flex: 1;
      display: inline-flex;
      align-items: flex-start;
      gap: .85rem;
    }
    .title-copy {
      display: grid;
      gap: .35rem;
      align-content: center;
    }
    .title-name {
      font-size: clamp(2rem, 2.8vw, 2.8rem);
      line-height: 1.12;
      font-weight: 700;
      letter-spacing: .01em;
      color: #214d67;
    }
    .title-logo {
      width: 112px;
      height: 112px;
      object-fit: contain;
      border: 1px solid #c9ddea;
      border-radius: 1.1rem;
      background: #fff;
      padding: .45rem;
      box-shadow: 0 8px 20px rgba(13, 47, 64, .08);
      flex: 0 0 auto;
    }
    .title-category {
      margin: 0;
      color: #1e6f92;
      font-size: 1.15rem;
      font-weight: 500;
      line-height: 1.3;
    }
    .title-actions { display: inline-flex; gap: .45rem; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
    .wishlist-fab {
      width: 46px;
      height: 46px;
      border-radius: .6rem;
      border: 1px solid #d7e6ed;
      background: #fff;
      color: #c0392b;
      font-size: 1.05rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 22px rgba(13, 47, 64, .08);
      cursor: pointer;
      transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease, color .15s ease, border-color .15s ease;
      padding: 0;
    }
    .wishlist-fab:hover { transform: translateY(-1px); border-color: #c7685e; box-shadow: 0 14px 26px rgba(13, 47, 64, .12); }
    .wishlist-fab.active { background: linear-gradient(180deg, #c64232, #992418); border-color: #992418; color: #fff; box-shadow: 0 14px 26px rgba(153, 36, 24, .26); }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .product-head {
      padding: 0;
      display: grid;
      grid-template-columns: minmax(360px, 640px) 1fr;
      gap: 1rem;
      align-items: start;
    }
    .preview-gallery {
      display: grid;
      grid-template-columns: 78px 1fr;
      gap: .65rem;
      align-items: start;
    }
    .thumb-strip {
      display: grid;
      grid-auto-rows: 68px;
      gap: .5rem;
    }
    .thumb-image {
      width: 110px;
      height: 78px;
      object-fit: cover;
      border: 1px solid #d7e6ed;
      border-radius: .5rem;
    }
    .thumb-image.fallback {
      width: 100%;
      height: 270px;
      border-radius: .8rem;
      object-fit: contain;
      background: #fff;
      padding: .5rem;
    }
    .sample-preview {
      border: 1px solid #d7e6ed;
      border-radius: .8rem;
      background: linear-gradient(180deg, #ffffff 0%, #f4f9fc 100%);
      display: grid;
      place-items: center;
      gap: .2rem;
      padding: .45rem;
      min-height: 350px;
    }
    .sample-preview span {
      color: #4f6c77;
      font-size: .8rem;
      font-weight: 600;
    }
    .head-line { display: flex; align-items: center; gap: .45rem; flex-wrap: wrap; }
    .badge {
      border: 1px solid #c98d1d;
      background: #fff7e8;
      color: #8c5f07;
      border-radius: 999px;
      font-size: .72rem;
      padding: .12rem .5rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .02em;
    }
    .price-row { display: grid; gap: .6rem; margin-top: .55rem; justify-items: start; }
    .price-row .price { margin: 0; color: #1f4855; font-size: 1.1rem; }
    .action-row { display: inline-flex; gap: .45rem; flex-wrap: wrap; align-items: center; }
    .price-row button {
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .55rem;
      padding: .5rem .8rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
    }
    .price-row button:hover { background-color: #111827; color: #fff; }
    .price-row button.primary { background: #111827; color: #fff; }
    .price-row button.primary:hover { background: #000; }
    .plans-section { margin-top: .2rem; }
    .plans-section h3 {
      margin: 0 0 1.1rem;
      font-size: 2rem;
      font-weight: 700;
      color: #1f2937;
    }
    .plans-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
      align-items: start;
    }
    .plan-card {
      border: 1px solid #ff4a4a;
      border-radius: .9rem;
      padding: 1rem;
      background: #fff;
      box-shadow: 0 12px 24px rgba(17, 24, 39, .12);
      display: grid;
      gap: .7rem;
      min-height: 470px;
      width: 100%;
      align-content: start;
    }
    .group-plan-card {
      border-color: #0f766e;
      background: linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%);
    }
    .group-plan-hint-section {
      margin-top: 1rem;
    }
    .group-plan-hint {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      margin: 0;
      border: 1px solid #fca5a5;
      border-radius: .45rem;
      background: #fff7f7;
      color: #b91c1c;
      padding: .65rem .9rem;
      font-size: 1rem;
      font-weight: 700;
    }
    .plan-title {
      font-size: 2rem;
      font-weight: 700;
      text-transform: uppercase;
      text-align: center;
      letter-spacing: .01em;
      line-height: 1;
      color: #1f2937;
    }
    .plan-price-wrap {
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: .55rem;
      min-height: 56px;
    }
    .plan-old-price {
      color: #ef4444;
      text-decoration: line-through;
      font-size: 2.6rem;
      font-weight: 700;
      line-height: 1;
    }
    .plan-price {
      font-weight: 800;
      text-align: center;
      font-size: 3rem;
      color: #111827;
      line-height: 1;
    }
    .plan-duration {
      margin-top: -.15rem;
      text-align: center;
      font-size: 1.5rem;
      color: #4b5563;
      font-weight: 500;
    }
    .plan-features {
      display: grid;
      gap: .6rem;
      margin-top: .45rem;
    }
    .feature-row {
      display: flex;
      align-items: center;
      gap: .3rem;
      font-size: 1.1rem;
      color: #3f3f46;
      line-height: 1.35;
    }
    .plan-cta {
      border: none;
      border-radius: .5rem;
      padding: .68rem 1rem;
      background: #fff;
      color: #ff1f1f;
      font-size: 1.8rem;
      font-weight: 700;
      text-transform: uppercase;
      box-shadow: 0 10px 20px rgba(15, 23, 42, .18);
      margin-top: auto;
      cursor: pointer;
    }
    .plan-cta:hover { background: #fff1f1; }
    .section { border: none; border-radius: 0; padding: .2rem 0; }
    .section h3 { margin: 0 0 .35rem; color: #1d4450; }
    .section p { margin: 0; color: #2b525e; line-height: 1.45; }
    .section a { color: #0f6f83; font-weight: 600; text-decoration: none; }
    .section a:hover { text-decoration: underline; }
    .section-head { display: flex; align-items: baseline; gap: .5rem; }
    .section-sub { color: #4a6b78; font-size: .9rem; }
    .reviews-section { margin-top: .35rem; }
    .reviews-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: .65rem; }
    .review-card { border: 1px solid #d7e6ed; border-radius: .8rem; padding: .65rem; background: #fff; box-shadow: 0 10px 22px rgba(13, 47, 64, .06); display: grid; gap: .3rem; }
    .review-header { display: flex; justify-content: space-between; align-items: center; }
    .reviewer { font-weight: 700; color: #1c3f4a; }
    .rating { font-weight: 700; color: #0f6f83; }
    .review-title { margin: 0; font-weight: 700; color: #214b59; }
    .review-body { margin: 0; color: #3d5a64; }
    .review-form { border: 1px solid #d7e6ed; border-radius: .8rem; padding: .75rem; display: grid; gap: .55rem; background: #f8fcff; }
    .review-form label { font-weight: 700; color: #1c3f4a; margin-bottom: .15rem; display: block; }
    .review-form input, .review-form select, .review-form textarea {
      width: 100%;
      border: 1px solid #c9dde6;
      border-radius: .55rem;
      padding: .45rem .55rem;
      font: inherit;
      color: #1c3f4a;
      background: #fff;
    }
    .review-form .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: .55rem; }
    .review-actions { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; }
    .review-actions button {
      background: #0f6f83;
      color: #fff;
      border: none;
      border-radius: .55rem;
      padding: .48rem .9rem;
      cursor: pointer;
      font-weight: 700;
    }
    .review-actions button:disabled { opacity: .5; cursor: not-allowed; }
    .review-actions .hint { color: #4a6b78; font-size: .9rem; }
    .similar-section { margin-top: .4rem; position: relative; }
    .similar-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem; padding: .5rem .25rem 1rem; }
    .similar-card { border: 1px solid #d7e6ed; border-radius: 1rem; padding: .8rem; display: grid; align-content: start; gap: .65rem; background: #fff; box-shadow: 0 8px 24px rgba(13, 47, 64, .13); transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease; cursor: pointer; min-height: 100%; overflow: hidden; }
    .similar-card:hover, .similar-card:focus-visible { transform: translateY(-3px); box-shadow: 0 16px 32px rgba(13, 47, 64, .14); border-color: #adc8d6; outline: none; }
    .similar-card img { width: 100%; height: 150px; object-fit: contain; border-radius: .65rem; border: 1px solid #d7e6ed; }
    .similar-meta { display: grid; gap: .15rem; }
    .similar-meta .title { margin: 0; font-weight: 700; color: #1c3f4a; }
    .similar-meta .price { margin: 0; color: #0f6f83; font-weight: 700; }
    .similar-meta .category { margin: 0; color: #4a6b78; font-size: .9rem; }
    .similar-dots { display: flex; gap: .35rem; justify-content: center; margin-top: .5rem; }
    .similar-dots button { width: 10px; height: 10px; border-radius: 50%; border: 1px solid #adc8d6; background: #fff; padding: 0; cursor: pointer; }
    .similar-dots button.active { background: #0f6f83; border-color: #0f6f83; }
    .video-trigger {
      position: relative;
      display: block;
      width: min(100%, 760px);
      margin: 0 auto .5rem;
      border: 1px solid #d7e6ed;
      border-radius: .7rem;
      overflow: hidden;
      background: #000;
      cursor: pointer;
      padding: 0;
    }
    .video-trigger-thumb {
      width: 100%;
      aspect-ratio: 16 / 9;
      display: block;
      object-fit: cover;
      border: 0;
    }
    .video-play-indicator {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: rgba(15, 111, 131, .9);
      color: #fff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 1.4rem;
      box-shadow: 0 10px 24px rgba(0, 0, 0, .35);
      pointer-events: none;
    }
    .video-modal {
      position: fixed;
      inset: 0;
      z-index: 1200;
      background: rgba(0, 0, 0, .75);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .video-modal-card {
      width: min(100%, 980px);
      border-radius: .75rem;
      background: #101317;
      border: 1px solid #1f2a35;
      box-shadow: 0 20px 48px rgba(0, 0, 0, .5);
      overflow: hidden;
      position: relative;
    }
    .video-modal-card iframe {
      width: 100%;
      aspect-ratio: 16 / 9;
      border: 0;
      display: block;
    }
    .video-close {
      position: absolute;
      right: .5rem;
      top: .5rem;
      z-index: 2;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(255, 255, 255, .45);
      background: rgba(0, 0, 0, .55);
      color: #fff;
      cursor: pointer;
    }
    .hero-image {
      width: 100%;
      height: 350px;
      border-radius: .8rem;
      border: 1px solid #d7e6ed;
      object-fit: cover;
      display: block;
    }
    .slideshow {
      position: relative;
      width: 100%;
      max-width: none;
      touch-action: pan-y;
      cursor: grab;
      user-select: none;
      overflow: hidden;
      border-radius: .8rem;
      background: linear-gradient(180deg, #f8fcff 0%, #eef6fb 100%);
    }
    .slide-window {
      width: 100%;
      overflow: hidden;
      border-radius: .8rem;
      border: 1px solid #d7e6ed;
      background: #fff;
      padding: .5rem;
    }
    .thumb-option {
      border: 1px solid #d7e6ed;
      border-radius: .5rem;
      overflow: hidden;
      background: #fff;
      padding: 0;
      cursor: pointer;
    }
    .thumb-option.active { border-color: #0f6f83; box-shadow: 0 0 0 2px rgba(15, 111, 131, .16); }
    .thumb-option img { width: 100%; height: 68px; object-fit: cover; display: block; }
    .slide-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 38px;
      height: 38px;
      border-radius: 50%;
      border: 1px solid rgba(184, 207, 218, .9);
      background: rgba(255, 255, 255, .84);
      color: #143844;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
      padding: 0;
      font-size: 1.05rem;
      font-weight: 700;
      backdrop-filter: blur(3px);
      box-shadow: 0 8px 16px rgba(12, 38, 48, .18);
      opacity: .94;
      transition: transform .18s ease, background-color .18s ease, color .18s ease, opacity .18s ease;
    }
    .slide-nav.prev { left: .45rem; }
    .slide-nav.next { right: .45rem; }
    .slide-nav:hover {
      background: #0f6f83;
      color: #fff;
      transform: translateY(-50%) scale(1.05);
      opacity: 1;
    }
    @media (max-width: 900px) {
      .product-head { grid-template-columns: 1fr; }
      .title-name { font-size: clamp(1.5rem, 5.4vw, 2rem); }
      .title-category { font-size: 1rem; }
      .preview-gallery { grid-template-columns: 1fr; }
      .thumb-strip {
        grid-auto-flow: column;
        grid-auto-columns: minmax(76px, 1fr);
        grid-auto-rows: unset;
        overflow-x: auto;
      }
      .hero-image { height: 260px; }
      .thumb-image.fallback { height: 200px; }
      .sample-preview { min-height: 250px; }
      .action-row { width: 100%; }
      .price-row button { width: 100%; }
      .plans-grid { grid-template-columns: 1fr; }
      .plans-section h3 { font-size: 1.5rem; }
      .plan-card { min-height: auto; }
      .plan-price { font-size: 2.4rem; }
      .plan-old-price { font-size: 2rem; }
      .plan-duration { font-size: 1.25rem; }
      .feature-row { font-size: 1rem; }
      .plan-cta { font-size: 1.45rem; }
      .title-row { flex-direction: column; align-items: flex-start; }
      .review-card { grid-template-columns: 1fr; }
      .similar-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 767px) {
      .view-shell {
        padding: .45rem .35rem 1.5rem;
        color: #1f1717;
      }
      .detail-card { gap: .7rem; }
      .detail-back-row {
        margin: 0 0 .45rem;
      }
      .back-link {
        min-width: 0;
        min-height: 1.45rem;
        padding: .15rem .4rem;
        border-radius: .25rem;
        color: #6a2926;
        background: transparent;
        box-shadow: none;
        font-size: .55rem;
        font-weight: 600;
      }
      .back-link:hover {
        color: #bd0000;
        background: transparent;
      }
      .title-row {
        display: block;
      }
      .title-row h2 {
        display: grid;
        grid-template-columns: 3rem minmax(0, 1fr);
        gap: .55rem;
        align-items: center;
      }
      .title-logo {
        width: 3rem;
        height: 3rem;
        padding: .25rem;
        border-radius: .45rem;
        box-shadow: 0 4px 10px rgba(74, 31, 27, .1);
      }
      .title-copy { gap: .1rem; }
      .title-name {
        font-size: 1.25rem;
        line-height: 1.1;
        color: #17100f;
      }
      .title-category {
        font-size: .62rem;
        color: #6a514d;
      }
      .product-head {
        display: block;
      }
      .preview-gallery {
        display: none;
      }
      .head-content {
        width: 100%;
      }
      .head-line { margin-top: .35rem; }
      .badge {
        font-size: .48rem;
        padding: .08rem .35rem;
      }
      .price-row {
        display: grid;
        gap: .35rem;
        margin: .45rem 0 .25rem;
        padding: .55rem .65rem;
        border: 1px solid #efd6d2;
        border-radius: .45rem;
        background: #fff;
      }
      .price-row .price {
        font-size: 1rem;
        color: #17100f;
      }
      .action-row {
        width: 100%;
        justify-content: center;
        gap: .35rem;
      }
      .price-row button {
        width: 100%;
        min-height: 1.75rem;
        padding: .25rem .55rem;
        border: 1px solid #efbbb6;
        border-radius: .3rem;
        color: #bd0000;
        background: #fff;
        font-size: .58rem;
      }
      .price-row .wishlist-fab {
        width: 1.75rem;
        flex: 0 0 1.75rem;
        color: #6a2926;
      }
      .plans-section { margin-top: .75rem; }
      .plans-section h3 {
        margin: 0 0 .45rem;
        color: #17100f;
        font-size: .82rem;
        font-weight: 700;
      }
      .plans-grid { gap: .55rem; }
      .plan-card,
      .group-plan-card {
        min-height: 0;
        padding: .55rem;
        gap: .35rem;
        border-radius: .45rem;
        box-shadow: 0 3px 10px rgba(74, 31, 27, .07);
      }
      .plan-title {
        font-size: .62rem;
        letter-spacing: .04em;
      }
      .plan-price-wrap { min-height: 1.5rem; gap: .2rem; }
      .plan-price { font-size: 1.35rem; }
      .plan-old-price { font-size: .7rem; }
      .plan-duration { font-size: .55rem; }
      .plan-features {
        gap: .18rem;
        margin-top: .2rem;
        padding-top: .35rem;
        border-top: 1px solid #f0d7d3;
      }
      .feature-row {
        gap: .2rem;
        font-size: .52rem;
        line-height: 1.3;
        color: #6a514d;
      }
      .plan-cta {
        min-height: 1.55rem;
        padding: .2rem .5rem;
        border: 1px solid #efbbb6;
        color: #bd0000;
        font-size: .58rem;
        box-shadow: none;
      }
      .section {
        padding: .2rem 0;
      }
      .section h3 {
        margin: 0 0 .15rem;
        color: #17100f;
        font-size: .68rem;
      }
      .section p,
      .section a {
        color: #6a514d;
        font-size: .55rem;
        line-height: 1.35;
      }
      .similar-section { margin-top: .55rem; }
      .similar-grid {
        display: flex;
        grid-template-columns: none;
        gap: .35rem;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scrollbar-width: none;
        padding: .35rem .25rem 1rem;
      }
      .similar-grid::-webkit-scrollbar { display: none; }
      .similar-card {
        flex: 0 0 calc((100% - .35rem) / 2);
        scroll-snap-align: start;
        gap: .25rem;
        padding: .5rem;
        border-radius: .7rem;
        box-shadow: 0 5px 16px rgba(13, 47, 64, .13);
      }
      .similar-card img {
        height: 4rem;
        border-radius: .45rem;
      }
      .similar-meta .title { font-size: .55rem; }
      .similar-meta .price { font-size: .52rem; }
      .similar-meta .category { font-size: .48rem; }
      .similar-dots { margin-top: .25rem; }
      .similar-dots button { width: 6px; height: 6px; }
      .detail-back-row { margin-bottom: .7rem; }
    }
  `
})
export class ProductViewPageComponent implements OnDestroy {
  @ViewChild('similarScroller') private similarScroller?: ElementRef<HTMLDivElement>;
  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly message = signal('');
  readonly isFromAdmin = signal(false);
  readonly isSoftwareDetailsView = signal(false);
  readonly currentImageIndex = signal(0);
  readonly returnLink = signal('/products');
  readonly returnLinkLabel = signal('Back to Products');
  readonly returnQueryParams = signal<Params | undefined>(undefined);
  readonly similarProducts = signal<Product[]>([]);
  readonly similarLoading = signal(false);
  readonly similarMessage = signal('');
  readonly similarIndex = signal(0);
  readonly softwarePlans = signal<ProductPlan[]>([]);
  readonly now = signal(Date.now());
  readonly comboOffers = signal<ComboOffer[]>([]);
  readonly comboOffersLoaded = signal(false);
  readonly selectedComboIndex = signal(0);
  readonly activeComboOfferId = signal<number | null>(null);
  readonly visibleComboOffers = computed(() => this.comboOffers().filter(offer => offer.isActive &&
    new Date(offer.offerStartUtc).getTime() <= this.now() && this.now() < new Date(offer.offerEndUtc).getTime()));
  readonly activeComboIndex = computed(() => Math.min(this.selectedComboIndex(), Math.max(0, this.visibleComboOffers().length - 1)));
  readonly userGroupCount = signal(0);
  similarVisibleCount = 4;
  readonly reviews = signal<ProductReview[]>([]);
  readonly reviewsLoading = signal(false);
  readonly reviewsMessage = signal('');
  readonly reviewSubmitting = signal(false);
  readonly activeVideoUrl = signal<SafeResourceUrl | null>(null);
  newReview = {
    reviewer: '',
    rating: 5,
    reason: ''
  };
  readonly placeholderImage = '/nav-logo.svg';
  private readonly swipeThresholdPx = 44;
  private readonly autoSlideIntervalMs = 4000;
  private slidePointerId: number | null = null;
  private slideStartX = 0;
  private slideDeltaX = 0;
  private autoSlideTimer: ReturnType<typeof setInterval> | null = null;
  private offerClock: ReturnType<typeof setInterval> | null = null;
  private readonly resizeHandler = () => this.updateSimilarVisible();
  private routeSub?: Subscription;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly wishlist: WishlistService,
    private readonly auth: AuthService,
    private readonly softwareApps: SoftwareAppsService,
    private readonly router: Router,
    private readonly location: Location,
    private readonly toast: ToastService,
    private readonly sanitizer: DomSanitizer,
    private readonly pageTitle: Title,
    private readonly meta: Meta,
    @Inject(DOCUMENT) private readonly document: Document,
    @Inject(PLATFORM_ID) private readonly platformId: object
  ) {
    this.updateSimilarVisible();
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('resize', this.resizeHandler, { passive: true });
      this.offerClock = setInterval(() => this.now.set(Date.now()), 1000);
    }
    this.routeSub = combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params]) => {
      const id = Number(params.get('id'));
      this.applyRouteContext();
      this.loadUserGroupCount();
      this.loadProductDetails(id);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    this.stopAutoSlide();
    if (this.offerClock) clearInterval(this.offerClock);
    this.activeVideoUrl.set(null);
    if (isPlatformBrowser(this.platformId)) window.removeEventListener('resize', this.resizeHandler);
  }

  goBack(): void {
    // Preserve filters, category selections, and the exact page that opened this
    // detail view. The route-based fallback remains for detail URLs opened directly.
    if (isPlatformBrowser(this.platformId) && window.history.length > 1) {
      this.location.back();
      return;
    }

    void this.router.navigate([this.returnLink()], { queryParams: this.returnQueryParams() });
  }

  private applyRouteContext(): void {
    const from = this.route.snapshot.queryParamMap.get('from');
    const tab = this.route.snapshot.queryParamMap.get('tab');
    const categoryIdRaw = this.route.snapshot.queryParamMap.get('categoryId');
    const view = (this.route.snapshot.queryParamMap.get('view') || '').toLowerCase();
    const categoryId = categoryIdRaw ? Number(categoryIdRaw) : NaN;
    const hasCategoryContext = Number.isFinite(categoryId) && categoryId > 0;
    const fromAdmin = from === 'admin';
    const fromHome = from === 'home';
    const fromSoftware = from === 'software';
    const comboOfferId = Number(this.route.snapshot.queryParamMap.get('comboOfferId'));
    this.activeComboOfferId.set(Number.isFinite(comboOfferId) && comboOfferId > 0 ? comboOfferId : null);

    this.isFromAdmin.set(fromAdmin);
    this.isSoftwareDetailsView.set(fromSoftware);
    this.returnQueryParams.set(undefined);

    if (fromAdmin) {
      this.returnLink.set('/admin');
      this.returnLinkLabel.set('Back to Admin');
      this.returnQueryParams.set({ tab: tab || 'products' });
      return;
    }

    if (fromHome) {
      this.returnLink.set('/');
      this.returnLinkLabel.set('Back to Home');
      return;
    }

    if (fromSoftware) {
      this.returnLink.set('/software');
      this.returnLinkLabel.set('Back to Software');
      return;
    }

    if (hasCategoryContext) {
      this.returnLink.set('/products');
      this.returnLinkLabel.set('Back to Products');
      this.returnQueryParams.set(view === 'category' ? { categoryId, view: 'category' } : { categoryId });
      return;
    }

    this.returnLink.set('/products');
    this.returnLinkLabel.set('Back to Products');
  }

  private loadProductDetails(id: number): void {
    this.selectedComboIndex.set(0);
    this.comboOffersLoaded.set(false);
    if (!Number.isFinite(id) || id <= 0) {
      this.product.set(null);
      this.comboOffers.set([]);
      this.softwarePlans.set([]);
      this.stopAutoSlide();
      this.loading.set(false);
      this.message.set('Invalid product id.');
      return;
    }

    this.loading.set(true);
    this.message.set('');
    const fromAdmin = this.isFromAdmin();
    this.api.getProductById(id, fromAdmin).subscribe({
      next: (product) => {
        this.product.set(product);
        this.comboOffers.set([]);
        if (!fromAdmin) {
          const hardwareId = this.isSoftwareProduct(product) ? undefined : product.productId;
          const softwareId = this.isSoftwareProduct(product) ? product.productId : undefined;
          this.api.getComboOffers(hardwareId, softwareId).subscribe({
            next: offers => {
              this.comboOffers.set(offers);
              this.comboOffersLoaded.set(true);
              const linkedIndex = this.visibleComboOffers().findIndex(offer => offer.id === this.activeComboOfferId());
              this.selectedComboIndex.set(Math.max(0, linkedIndex));
            },
            error: () => { this.comboOffers.set([]); this.comboOffersLoaded.set(true); }
          });
        } else {
          this.comboOffersLoaded.set(true);
        }
        this.updateProductMetadata(product);
        this.loadSoftwarePlans(product);
        this.currentImageIndex.set(0);
        this.startAutoSlide();
        this.loading.set(false);
        this.message.set('');
        this.loadSimilarProducts(product);
        this.loadReviews(product);
      },
      error: () => {
        this.product.set(null);
        this.comboOffersLoaded.set(true);
        this.softwarePlans.set([]);
        this.stopAutoSlide();
        this.loading.set(false);
        this.message.set('Unable to load product details.');
      }
    });
  }

  logoSrc(product: Product): string {
    return productLogoImageSrc(product, this.placeholderImage);
  }

  hasText(value: string | null | undefined): value is string {
    return typeof value === 'string' && value.trim().length > 0;
  }

  hasItems(values: string[] | null | undefined): boolean {
    return Array.isArray(values) && values.some((item) => this.hasText(item));
  }

  commaSeparated(values: string[] | null | undefined): string {
    if (!Array.isArray(values)) {
      return '';
    }
    return values.map((item) => (item || '').trim()).filter((item) => item.length > 0).join(', ');
  }

  previewImages(product: Product): string[] {
    return productPreviewImageSources(product);
  }

  previewImageSrc(product: Product): string {
    const images = this.previewImages(product);
    if (images.length > 0) {
      const safeIndex = Math.min(this.currentImageIndex(), images.length - 1);
      return this.imageSrc(images[safeIndex]);
    }

    return this.logoSrc(product);
  }

  visiblePreviewImages(product: Product): string[] {
    return this.previewImages(product).slice(0, 9);
  }

  selectImage(index: number): void {
    const product = this.product();
    if (!product) {
      return;
    }
    const count = this.previewImages(product).length;
    if (count === 0) {
      this.currentImageIndex.set(0);
      return;
    }
    const safe = Math.min(Math.max(index, 0), count - 1);
    this.currentImageIndex.set(safe);
    this.restartAutoSlide();
  }

  previousImage(product: Product): void {
    const count = this.previewImages(product).length;
    if (count <= 1) {
      return;
    }

    this.currentImageIndex.set((this.currentImageIndex() - 1 + count) % count);
  }

  nextImage(product: Product): void {
    const count = this.previewImages(product).length;
    if (count <= 1) {
      return;
    }

    this.currentImageIndex.set((this.currentImageIndex() + 1) % count);
  }

  imageSrc(base64?: string): string {
    return toImageDataUrl(base64, this.placeholderImage);
  }

  youtubeEmbedUrl(url?: string): SafeResourceUrl | null {
    const id = this.extractYouTubeId(url);
    if (!id) {
      return null;
    }

    return this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube.com/embed/${id}?autoplay=1&rel=0`);
  }

  youtubeWatchUrl(url?: string): string {
    const id = this.extractYouTubeId(url);
    if (id) {
      return `https://www.youtube.com/watch?v=${id}`;
    }
    return this.externalUrl(url);
  }

  externalUrl(url?: string): string {
    return this.normalizeExternalUrl(url);
  }

  youtubeThumbnail(url?: string): string {
    const id = this.extractYouTubeId(url);
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : this.placeholderImage;
  }

  openYoutubeVideo(url?: string): void {
    const embedUrl = this.youtubeEmbedUrl(url);
    if (!embedUrl) {
      return;
    }
    this.activeVideoUrl.set(embedUrl);
  }

  closeYoutubeVideo(): void {
    this.activeVideoUrl.set(null);
  }

  openProduct(target: Product): void {
    const productId = target.productId;
    const current = this.product()?.productId;
    if (current === productId) {
      return;
    }
    if (this.isSoftwareProduct(target) || this.isSoftwareDetailsView()) {
      void this.router.navigate(['/products', productId], { queryParams: { from: 'software' } });
      return;
    }
    void this.router.navigate(['/products', productId], { queryParamsHandling: 'merge' });
  }

  addToCart(product: Product): void {
    this.cart.addItem(
      {
        productId: product.productId,
        isSoftware: this.isSoftwareProduct(product),
        name: product.title,
        price: product.price,
        shippingPrice: product.shippingPrice,
        discountPrice: product.discountPrice,
        gstTax: product.gstTax,
        imageUrl: this.logoSrc(product)
      },
      1
    );
    this.toast.show(`${product.title} added to cart.`);
    void this.router.navigateByUrl('/products');
  }

  planTitle(index: number): string {
    if (index === 0) return 'Basic';
    if (index === 1) return 'Pro';
    if (index === 2) return 'Team';
    return `Plan ${index + 1}`;
  }

  displayPlanPrice(price: number): string {
    const value = Number(price);
    if (!Number.isFinite(value) || value < 0) {
      return '₹0';
    }
    return `₹${Math.round(value).toLocaleString('en-IN')}`;
  }

  hasPlanDiscount(plan: SoftwarePlanCard): boolean {
    return this.finalPlanPrice(plan) < Number(plan.price);
  }

  hasGroupPlan(plan: SoftwarePlanCard): boolean {
    return Number(plan.groupPlanMonth) > 0 &&
      Number(plan.groupPlanPrice) >= 0 &&
      Number(plan.groupNoOfLicenses) > 0;
  }

  showGroupPlans(): boolean {
    const product = this.product();
    const groupAlreadyPurchased = !!product && this.softwareApps.isGroupPlanSubscribed(product.productId);
    return this.userGroupCount() > 0 && this.groupPlanCards().length > 0 && !groupAlreadyPurchased;
  }

  showIndividualPlans(): boolean {
    const product = this.product();
    if (!product) {
      return false;
    }

    const hasIndividualPlan = this.softwareApps.isIndividualPlanSubscribed(product.productId);
    const hasGroupPlan = this.softwareApps.isGroupPlanSubscribed(product.productId);

    // Once a user owns an individual plan, show only the group-plan upgrade.
    // Once a user owns a group plan, show only the individual-plan option.
    // With no subscription, keep the normal individual plans visible.
    return !hasIndividualPlan || hasGroupPlan;
  }

  finalPlanPrice(plan: SoftwarePlanCard): number {
    if (this.hasVisiblePlanOffer(plan)) return Math.max(0, Number(plan.isOfferActive ? plan.effectivePrice : plan.offerPrice) || 0);
    return Math.max(0, Number(plan.price) || 0);
  }

  addSoftwarePlanToCart(product: Product, plan: SoftwarePlanCard, index: number): void {
    this.cart.addItem(
      {
        productId: product.productId,
        isSoftware: true,
        productPlanId: plan.productPlanId,
        planName: this.planTitle(index),
        durationInMonths: plan.durationInMonths,
        name: product.title,
        price: this.finalPlanPrice(plan),
        shippingPrice: 0,
        discountPrice: 0,
        gstTax: 0,
        imageUrl: this.logoSrc(product)
      },
      1
    );
    this.toast.show(`${product.title} (${this.planTitle(index)}) added to cart.`);
    void this.router.navigateByUrl('/cart');
  }

  addGroupSoftwarePlanToCart(product: Product, plan: SoftwarePlanCard, index: number): void {
    this.cart.addItem(
      {
        productId: product.productId,
        isSoftware: true,
        isGroupPlan: true,
        productPlanId: plan.productPlanId,
        planName: `Group ${this.planTitle(index)}`,
        durationInMonths: plan.durationInMonths,
        name: product.title,
        price: this.finalPlanPrice(plan),
        shippingPrice: 0,
        discountPrice: 0,
        gstTax: 0,
        imageUrl: this.logoSrc(product)
      },
      1
    );
    this.toast.show(`${product.title} (Group ${this.planTitle(index)}) added to cart.`);
    void this.router.navigateByUrl('/cart');
  }

  softwarePlanCards(): SoftwarePlanCard[] {
    const loaded = this.softwarePlans().filter((p) => p.planType === 'Individual');
    if (loaded.length > 0) {
      return loaded.map((p) => ({
        productPlanId: p.productPlanId,
        planType: 'Individual',
        price: Number(p.price) || 0,
        durationInMonths: Number(p.durationInMonths) || 1,
        noOfLicensesAssigned: Math.max(1, Number(p.noOfLicensesAssigned) || 1),
        offerPrice: p.offerPrice,
        effectivePrice: p.effectivePrice,
        isOfferActive: p.isOfferActive,
        freePlan: p.freePlan,
        freeMonth: p.freeMonth,
        planPoints: p.planPoints
      }));
    }

    const product = this.product();
    if (!product || !this.isSoftwareProduct(product)) {
      return [];
    }

    const base = Math.max(99, Number(product.price) || 99);
    return [
      { planType: 'Individual', price: 0, durationInMonths: 1, noOfLicensesAssigned: 1, freePlan: true, freeMonth: 1, planPoints: [] },
      { planType: 'Individual', price: base, durationInMonths: 6, noOfLicensesAssigned: 1, freePlan: false, planPoints: [] },
      { planType: 'Individual', price: Math.round(base * 2), durationInMonths: 12, noOfLicensesAssigned: 1, freePlan: false, planPoints: [] }
    ];
  }

  openComboOffer(offer: ComboOffer): void {
    void this.router.navigate(['/combo-offers', offer.id], {
      queryParams: { from: this.isSoftwareProduct(this.product()!) ? 'software' : 'products' }
    });
  }

  comboSoftwareTitles(offer: ComboOffer): string[] {
    return [...new Set((offer.softwareItems || []).map(item => item.title))];
  }

  comboPlanCount(offer: ComboOffer): number { return offer.softwareItems?.length || 1; }

  moveComboOffer(direction: -1 | 1): void {
    const count = this.visibleComboOffers().length;
    if (count < 2) return;
    this.selectedComboIndex.set((this.activeComboIndex() + direction + count) % count);
  }

  goToComboOffer(index: number): void {
    if (index >= 0 && index < this.visibleComboOffers().length) this.selectedComboIndex.set(index);
  }

  comboRegularPrice(product: Product, offer: ComboOffer): number {
    return Number(offer.hardwarePrice) + Number(offer.softwarePrice);
  }

  comboSaving(product: Product, offer: ComboOffer): number {
    return Math.round(this.comboRegularPrice(product, offer) * Number(offer.discountPercent || 0)) / 100;
  }

  comboPrice(product: Product, offer: ComboOffer): number {
    return this.comboRegularPrice(product, offer) - this.comboSaving(product, offer);
  }

  addComboToCart(product: Product, offer: ComboOffer): void {
    const viewingSoftware = this.isSoftwareProduct(product);
    const hardwareItems = offer.hardwareItems?.length ? offer.hardwareItems.map(item => ({
      productId: item.productId, name: item.title, price: Number(item.price), shippingPrice: item.shippingPrice,
      gstTax: item.gstTax, imageUrl: item.productId === product.productId && !viewingSoftware ? this.logoSrc(product) : this.imageSrc(item.logoFileNameBase64)
    })) : [{ productId: offer.hardwareProductId, name: offer.hardwareTitle, price: Number(offer.hardwarePrice),
      shippingPrice: viewingSoftware ? offer.hardwareShippingPrice : product.shippingPrice, gstTax: viewingSoftware ? offer.hardwareGstTax : product.gstTax,
      imageUrl: viewingSoftware ? this.imageSrc(offer.hardwareLogoFileNameBase64) : this.logoSrc(product) }];
    const softwareItems = offer.softwareItems?.length ? offer.softwareItems.map(item => ({
      productId: item.productId, productPlanId: item.productPlanId, isSoftware: true, name: item.title,
      isGroupPlan: item.planType === 'Group', planName: `${item.planType || 'Individual'} plan`, durationInMonths: item.durationInMonths, price: Number(item.price)
    })) : [{ productId: offer.softwareProductId, productPlanId: offer.softwarePlanId, isSoftware: true,
      isGroupPlan: offer.planType === 'Group', name: offer.softwareTitle, planName: `${offer.planType || 'Individual'} plan`, durationInMonths: offer.durationInMonths, price: Number(offer.softwarePrice) }];
    this.cart.addComboItems([...hardwareItems, ...softwareItems], offer.id, Number(offer.discountPercent || 0), offer.title || `Combo Offer ${offer.id}`);
    this.toast.show('Combo added to cart.');
    void this.router.navigateByUrl('/cart');
  }

  normalProductPrice(product: Product): number {
    return Number(product.productPlans.find((plan) => plan.planType === 'Individual' && plan.durationInMonths === 0)?.price ?? product.productPlans[0]?.price ?? product.price);
  }

  hasVisibleProductOffer(product: Product): boolean {
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && (product.isApp ? item.durationInMonths > 0 : item.durationInMonths === 0)) ?? product.productPlans[0];
    const end = new Date(product.offerEndUtc || '').getTime();
    return product.isAdvertisement && plan?.offerPrice != null && Number.isFinite(end) && this.now() < end;
  }

  displayedProductOfferPrice(product: Product): number {
    if (!this.hasVisibleProductOffer(product)) return product.price;
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && (product.isApp ? item.durationInMonths > 0 : item.durationInMonths === 0)) ?? product.productPlans[0];
    return Number(product.isOfferActive ? product.price : plan?.offerPrice ?? product.price);
  }

  hasVisiblePlanOffer(plan: SoftwarePlanCard): boolean {
    const product = this.product();
    const end = new Date(product?.offerEndUtc || '').getTime();
    return !!product?.isAdvertisement && plan.offerPrice != null && Number.isFinite(end) && this.now() < end;
  }

  productOfferTimeLabel(product: Product): string {
    const start = new Date(product.offerStartUtc || '').getTime();
    const target = this.now() < start ? start : new Date(product.offerEndUtc || '').getTime();
    const seconds = Math.floor(Math.max(0, target - this.now()) / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remaining = days > 0 ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m ${seconds % 60}s`;
    return this.now() < start ? `Offer starts in ${remaining}` : `Offer ends in ${remaining}`;
  }

  private updateProductMetadata(product: Product): void {
    const title = `${product.title} | Prista Tech`;
    const description = (product.shortDescription || product.productDescription || `Buy ${product.title} from Prista Tech`).trim();
    const origin = this.document.location?.origin || '';
    const canonicalUrl = `${origin}/products/${product.productId}`;
    this.pageTitle.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description.slice(0, 160) });
    this.meta.updateTag({ property: 'og:type', content: 'product' });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description.slice(0, 200) });
    this.meta.updateTag({ property: 'og:url', content: canonicalUrl });

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const ratings = this.reviews();
    const structuredData: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      description,
      sku: `PRISTA-${product.productId}`,
      category: product.productCategoryName,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.price,
        availability: product.isUpcoming ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock',
        url: canonicalUrl,
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: { '@type': 'MonetaryAmount', currency: 'INR', value: product.shippingPrice || 0 },
          shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' }
        },
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'IN',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: 7
        }
      }
    };
    if (ratings.length > 0) {
      structuredData['aggregateRating'] = {
        '@type': 'AggregateRating',
        ratingValue: ratings.reduce((sum, review) => sum + review.rating, 0) / ratings.length,
        reviewCount: ratings.length
      };
    }
    let script = this.document.head.querySelector<HTMLScriptElement>('#product-json-ld');
    if (!script) {
      script = this.document.createElement('script');
      script.id = 'product-json-ld';
      script.type = 'application/ld+json';
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(structuredData).replace(/</g, '\\u003c');
  }

  planDurationLabel(plan: SoftwarePlanCard): string {
    const duration = `${plan.durationInMonths} month${plan.durationInMonths === 1 ? '' : 's'}`;
    return plan.freePlan ? `${duration} + ${plan.freeMonth || 1} month free*` : `${duration}`;
  }

  groupPlanCards(): SoftwarePlanCard[] {
    return this.softwarePlans()
      .filter((plan) => plan.planType === 'Group' && plan.isActive !== false)
      .map((plan) => ({
        productPlanId: plan.productPlanId,
        planType: 'Group' as const,
        price: Number(plan.price) || 0,
        durationInMonths: Number(plan.durationInMonths) || 1,
        noOfLicensesAssigned: Math.max(1, Number(plan.noOfLicensesAssigned) || 1),
        offerPrice: plan.offerPrice,
        effectivePrice: plan.effectivePrice,
        isOfferActive: plan.isOfferActive,
        freePlan: plan.freePlan,
        freeMonth: plan.freeMonth,
        planPoints: plan.planPoints ?? []
      }));
  }

  private loadUserGroupCount(): void {
    if (!this.auth.isAuthenticated()) {
      this.userGroupCount.set(0);
      return;
    }

    this.api.getOrganizationGroups(true).subscribe({
      next: (groups) => this.userGroupCount.set((groups ?? []).length),
      error: () => this.userGroupCount.set(0)
    });
  }

  isInWishlist(productId: number): boolean {
    const comboOfferId = this.activeComboOfferId();
    if (comboOfferId) return this.isComboInWishlist(comboOfferId);
    return this.wishlist.items().some((item) => item.productId === productId);
  }

  isComboInWishlist(offerId: number): boolean {
    return this.wishlist.items().some((item) => item.comboOfferId === offerId);
  }

  toggleComboWishlist(offer: ComboOffer): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login to add items to wishlist.');
      void this.router.navigateByUrl('/login');
      return;
    }
    if (this.isComboInWishlist(offer.id)) {
      this.wishlist.remove(offer.hardwareProductId, offer.id);
      this.toast.show('Combo offer removed from wishlist.');
      return;
    }
    this.wishlist.addComboOffer(offer);
    this.toast.show('Combo offer saved to wishlist.');
  }

  onWishlistToggle(product: Product): void {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login to add items to wishlist.');
      void this.router.navigateByUrl('/login');
      return;
    }

    const activeOffer = this.visibleComboOffers().find((offer) => offer.id === this.activeComboOfferId());
    if (activeOffer) {
      this.toggleComboWishlist(activeOffer);
      return;
    }

    if (this.isInWishlist(product.productId)) {
      this.wishlist.remove(product.productId);
      this.toast.show('Removed from wishlist.');
      return;
    }

    this.wishlist.addItem(product);
    this.toast.show(`${product.title} saved to wishlist.`);
  }

  submitReview(): void {
    const product = this.product();
    if (!product || !product.showUserReviewForm) {
      return;
    }

    const reviewer = this.newReview.reviewer.trim();
    const reason = this.newReview.reason.trim();
    const rating = Number(this.newReview.rating) || 0;

    if (!reviewer || !reason || rating < 1 || rating > 5) {
      return;
    }

    this.reviewSubmitting.set(true);
    this.api
      .createProductReview(product.productId, {
        reviewer,
        rating,
        reason
      })
      .subscribe({
        next: (created) => {
          this.reviews.update((list) => [created, ...list].slice(0, 50));
          this.newReview = { reviewer: '', rating: 5, reason: '' };
          this.reviewSubmitting.set(false);
          this.reviewsMessage.set('');
        },
        error: () => {
          this.toast.show('Unable to submit review right now.');
          this.reviewSubmitting.set(false);
        }
      });
  }

  currentSimilar(): Product | null {
    const list = this.similarProducts();
    if (list.length === 0) {
      return null;
    }
    const idx = Math.min(Math.max(this.similarIndex(), 0), Math.max(0, list.length - 1));
    return list[idx];
  }

  moveSimilar(delta: number): void {
    const list = this.similarProducts();
    if (list.length === 0 || list.length <= this.similarVisibleCount) return;
    const maxIndex = Math.max(0, list.length - this.similarVisibleCount);
    const clamped = Math.min(Math.max(this.similarIndex() + delta, 0), maxIndex);
    this.similarIndex.set(clamped);
  }

  jumpSimilar(index: number): void {
    const list = this.similarProducts();
    if (list.length === 0 || list.length <= this.similarVisibleCount) return;
    const maxIndex = Math.max(0, list.length - this.similarVisibleCount);
    if (index < 0 || index > maxIndex) return;
    this.similarIndex.set(index);
  }

  similarTransform(): string {
    const percent = this.similarIndex() * -100;
    return `translateX(${percent}%)`;
  }

  openProductPdf(event: Event, productId: number): void {
    event.preventDefault();
    const url = this.api.getProductPdfUrl(productId, this.isFromAdmin());
    const popup = window.open(url, '_blank');
    if (!popup) {
      window.location.href = url;
    }
  }

  goToUpdateProduct(productId: number): void {
    void this.router.navigate(['/admin/products', productId]);
  }

  onSlidePointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }

    this.slidePointerId = event.pointerId;
    this.slideStartX = event.clientX;
    this.slideDeltaX = 0;
    this.stopAutoSlide();
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  onSlidePointerMove(event: PointerEvent): void {
    if (this.slidePointerId !== event.pointerId) {
      return;
    }

    this.slideDeltaX = event.clientX - this.slideStartX;
  }

  onSlidePointerUp(event: PointerEvent): void {
    if (this.slidePointerId !== event.pointerId) {
      return;
    }

    if (this.slideDeltaX <= -this.swipeThresholdPx) {
      this.moveToNextImage();
    } else if (this.slideDeltaX >= this.swipeThresholdPx) {
      this.moveToPreviousImage();
    }

    this.resetSlideSwipe(event);
    this.startAutoSlide();
  }

  onSlidePointerCancel(event: PointerEvent): void {
    if (this.slidePointerId !== event.pointerId) {
      return;
    }

    this.resetSlideSwipe(event);
    this.startAutoSlide();
  }

  onSlidePointerLeave(event: PointerEvent): void {
    if (this.slidePointerId !== event.pointerId) {
      return;
    }

    this.resetSlideSwipe(event);
    this.startAutoSlide();
  }

  moveToNextImage(): void {
    const product = this.product();
    if (!product) {
      return;
    }

    this.nextImage(product);
    this.restartAutoSlide();
  }

  moveToPreviousImage(): void {
    const product = this.product();
    if (!product) {
      return;
    }

    this.previousImage(product);
    this.restartAutoSlide();
  }

  private resetSlideSwipe(event: PointerEvent): void {
    (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
    this.slidePointerId = null;
    this.slideStartX = 0;
    this.slideDeltaX = 0;
  }

  private startAutoSlide(): void {
    const product = this.product();
    if (!product || this.previewImages(product).length <= 1 || this.autoSlideTimer) {
      return;
    }

    this.autoSlideTimer = setInterval(() => this.moveToNextImage(), this.autoSlideIntervalMs);
  }

  private stopAutoSlide(): void {
    if (!this.autoSlideTimer) {
      return;
    }
    clearInterval(this.autoSlideTimer);
    this.autoSlideTimer = null;
  }

  private restartAutoSlide(): void {
    this.stopAutoSlide();
    this.startAutoSlide();
  }

  private loadReviews(product: Product): void {
    this.reviewsLoading.set(true);
    this.reviewsMessage.set('');
    this.reviews.set([]);

    if (!product.showUserReviews) {
      this.reviewsLoading.set(false);
      this.reviewsMessage.set('User reviews are turned off for this product.');
      return;
    }

    this.api.getProductReviews(product.productId).subscribe({
      next: (items) => {
        this.reviews.set(items ?? []);
        this.updateProductMetadata(product);
        this.reviewsLoading.set(false);
      },
      error: () => {
        this.reviewsLoading.set(false);
        this.reviewsMessage.set('Unable to load reviews right now.');
      }
    });
  }

  private loadSimilarProducts(product: Product): void {
    this.similarLoading.set(true);
    this.similarMessage.set('');
    this.similarProducts.set([]);

    this.api.getProducts(false).subscribe({
      next: (items) => {
        // Similar items must always be the same catalog type as the opened
        // detail page. A hardware page must never offer an app (and vice versa).
        const currentIsSoftware = this.isSoftwareProduct(product);
        const filtered = (items ?? [])
          .filter((p) =>
            p.productId !== product.productId &&
            (p.isActive ?? true) &&
            this.isSoftwareProduct(p) === currentIsSoftware
          )
          .slice(0, 5);
        if (filtered.length === 0) {
          this.similarMessage.set('No similar products found.');
        } else {
          this.similarProducts.set(filtered);
          this.similarIndex.set(0);
          this.updateSimilarVisible();
        }
        this.similarLoading.set(false);
      },
      error: () => {
        this.similarLoading.set(false);
        this.similarMessage.set('Unable to load similar products.');
      }
    });
  }

  private loadSoftwarePlans(product: Product): void {
    if (!this.isSoftwareProduct(product)) {
      this.softwarePlans.set([]);
      return;
    }

    this.api.getProductPlans(product.productId).subscribe({
      next: (plans) => {
        const normalized = (plans ?? [])
          .filter((p) => p.isActive !== false && p.durationInMonths > 0)
          .sort((a, b) => a.durationInMonths - b.durationInMonths || a.price - b.price);
        this.softwarePlans.set(normalized);
      },
      error: () => {
        this.softwarePlans.set([]);
      }
    });
  }

  isSoftwareProduct(product: Product): boolean {
    return product.isApp === true || (product.productCategoryName || '').trim().toLowerCase() === 'software';
  }

  currentSoftwareSubscription(): SoftwareApp | null {
    const product = this.product();
    if (!product) {
      return null;
    }
    const sub = this.softwareApps.getActiveSubscriptionForProduct(product.productId);
    if (!sub) {
      return null;
    }
    return {
      softwareAppId: product.productId,
      code: String(product.productId),
      name: product.title,
      subtitle: product.shortDescription ?? '',
      description: product.productDescription ?? '',
      category: product.productCategoryName,
      price: Number(product.price) || 0,
      isNewRelease: !!product.isUpcoming,
      isInstalled: true,
      licenseStartOn: sub.startOn,
      licenseEndOn: sub.expiredOn,
      isLicenseExpired: sub.isExpired
    };
  }

  isCurrentSoftwareSubscribed(): boolean {
    return this.currentSoftwareSubscription() !== null;
  }

  formatDate(value?: string): string {
    if (!value) {
      return '-';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }
    return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  private extractYouTubeId(url?: string): string | null {
    const raw = this.normalizeExternalUrl(url);
    if (!raw) {
      return null;
    }

    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.toLowerCase();

      if (host.includes('youtu.be')) {
        return parsed.pathname.split('/').filter(Boolean)[0] ?? null;
      }

      if (host.includes('youtube.com')) {
        if (parsed.pathname.startsWith('/watch')) {
          return parsed.searchParams.get('v');
        }

        const parts = parsed.pathname.split('/').filter(Boolean);
        const embedIndex = parts.findIndex((part) => part === 'embed');
        if (embedIndex >= 0 && parts[embedIndex + 1]) {
          return parts[embedIndex + 1];
        }

        if (parsed.pathname.startsWith('/shorts/') || parsed.pathname.startsWith('/live/')) {
          return parts[1] ?? null;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  private normalizeExternalUrl(url?: string): string {
    const value = (url ?? '').trim();
    if (!value) {
      return '';
    }

    if (/^https?:\/\//i.test(value)) {
      return value;
    }

    if (/^\/\//.test(value)) {
      return `https:${value}`;
    }

    return `https://${value}`;
  }

  private computeVisibleByViewport(): number {
    if (typeof window === 'undefined') {
      return 4;
    }
    const width = window.innerWidth;
    if (width <= 520) return 1;
    if (width <= 720) return 2;
    if (width <= 1024) return 3;
    return 4;
  }

  private updateSimilarVisible(): void {
    const count = this.similarProducts().length;
    const next = Math.min(this.computeVisibleByViewport(), count === 0 ? 4 : count);
    if (next === this.similarVisibleCount) {
      return;
    }
    this.similarVisibleCount = next;
    const list = this.similarProducts();
    const maxIndex = Math.max(0, list.length - next);
    if (this.similarIndex() > maxIndex) {
      this.similarIndex.set(maxIndex);
    }
  }
}
