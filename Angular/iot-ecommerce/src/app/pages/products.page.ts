import { CommonModule } from '@angular/common';
import { Component, computed, signal, ChangeDetectionStrategy, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, NavigationEnd } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subscription, filter } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CartService } from '../core/cart.service';
import { AuthService } from '../core/auth.service';
import { Product, ProductCategory, ProductSubcategory } from '../core/models';
import { ToastService } from '../core/toast.service';
import { WishlistService } from '../core/wishlist.service';
import { toImageDataUrl } from '../core/image-data-url';
import { ComboOfferBannerComponent } from '../shared/combo-offer-banner.component';

type ProductSectionId =
  | 'category-overview'
  | 'combo-offers'
  | 'what-we-offer'
  | 'product-list'
  | 'tools'
  | 'watch-video'
  | 'download'
  | 'software'
  | 'contact-sales'
  | 'related-links';

@Component({
  selector: 'app-products-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ComboOfferBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="products-shell" [class.all-products-mode]="isAllProductsMode()" [class.category-mode]="categoryOnly()">
      <div class="products-hero">
        <div class="hero-card">
          <div class="products-head">
            <button
              type="button"
              class="mobile-menu-button"
              [class.open]="mobileMenuOpen()"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-controls="products-mobile-drawer"
              aria-label="Open menu"
              (click)="toggleMobileMenu()">
              <span class="hamburger" aria-hidden="true">
                <span class="bar"></span>
                <span class="bar"></span>
                <span class="bar"></span>
              </span>
              @if (selectedFilterChips().length > 0) {
                <span class="pill menu-pill">{{ selectedFilterChips().length }}</span>
              }
            </button>
            <div class="products-head-text">
              <div class="catalog-breadcrumb"><a href="/" (click)="goHome();$event.preventDefault()">Home</a>@if (selectedCategory(); as category) {@if (openedFromCategories()) { <span>/</span><a href="/categories" (click)="goToCategories();$event.preventDefault()">{{ selectedCatalogType()==='software'?'Software':'Hardware' }} Categories</a> }<span>/</span><b aria-current="page">{{ category.title }}</b>}</div>
              <div class="catalog-title-line"><h2>{{ headerTitle() }}</h2><span class="catalog-count">{{ filteredProducts().length }} Products</span></div>
            </div>
            <button
              type="button"
              class="mobile-sort-button"
              [attr.aria-expanded]="sortMenuOpen()"
              aria-controls="products-sort-sheet"
              aria-label="Sort products"
              (click)="toggleSortMenu()">
              <span class="sort-icon" aria-hidden="true">&lt;&gt;</span>
           </button>
          </div>
           <nav class="products-subnav" aria-label="Product sections">
             @if (categoryOnly()) {
               @if (hasComboOffers()) {
                 <a href="#combo-offers" class="subnav-link" data-section="combo-offers" [class.active]="activeSectionId() === 'combo-offers'" (click)="scrollToSection('combo-offers');$event.preventDefault()">Combo Offer</a>
               }
               @if (hasCategoryProducts()) {
                 <a href="#product-list" class="subnav-link" data-section="product-list" [class.active]="activeSectionId() === 'product-list'" (click)="scrollToSection('product-list');$event.preventDefault()">Product List <b>{{ filteredProducts().length }}</b></a>
               }
               <a href="#contact-sales" class="subnav-link" data-section="contact-sales" [class.active]="activeSectionId() === 'contact-sales'" (click)="scrollToSection('contact-sales');$event.preventDefault()">Contact Sales</a>
               @if (hasWhatWeOffer()) { <a href="#category-overview" class="subnav-link" data-section="category-overview" [class.active]="activeSectionId() === 'category-overview'" (click)="scrollToSection('category-overview');$event.preventDefault()">Overview</a> }
               @if (hasWhatWeOffer()) {
                 <a href="#what-we-offer" class="subnav-link" data-section="what-we-offer" [class.active]="activeSectionId() === 'what-we-offer'" (click)="scrollToSection('what-we-offer');$event.preventDefault()">What We Offer</a>
               }
               @if (hasTools()) {
                 <a href="#tools" class="subnav-link" data-section="tools" [class.active]="activeSectionId() === 'tools'" (click)="scrollToSection('tools');$event.preventDefault()">Tools</a>
               }
               @if (hasWatchVideos()) {
                 <a href="#watch-video" class="subnav-link" data-section="watch-video" [class.active]="activeSectionId() === 'watch-video'" (click)="scrollToSection('watch-video');$event.preventDefault()">Watch Video</a>
               }
               @if (hasDownloads()) {
                 <a href="#download" class="subnav-link" data-section="download" [class.active]="activeSectionId() === 'download'" (click)="scrollToSection('download');$event.preventDefault()">Download</a>
               }
               @if (hasSoftware()) {
                 <a href="#software" class="subnav-link" data-section="software" [class.active]="activeSectionId() === 'software'" (click)="scrollToSection('software');$event.preventDefault()">Software</a>
               }
               @if (hasRelatedLinks()) {
                 <a href="#related-links" class="subnav-link" data-section="related-links" [class.active]="activeSectionId() === 'related-links'" (click)="scrollToSection('related-links');$event.preventDefault()">Related Links</a>
               }
             }
             <span class="subnav-indicator" aria-hidden="true"></span>
           </nav>
        </div>
      </div>

      @if (categoryOnly()) {
        <section id="combo-offers" class="combo-tab-section" [class.visible]="hasComboOffers()" aria-labelledby="combo-offers-title">
          <h3 id="combo-offers-title" class="section-title">Combo Offer</h3>
          <app-combo-offer-banner returnFrom="products" [productIds]="categoryProductIds()" (visibleChange)="onComboVisibility($event)" />
        </section>
      } @else {
        <section class="offers-overview" [class.visible]="hasComboOffers()" aria-labelledby="offers-title">
          <h2 id="offers-title">Offers</h2>
          <app-combo-offer-banner returnFrom="products" (visibleChange)="onComboVisibility($event)" />
        </section>
      }

      @if (isAllProductsMode() && advertisedProducts().length > 0) {
        <section class="product-advertisements" aria-label="Product advertisements">
          <div class="advertisement-head"><h2>Special Offers</h2><div><button type="button" (click)="scrollAdvertisements(-1)" aria-label="Previous advertisement">‹</button><button type="button" (click)="scrollAdvertisements(1)" aria-label="Next advertisement">›</button></div></div>
          <div class="advertisement-track" #advertisementTrack>
            @for (product of advertisedProducts(); track product.productId) {
              <article class="advertisement-card" (click)="openProduct(product)">
                <img [src]="logoSrc(product)" [alt]="product.title" />
                <div><span>Featured product</span><h3>{{ product.title }}</h3><div class="advertisement-price">@if (hasVisibleOffer(product)) { <del>{{ normalPrice(product) | currency:'INR' }}</del> }<strong>{{ displayedOfferPrice(product) | currency:'INR' }}</strong></div>@if (hasVisibleOffer(product)) { <small>{{ offerTimeLabel(product) }}</small> }</div>
              </article>
            }
          </div>
        </section>
      }

      <ng-template #filtersFields>
        <div class="filter-group">
          <div class="price-range-card">
            <p class="price-range-title">PRICE RANGE</p>
            @if (priceBounds().min !== null && priceBounds().max !== null) {
              <input
                class="price-range-input"
                type="range"
                [min]="priceBounds().min!"
                [max]="priceBounds().max!"
                [step]="priceStep()"
                [value]="priceSliderValue()"
                aria-label="Price range"
                (input)="onPriceMaxInput($event)" />
              <div class="price-range-labels" aria-hidden="true">
                <span>{{ priceBounds().min! | currency: 'INR':'symbol':'1.0-0' }}</span>
                <span>{{ priceBounds().max! | currency: 'INR':'symbol':'1.0-0' }}+</span>
              </div>
              <div class="price-range-selected">
                @if (hasPriceMaxFilter()) {
                  Up to {{ priceSliderValue() | currency: 'INR':'symbol':'1.0-0' }}
                } @else {
                  All prices
                }
              </div>
            } @else {
              <div class="price-range-selected">No price data.</div>
            }
          </div>
        </div>

        @if (showProductAttributeFilters()) {
          <div class="filter-group">
            <p class="filter-title">SensorTypes</p>
            <div class="check-list">
              @for (sensorType of sensorTypeOptions(); track sensorType) {
                <label class="check-item">
                  <input
                    type="checkbox"
                    [checked]="selectedSensorTypes().includes(sensorType)"
                    (change)="toggleSensorFilter(sensorType)" />
                  <span>{{ sensorType }}</span>
                </label>
              }
            </div>
          </div>

          <div class="filter-group">
            <p class="filter-title">InterfaceType</p>
            <div class="check-list">
              @for (interfaceType of interfaceTypeOptions(); track interfaceType) {
                <label class="check-item">
                  <input
                    type="checkbox"
                    [checked]="selectedInterfaceTypes().includes(interfaceType)"
                    (change)="toggleInterfaceFilter(interfaceType)" />
                  <span>{{ interfaceType }}</span>
                </label>
              }
            </div>
          </div>
        }
      </ng-template>

      <div class="sort-overlay" [class.open]="sortMenuOpen()" (click)="closeSortMenu()"></div>
      <aside
        id="products-sort-sheet"
        class="sort-sheet"
        [class.open]="sortMenuOpen()"
        (click)="$event.stopPropagation()">
        <div class="sort-sheet-head">
          <span>Sort By</span>
          <button type="button" class="sort-sheet-close" (click)="closeSortMenu()" aria-label="Close sort">&times;</button>
        </div>
        <select [ngModel]="selectedSort()" (ngModelChange)="setSortAndClose(($event || '').toString())">
          @for (sortOption of sortOptions; track sortOption.value) {
            <option [value]="sortOption.value">{{ sortOption.label }}</option>
          }
        </select>
      </aside>

      <div class="products-mobile-drawer-overlay" [class.open]="mobileMenuOpen()" (click)="closeMobileMenu()"></div>
      <aside
        id="products-mobile-drawer"
        class="products-mobile-drawer"
        [class.open]="mobileMenuOpen()"
        (click)="$event.stopPropagation()">
        <div class="drawer-head">
          <span class="drawer-title">Filters</span>
          <button type="button" class="drawer-close" (click)="closeMobileMenu()" aria-label="Close menu">&times;</button>
        </div>

        <div class="drawer-body">
          <div class="drawer-actions">
            <label class="drawer-compare">
              <span class="drawer-compare-title">Compare</span>
              <span class="switch-wrap">
                <input
                  type="checkbox"
                  [ngModel]="compareEnabled()"
                  (ngModelChange)="setCompareEnabled(!!$event)" />
                <span class="switch-slider"></span>
              </span>
              <span class="drawer-compare-state">{{ compareEnabled() ? 'ON' : 'OFF' }}</span>
            </label>
          </div>

          <div id="drawer-filters" class="drawer-filters">
            <div class="sidebar-head drawer-filters-head">
              <h3>Filters</h3>
              <button type="button" class="reset-btn" (click)="resetFilters()">Reset</button>
            </div>
            <ng-container [ngTemplateOutlet]="filtersFields"></ng-container>
          </div>
        </div>
      </aside>

      <div class="products-layout">
        <div class="content-area">
          @if (categoryOnly() && selectedCategory(); as category) {
            @if (hasWhatWeOffer()) { <section id="category-overview" class="products-section category-overview">
              <div class="overview-card">
                <div class="overview-media">
                  <img [src]="categoryImageSrc(category)" [alt]="category.title" loading="lazy" />
                </div>
                <div class="overview-body">
                  <h3>{{ category.title }}</h3>
                  @if (category.whatWeOffer) {
                    <p class="overview-copy">{{ category.whatWeOffer }}</p>
                  }
                  @if (subcategoriesForCategory(category.productCategoryId).length > 0) {
                    <div class="overview-subcats-list">
                      @for (sub of subcategoriesForCategory(category.productCategoryId); track sub.productSubcategoryId) {
                        <button
                          type="button"
                          class="overview-sub-link"
                          (click)="scrollToSection('product-list')">
                          {{ sub.title }}
                        </button>
                      }
                    </div>
                  }
                </div>
              </div>
            </section> }

            @if (hasWhatWeOffer()) {
              <section id="what-we-offer" class="products-section intro-section">
                <div class="intro-wrap">
                  <h3>What We Offer</h3>
                  <div class="intro-body">
                    <p>{{ whatWeOfferText() }}</p>
                  </div>
                </div>
              </section>
            }

            @if (hasTools()) {
              <section id="tools" class="products-section info-section">
                <h3>Tools</h3>
                <div class="info-grid">
                  @for (tool of categoryTools(); track tool) {
                    <div class="info-card">{{ tool }}</div>
                  }
                </div>
              </section>
            }

            @if (hasWatchVideos()) {
              <section id="watch-video" class="products-section">
                <h3>Watch Video</h3>
                <div class="video-grid">
                  @for (video of watchVideoCards(); track video.url) {
                    <button type="button" class="video-card" (click)="openVideo(video.url)">
                      <img [src]="video.thumbnail" [alt]="video.title || 'Category video'" loading="lazy" />
                      <span class="video-overlay" aria-hidden="true"></span>
                      <span class="video-play" aria-hidden="true"></span>
                    </button>
                  }
                </div>
              </section>
            }

            @if (hasDownloads()) {
              <section id="download" class="products-section info-section">
                <h3>Download</h3>
                <div class="info-grid">
                  @for (file of categoryDownloads(); track file) {
                    <a class="info-card" [href]="externalUrl(file)" target="_blank" rel="noopener noreferrer">Download File</a>
                  }
                </div>
              </section>
            }

            @if (hasSoftware()) {
              <section id="software" class="products-section info-section">
                <h3>Software</h3>
                <div class="info-grid">
                  @for (file of categorySoftware(); track file) {
                    <a class="info-card" [href]="externalUrl(file)" target="_blank" rel="noopener noreferrer">Open Software Link</a>
                  }
                </div>
              </section>
            }

            <section id="product-list" class="products-section catalog-tab-section" aria-labelledby="product-list-title">
              <h3 id="product-list-title" class="section-title">Product List</h3>
              <div class="product-list-layout">
                <aside class="sidebar" [class.collapsed]="!filterPanelOpen()">
                  <div class="sidebar-head">
                    <a href="#filters" role="button" class="filter-toggle" (click)="filterPanelOpen.set(!filterPanelOpen());$event.preventDefault()" [attr.aria-expanded]="filterPanelOpen()" aria-label="Open or close filters"><span class="filter-menu-icon"><i></i><i></i><i></i></span><b>Filters</b></a>
                    <button type="button" class="reset-btn" (click)="resetFilters()">Reset</button>
                  </div>
                  @if (filterPanelOpen()) { <ng-container [ngTemplateOutlet]="filtersFields"></ng-container> }
                </aside>

                <div class="product-list-area">
                  <div class="top-controls">
                    <a href="#filters" role="button" class="desktop-filter-menu" (click)="filterPanelOpen.set(!filterPanelOpen());$event.preventDefault()" [attr.aria-expanded]="filterPanelOpen()"><span class="filter-menu-icon"><i></i><i></i><i></i></span><b>Filters</b></a>
                    <label class="product-search-control">
                      <span class="sr-only">Search products</span>
                      <input
                        type="text"
                        [ngModel]="searchText()"
                        (ngModelChange)="onSearchChange(($event || '').toString())"
                        placeholder="Search products" />
                    </label>

                    <label class="sort-control">
                      Sort
                      <select [ngModel]="selectedSort()" (ngModelChange)="setSort(($event || '').toString())">
                        @for (sortOption of sortOptions; track sortOption.value) {
                          <option [value]="sortOption.value">{{ sortOption.label }}</option>
                        }
                      </select>
                    </label>

                    <label class="compare-switch">
                      Compare
                      <span class="switch-wrap">
                        <input
                          type="checkbox"
                          [ngModel]="compareEnabled()"
                          (ngModelChange)="setCompareEnabled(!!$event)" />
                        <span class="switch-slider"></span>
                      </span>
                      <span class="switch-text">{{ compareEnabled() ? 'ON' : 'OFF' }}</span>
                    </label>
                  </div>

                  <div class="mobile-filter-sort" aria-label="Product filters and sorting">
                    <button type="button" class="mobile-filter-button" (click)="toggleMobileMenu()">
                      <span class="filter-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span> Filter &amp; Sort
                    </button>
                    <label class="mobile-sort-control">
                      <span>Sort:</span>
                      <select [ngModel]="selectedSort()" (ngModelChange)="setSort(($event || '').toString())" aria-label="Sort products">
                        @for (sortOption of sortOptions; track sortOption.value) {
                          <option [value]="sortOption.value">{{ sortOption.label }}</option>
                        }
                      </select>
                    </label>
                    <label class="mobile-compare-control">
                      <span>Compare</span>
                      <span class="switch-wrap"><input type="checkbox" [ngModel]="compareEnabled()" (ngModelChange)="setCompareEnabled(!!$event)" /><span class="switch-slider"></span></span>
                      <b>{{ compareEnabled() ? 'ON' : 'OFF' }}</b>
                    </label>
                  </div>

                  @if (selectedFilterChips().length > 0) {
                    <div class="selected-filters">
                      <div class="selected-head">
                        <span class="selected-label">Selected Filters</span>
                        <button type="button" class="clear-filters-btn" (click)="resetFilters()">Clear All</button>
                      </div>
                      <div class="chip-list">
                        @for (chip of selectedFilterChips(); track chip.key) {
                          <button type="button" class="chip" (click)="removeFilterChip(chip)" [attr.aria-label]="'Remove ' + chip.label + ' filter'"><span>{{ chip.label }}</span><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
                        }
                      </div>
                    </div>
                  }

                  @if (compareEnabled()) {
                    <div class="compare-bar">
                      <p>{{ compareSelectedIds().length }} selected for comparison (choose 4).</p>
                      <button type="button" (click)="goToComparePage()" [disabled]="compareSelectedIds().length !== 4">Compare</button>
                    </div>
                  }

                  @if (visibleProducts().length > 0) {
                    <div class="product-grid">
                      @for (product of visibleProducts(); track product.productId) {
                        <article
                          class="product-card"
                          [class.compare-on]="compareEnabled()"
                          [class.compare-selected]="isProductSelectedForCompare(product.productId)"
                          role="button"
                          tabindex="0"
                          (click)="onProductCardClick($event, product)"
                          (keydown.enter)="onProductCardKeyboard($event, product)"
                          (keydown.space)="onProductCardKeyboard($event, product)">
                          <button
                            type="button"
                            class="card-wishlist-btn"
                            [class.active]="isInWishlist(product.productId)"
                            (click)="toggleWishlist($event, product)"
                            [attr.aria-pressed]="isInWishlist(product.productId)"
                            [attr.aria-label]="isInWishlist(product.productId) ? 'Remove ' + product.title + ' from wishlist' : 'Add ' + product.title + ' to wishlist'">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                            </svg>
                          </button>
                          @if (compareEnabled()) {
                            <label class="compare-check">
                              <input
                                type="checkbox"
                                [checked]="isProductSelectedForCompare(product.productId)"
                                [disabled]="isCompareSelectionLocked(product.productId)"
                                (click)="$event.stopPropagation()"
                                (change)="toggleCompareProduct(product.productId)" />
                              <span>Compare</span>
                            </label>
                          }
                          <span class="product-kicker">{{ product.interfaceTypes[0] || product.productCategoryName || 'Enterprise Product' }}</span>
                          <img class="product-logo" [src]="logoSrc(product)" [alt]="product.title" loading="lazy" />
                          <h3>{{ product.title }}</h3>
                          @if (selectedCatalogType() !== 'software') {
                            <p class="product-summary">{{ product.shortDescription || product.productDescription || 'Enterprise-ready product with dependable performance and flexible deployment options.' }}</p>
                          }
                          <div class="product-tags">@for (tag of product.sensorTypes.slice(0, 2); track tag) { <span>{{ tag }}</span> } @for (tag of product.interfaceTypes.slice(0, 2); track tag) { <span>{{ tag }}</span> }</div>
                          <div class="category-mobile-card-content">
                            <div class="category-mobile-card-copy">
                              <h3>{{ product.title }}</h3>
                              @if (selectedCatalogType() !== 'software') {
                                <p>{{ product.shortDescription || product.productDescription || 'Explore product details and specifications.' }}</p>
                              }
                              <div class="category-mobile-card-actions">
                                <label class="category-mobile-compare" (click)="$event.stopPropagation()">
                                  <span>Compare</span>
                                  <span class="switch-wrap">
                                    <input
                                      type="checkbox"
                                      [checked]="isProductSelectedForCompare(product.productId)"
                                      [disabled]="isCompareSelectionLocked(product.productId)"
                                      (change)="toggleCompareProduct(product.productId)" />
                                    <span class="switch-slider"></span>
                                  </span>
                                </label>
                                <button type="button" class="category-mobile-details" (click)="onProductCardClick($event, product)">Details</button>
                              </div>
                            </div>
                          </div>
                          <div class="card-footer"><div class="price-block"><small>Starting from</small><span class="price">@if (product.isOfferActive) { <del>{{ normalPrice(product) | currency:'INR':'symbol':'1.0-0' }}</del> } {{ product.price | currency: 'INR':'symbol':'1.0-0' }}</span><em>excl. GST</em></div><div class="stock">In Stock</div><div class="card-actions"><button type="button" class="cart-action" (click)="addToCart($event, product)">▢&nbsp; Add to Cart</button></div></div>
                        </article>
                      }
                    </div>

                    @if (totalPages() > 1) {
                      <div class="pagination">
                        <button type="button" class="page-btn icon" (click)="prevPage()" [disabled]="currentPageSafe() <= 1">‹</button>
                        @for (page of pageNumbers(); track page) {
                          <button type="button" class="page-btn" [class.active]="page === currentPageSafe()" (click)="setPage(page)">{{ page }}</button>
                        }
                        <button type="button" class="page-btn icon" (click)="nextPage()" [disabled]="currentPageSafe() >= totalPages()">›</button>
                      </div>
                    }
                  } @else {
                    <p class="empty-note">No products available in this category.</p>
                  }
                </div>
              </div>
            </section>

            <section id="contact-sales" class="products-section catalog-tab-section" aria-labelledby="contact-sales-title">
              <h3 id="contact-sales-title" class="section-title">Contact Sales</h3>
              <button type="button" class="contact-sales-button" (click)="goToContact()">Contact Sales</button>
            </section>

            @if (hasRelatedLinks()) {
              <section id="related-links" class="products-section info-section">
                <h3>Related Links</h3>
                <div class="info-grid">
                  @for (link of relatedLinks(); track link.key) {
                    <a
                      class="contact-sales-button related-link-button"
                      [href]="externalUrl(link.url)"
                      target="_blank"
                      rel="noopener noreferrer">
                      @if (link.label === 'Download Brochure Links') {
                        Download Brochure
                      } @else {
                        Open Link
                      }
                    </a>
                  }
                </div>
              </section>
            }
          } @else {
            @if (isAllProductsMode()) {
              <section id="product-list" class="products-section catalog-tab-section" aria-labelledby="all-product-list-title">
                <h3 id="all-product-list-title" class="section-title">Product List</h3>
                <div class="product-list-layout">
                  <aside class="sidebar" [class.collapsed]="!filterPanelOpen()">
                    <div class="sidebar-head">
                      <a href="#filters" role="button" class="filter-toggle" (click)="filterPanelOpen.set(!filterPanelOpen());$event.preventDefault()" [attr.aria-expanded]="filterPanelOpen()" aria-label="Open or close filters"><span class="filter-menu-icon"><i></i><i></i><i></i></span><b>Filters</b></a>
                      <button type="button" class="reset-btn" (click)="resetFilters()">Reset</button>
                    </div>
                    @if (filterPanelOpen()) { <ng-container [ngTemplateOutlet]="filtersFields"></ng-container> }
                  </aside>

                  <div class="product-list-area">
                    <h2 class="all-products-title">{{ headerTitle() }}</h2>
                    <div class="top-controls">
                      <a href="#filters" role="button" class="desktop-filter-menu" (click)="filterPanelOpen.set(!filterPanelOpen());$event.preventDefault()" [attr.aria-expanded]="filterPanelOpen()"><span class="filter-menu-icon"><i></i><i></i><i></i></span><b>Filters</b></a>
                      <label class="product-search-control">
                        <span class="sr-only">Search products</span>
                        <input
                          type="text"
                          [ngModel]="searchText()"
                          (ngModelChange)="onSearchChange(($event || '').toString())"
                          placeholder="Search products" />
                      </label>

                      <label class="sort-control">
                        Sort
                        <select [ngModel]="selectedSort()" (ngModelChange)="setSort(($event || '').toString())">
                          @for (sortOption of sortOptions; track sortOption.value) {
                            <option [value]="sortOption.value">{{ sortOption.label }}</option>
                          }
                        </select>
                      </label>

                      <label class="compare-switch">
                        Compare
                        <span class="switch-wrap">
                          <input
                            type="checkbox"
                            [ngModel]="compareEnabled()"
                            (ngModelChange)="setCompareEnabled(!!$event)" />
                          <span class="switch-slider"></span>
                        </span>
                        <span class="switch-text">{{ compareEnabled() ? 'ON' : 'OFF' }}</span>
                      </label>
                    </div>

                    <div class="mobile-filter-sort" aria-label="Product filters and sorting">
                      <button type="button" class="mobile-filter-button" (click)="toggleMobileMenu()">
                        <span class="filter-menu-icon" aria-hidden="true"><i></i><i></i><i></i></span> Filter &amp; Sort
                      </button>
                      <label class="mobile-sort-control">
                        <span>Sort:</span>
                        <select [ngModel]="selectedSort()" (ngModelChange)="setSort(($event || '').toString())" aria-label="Sort products">
                          @for (sortOption of sortOptions; track sortOption.value) {
                            <option [value]="sortOption.value">{{ sortOption.label }}</option>
                          }
                        </select>
                      </label>
                      <label class="mobile-compare-control">
                        <span>Compare</span>
                        <span class="switch-wrap"><input type="checkbox" [ngModel]="compareEnabled()" (ngModelChange)="setCompareEnabled(!!$event)" /><span class="switch-slider"></span></span>
                        <b>{{ compareEnabled() ? 'ON' : 'OFF' }}</b>
                      </label>
                    </div>

                    @if (selectedFilterChips().length > 0) {
                      <div class="selected-filters">
                        <div class="selected-head">
                          <span class="selected-label">Selected Filters</span>
                          <button type="button" class="clear-filters-btn" (click)="resetFilters()">Clear All</button>
                        </div>
                        <div class="chip-list">
                          @for (chip of selectedFilterChips(); track chip.key) {
                            <button type="button" class="chip" (click)="removeFilterChip(chip)" [attr.aria-label]="'Remove ' + chip.label + ' filter'"><span>{{ chip.label }}</span><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
                          }
                        </div>
                      </div>
                    }

                    @if (compareEnabled()) {
                      <div class="compare-bar">
                        <p>{{ compareSelectedIds().length }} selected for comparison (choose 4).</p>
                        <button type="button" (click)="goToComparePage()" [disabled]="compareSelectedIds().length !== 4">Compare</button>
                      </div>
                    }

                    @if (visibleProducts().length > 0) {
                      <div class="product-grid">
                        @for (product of visibleProducts(); track product.productId) {
                          <article
                            class="product-card"
                            [class.compare-on]="compareEnabled()"
                            [class.compare-selected]="isProductSelectedForCompare(product.productId)"
                            role="button"
                            tabindex="0"
                            (click)="onProductCardClick($event, product)"
                            (keydown.enter)="onProductCardKeyboard($event, product)"
                            (keydown.space)="onProductCardKeyboard($event, product)">
                            <button
                              type="button"
                              class="card-wishlist-btn"
                              [class.active]="isInWishlist(product.productId)"
                              (click)="toggleWishlist($event, product)"
                              [attr.aria-pressed]="isInWishlist(product.productId)"
                              [attr.aria-label]="isInWishlist(product.productId) ? 'Remove ' + product.title + ' from wishlist' : 'Add ' + product.title + ' to wishlist'">
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                              </svg>
                            </button>
                            @if (compareEnabled()) {
                              <label class="compare-check">
                                <input
                                  type="checkbox"
                                  [checked]="isProductSelectedForCompare(product.productId)"
                                  [disabled]="isCompareSelectionLocked(product.productId)"
                                  (click)="$event.stopPropagation()"
                                  (change)="toggleCompareProduct(product.productId)" />
                                <span>Compare</span>
                              </label>
                            }
                            <span class="product-kicker">{{ product.interfaceTypes[0] || product.productCategoryName || 'Enterprise Product' }}</span>
                            <img class="product-logo" [src]="logoSrc(product)" [alt]="product.title" loading="lazy" />
                            <h3>{{ product.title }}</h3>
                            @if (selectedCatalogType() !== 'software') {
                              <p class="product-summary">{{ product.shortDescription || product.productDescription || 'Enterprise-ready product with dependable performance and flexible deployment options.' }}</p>
                            }
                            <div class="product-tags">@for (tag of product.sensorTypes.slice(0, 2); track tag) { <span>{{ tag }}</span> } @for (tag of product.interfaceTypes.slice(0, 2); track tag) { <span>{{ tag }}</span> }</div>
                            <div class="category-mobile-card-content">
                              <div class="category-mobile-card-copy">
                                <h3>{{ product.title }}</h3>
                                @if (selectedCatalogType() !== 'software') {
                                  <p>{{ product.shortDescription || product.productDescription || 'Explore product details and specifications.' }}</p>
                                }
                                <div class="category-mobile-card-actions">
                                  <label class="category-mobile-compare" (click)="$event.stopPropagation()">
                                    <span>Compare</span>
                                    <span class="switch-wrap">
                                      <input
                                        type="checkbox"
                                        [checked]="isProductSelectedForCompare(product.productId)"
                                        [disabled]="isCompareSelectionLocked(product.productId)"
                                        (change)="toggleCompareProduct(product.productId)" />
                                      <span class="switch-slider"></span>
                                    </span>
                                  </label>
                                  <button type="button" class="category-mobile-details" (click)="onProductCardClick($event, product)">Details</button>
                                </div>
                              </div>
                            </div>
                            <div class="card-footer"><div class="price-block"><small>Starting from</small><span class="price">@if (product.isOfferActive) { <del>{{ normalPrice(product) | currency:'INR':'symbol':'1.0-0' }}</del> } {{ product.price | currency: 'INR':'symbol':'1.0-0' }}</span><em>excl. GST</em></div><div class="stock">In Stock</div><div class="card-actions"><button type="button" class="cart-action" (click)="addToCart($event, product)">▢&nbsp; Add to Cart</button></div></div>
                          </article>
                        }
                      </div>

                      @if (totalPages() > 1) {
                        <div class="pagination">
                          <button type="button" class="page-btn icon" (click)="prevPage()" [disabled]="currentPageSafe() <= 1">‹</button>
                          @for (page of pageNumbers(); track page) {
                            <button type="button" class="page-btn" [class.active]="page === currentPageSafe()" (click)="setPage(page)">{{ page }}</button>
                          }
                          <button type="button" class="page-btn icon" (click)="nextPage()" [disabled]="currentPageSafe() >= totalPages()">›</button>
                        </div>
                      }
                    } @else {
                      <p class="empty-note">No products available.</p>
                    }
                  </div>
                </div>
              </section>
            } @else {
              <section id="product-categories" class="products-section categories-section">
                <h3>Product categories</h3>
                <div class="category-cards">
                  @for (category of visibleCategories(); track category.productCategoryId) {
                    <article
                      class="category-card"
                      role="button"
                      tabindex="0"
                      (click)="onCategoryJump(category.productCategoryId)"
                      (keydown.enter)="onCategoryJump(category.productCategoryId)"
                      (keydown.space)="onCategoryJump(category.productCategoryId); $event.preventDefault()">
                      <div class="category-card-media">
                        <img [src]="categoryImageSrc(category)" [alt]="category.title" loading="lazy" />
                      </div>
                      <div class="category-card-body">
                        <h4 class="category-card-title">{{ category.title }}</h4>
                        <p class="category-card-desc">{{ categoryCardSummary(category) }}</p>
                        <button type="button" class="category-card-link" (click)="onCategoryJump(category.productCategoryId); $event.stopPropagation()">
                          Explore now <span aria-hidden="true">›</span>
                        </button>
                      </div>
                    </article>
                  }
                </div>
              </section>
            }
          }
          @if (activeVideoUrl()) {
            <div class="video-modal" (click)="closeVideo()">
              <div class="video-modal-card" (click)="$event.stopPropagation()">
                <button type="button" class="video-close" (click)="closeVideo()" aria-label="Close video">Ã—</button>
                <iframe
                  [src]="activeVideoUrl()"
                  title="Product video"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowfullscreen></iframe>
              </div>
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      --hero-dark: #0b1b33;
      --hero-mid: #112b4f;
      --hero-accent: #1d4e89;
      --hero-card-border: rgba(15, 36, 60, 0.08);
      --hero-shadow: 0 18px 36px rgba(11, 27, 51, 0.2);
      font-family: 'Manrope', 'Segoe UI', sans-serif;
    }

    .products-shell { background: #fff; border: 0; border-radius: 0; padding: 0; margin-top: 0; }
    .products-shell button { color: #000; }
    .products-shell.all-products-mode .products-hero { display: none; }
    .product-advertisements { margin: 0 0 1.25rem; }
    .offers-overview { display:none; margin:0 0 1.25rem; }
    .offers-overview.visible { display:block; }
    .offers-overview>h2 { max-width:1380px; margin:0 auto .5rem; font-size:1.7rem; }
    .combo-tab-section { display:none; margin:0 auto 1.25rem; max-width:1380px; }
    .combo-tab-section.visible { display:block; }
    .advertisement-head { display:flex; align-items:center; justify-content:space-between; gap:1rem; }
    .advertisement-head h2 { margin:0; }
    .advertisement-head button { width:38px; height:38px; margin-left:.45rem; border:1px solid #d7e1e8; border-radius:50%; background:#fff; cursor:pointer; }
    .advertisement-track { display:grid; grid-auto-flow:column; grid-auto-columns:minmax(430px, 1fr); gap:1rem; overflow:auto; scroll-snap-type:x mandatory; padding:.75rem .1rem; }
    .advertisement-card { scroll-snap-align:start; display:grid; grid-template-columns:150px 1fr; align-items:center; gap:1.25rem; min-height:180px; padding:1.25rem; border-radius:1rem; background:linear-gradient(135deg,#102f43,#0d6574); color:#fff; cursor:pointer; }
    .advertisement-card img { width:140px; height:140px; object-fit:contain; border-radius:1rem; background:#fff; }
    .advertisement-card h3 { margin:.35rem 0; font-size:1.5rem; }
    .advertisement-price { display:flex; gap:.65rem; align-items:baseline; }
    .advertisement-price strong { font-size:1.3rem; }
    .advertisement-card small { display:block; margin-top:.4rem; font-weight:800; }
    .products-shell.all-products-mode .products-layout { padding-top: 1rem; }
    .products-hero {
      position: sticky;
      top: var(--sticky-title-top, calc(var(--header-offset, 0rem) + var(--header-height, 5.3rem)));
      z-index: 2500;
      padding: 1.1rem 2.2rem 0;
      margin: 0 0 1.2rem;
      border-radius: 0;
      background: #fff;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
    }
    .hero-card {
      position: relative;
      z-index: 1;
      background: transparent;
      border-radius: 0;
      padding: 0;
      box-shadow: none;
      border: 0;
      display: grid;
      gap: .85rem;
    }
    .products-head { display: flex; align-items: baseline; gap: 1.2rem; justify-content: space-between; flex-wrap: wrap; margin: 0; }
    .products-head-text { display: grid; gap: .25rem; min-width: 220px; }
    .hero-kicker {
      text-transform: uppercase;
      letter-spacing: .25em;
      font-size: .68rem;
      font-weight: 700;
      color: #607a86;
    }
    h2 { margin: 0; color: #2d2d2d; font-size: 1.45rem; font-weight: 700; }
    .products-quote {
      margin: 0;
      color: #3f6672;
      font-size: .95rem;
      font-weight: 500;
      max-width: 520px;
    }
    .hero-breadcrumb {
      display: flex;
      align-items: center;
      gap: .6rem;
      color: #6b7f8a;
      font-size: .85rem;
      font-weight: 600;
    }
    .crumb-sep { color: #b3bec6; }
    .product-list-head {
      font-weight: 800;
      color: #2d2d2d;
      font-size: 2.4rem;
      letter-spacing: 0;
      text-transform: none;
      margin: .6rem 0 1.2rem;
      text-align: center;
    }
    .products-subnav {
      display: flex;
      flex-wrap: nowrap;
      gap: .6rem 1.6rem;
      padding: .35rem 0 .1rem;
      margin: 0;
      border-bottom: 1px solid rgba(0, 0, 0, 0.12);
      overflow-x: auto;
      scrollbar-width: none;
      -ms-overflow-style: none;
      position: relative;
    }
    .products-subnav::-webkit-scrollbar { display: none; }
    .subnav-link {
      border: 0;
      background: transparent;
      background-color: transparent !important;
      color: #000 !important;
      font-weight: 500;
      font-size: .9rem;
      cursor: pointer;
      padding: .35rem 0 .55rem;
      white-space: nowrap;
      border-bottom: 3px solid transparent;
      text-decoration: none;
      border-radius: 0;
      box-shadow: none;
      transition: color .2s ease, border-color .2s ease, text-decoration-color .2s ease;
    }
    .subnav-link:hover,
    .subnav-link:focus-visible {
      color: #ff0000;
      border-color: #ff0000;
      text-decoration: underline;
      text-decoration-color: #ff0000;
      text-underline-offset: .35rem;
    }
    .subnav-link.active {
      color: #000 !important;
      border-color: #ff0000;
      text-decoration: none;
      background-color: transparent !important;
    }
    .subnav-indicator {
      position: absolute;
      left: 0;
      bottom: -1px;
      height: 3px;
      width: 0;
      background: #ff0000;
      border-radius: 999px;
      transition: transform .25s ease, width .25s ease;
      pointer-events: none;
    }
    .products-section {
      scroll-margin-top: 7rem;
      margin: 0 0 1.2rem;
    }
    .products-section h3 {
      margin: 0 0 .55rem;
      color: #2d2d2d;
      font-size: 2.4rem;
      text-align: center;
      font-weight: 800;
      letter-spacing: .01em;
    }
    .intro-section {
      padding: 2.1rem 1rem 1.6rem;
    }
    .intro-wrap {
      max-width: 1040px;
      margin: 0 auto;
      text-align: left;
    }
    .intro-section h3 {
      font-size: 2.9rem;
      margin-bottom: 1.1rem;
      text-align: center;
      color: #333;
    }
    .intro-body {
      display: grid;
      gap: 1.1rem;
    }
    .intro-section p {
      margin: 0;
      color: #2f2f2f;
      font-size: 1.02rem;
      line-height: 1.75;
    }
    .intro-link {
      border: 0;
      background: transparent;
      color: #1c6fff;
      font-weight: 600;
      padding: 0;
      cursor: pointer;
      margin-top: .6rem;
      text-align: left;
    }
    .intro-link:hover {
      text-decoration: underline;
    }
    .section-note {
      margin: 0;
      color: #3f6672;
      font-size: .92rem;
      line-height: 1.55;
    }
    .categories-section {
      background: #f6eaf2;
      border-radius: 1rem;
      padding: 1.1rem;
    }
    .categories-section h3 {
      margin: 0 0 .85rem;
      font-size: 2rem;
      letter-spacing: .04em;
      text-transform: uppercase;
      color: #6f2e4f;
      font-weight: 800;
      text-align: center;
    }
    .categories-section .category-cards {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      justify-content: center;
      gap: 1rem;
    }
    .category-card {
      border: 1px solid #dce5eb;
      border-radius: .92rem;
      background: #fff;
      box-shadow: 0 10px 24px rgba(15, 37, 48, .16), 0 2px 6px rgba(15, 37, 48, .08) !important;
      padding: .85rem;
      display: grid;
      grid-template-columns: 96px 1fr;
      align-items: center;
      gap: .8rem;
      cursor: pointer;
      transition: transform .14s ease, box-shadow .14s ease;
    }
    .category-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 32px rgba(15, 37, 48, .2) !important;
    }
    .category-card-media {
      border-radius: .7rem;
      background: transparent;
      width: 96px;
      height: 96px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .category-card-media img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .category-card-body {
      padding: .1rem 0;
      display: grid;
      gap: .35rem;
    }
    .category-card-title {
      margin: 0;
      font-size: 1.1rem;
      font-weight: 800;
      color: #1f1f1f;
    }
    .category-card-desc {
      margin: 0;
      color: #4d4b52;
      font-size: .77rem;
      line-height: 1.35;
    }
    .category-card-link {
      border: 0;
      background: transparent;
      padding: 0;
      font-weight: 800;
      color: #202020;
      font-size: .88rem;
      cursor: pointer;
      text-align: left;
      display: inline-flex;
      align-items: center;
      gap: .22rem;
    }
    .category-card-link:hover,
    .category-card-title:hover {
      color: #1d1622;
      text-decoration: underline;
    }
    .categories-section .category-card-title {
      color: #000 !important;
    }
    .categories-section .category-card-title:hover {
      color: #000 !important;
      text-decoration-color: #000 !important;
    }
    .category-overview .overview-card {
      display: grid;
      grid-template-columns: 1fr;
      gap: .9rem;
      padding: 1rem;
      border-radius: 1.1rem;
      border: 1px solid #ece7ec;
      background: #f4f4f4;
      box-shadow: 0 14px 30px rgba(31, 18, 27, .16);
      align-items: start;
      max-width: 420px;
    }

    .category-overview .overview-media {
      display: grid;
      place-items: center;
      padding: .45rem;
      border-radius: .9rem;
      background: #fff;
      border: 1px solid #e5e7eb;
    }

    .category-overview .overview-media img {
      width: 100%;
      max-width: 300px;
      height: 210px;
      object-fit: contain;
      display: block;
    }

    .category-overview .overview-body h3 {
      margin: 0 0 .55rem;
      font-size: 2rem;
      color: #1f1f1f;
      text-align: left;
    }
    .category-overview .overview-explore {
      border: 0;
      background: transparent;
      color: #202020;
      font-size: .95rem;
      font-weight: 800;
      padding: 0;
      margin: 0 0 .35rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: .22rem;
    }
    .category-overview .overview-explore:hover { text-decoration: underline; }

    .category-overview .overview-copy {
      margin: 0 0 .65rem;
      color: #4d4b52;
      line-height: 1.5;
      font-size: 1rem;
      white-space: pre-wrap;
      text-align: left;
    }

    .category-overview .overview-subcats-list {
      display: grid;
      gap: .25rem;
      border-top: 1px solid #e5e7eb;
      padding-top: .55rem;
    }
    .category-overview .overview-sub-link {
      border: 0;
      background: transparent !important;
      box-shadow: none;
      border-radius: 0;
      color: #0056d6 !important;
      font-size: .98rem;
      font-weight: 600;
      display: flex;
      justify-content: flex-start;
      width: 100%;
      text-align: left;
      padding: 0;
      cursor: pointer;
      line-height: 1.35;
    }
    .category-overview .overview-sub-link:hover,
    .category-overview .overview-sub-link:focus-visible,
    .category-overview .overview-sub-link:active {
      color: #0056d6 !important;
      text-decoration: underline;
      text-decoration-color: #0056d6;
    }
    .info-section .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: .6rem;
    }
    .info-card {
      border: 1px solid #d7e6ed;
      border-radius: .75rem;
      padding: .7rem .85rem;
      background: #fff;
      color: #000 !important;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 10px 18px rgba(18, 70, 90, .08);
      text-align: left;
    }
    .contact-sales-button {
      max-width: 220px;
      padding: .55rem 1.2rem;
      font-size: .95rem;
      margin: .4rem auto 0;
      display: block;
      text-align: center;
    }
    .related-link-button {
      margin: 0;
      width: 100%;
      max-width: 100%;
      text-decoration: none;
      box-sizing: border-box;
    }
    .info-card:hover {
      color: #000 !important;
      border-color: rgba(255, 0, 0, 0.35);
    }
    .video-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(460px, 1fr));
      gap: 1.8rem;
      margin-top: .8rem;
    }
    .video-card {
      position: relative;
      border-radius: .95rem;
      overflow: hidden;
      min-height: 320px;
      box-shadow: 0 18px 34px rgba(15, 23, 42, 0.14);
      background: transparent !important;
      background-color: transparent !important;
      display: grid;
      align-items: stretch;
      border: 0;
      padding: 0;
      cursor: pointer;
      transition: none !important;
      text-align: left;
    }
    .video-card:hover,
    .video-card:focus {
      box-shadow: 0 18px 34px rgba(15, 23, 42, 0.14);
      transform: none;
      outline: none;
      background: transparent !important;
      background-color: transparent !important;
      color: inherit !important;
    }
    .video-card:active {
      background: transparent !important;
      background-color: transparent !important;
      color: inherit !important;
    }
    .video-card img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      filter: none !important;
      transition: none !important;
      transform: none !important;
      box-shadow: none !important;
      aspect-ratio: 16 / 9;
    }
    .video-card:hover img,
    .video-card:focus img {
      transform: none !important;
      box-shadow: none !important;
      filter: none !important;
    }
    .video-overlay {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 46%;
      background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.68) 100%);
      pointer-events: none;
      z-index: 1;
    }
    .video-play {
      position: absolute;
      inset: 0;
      margin: auto;
      width: 82px;
      height: 56px;
      border-radius: 14px;
      background: rgba(255, 0, 0, 0.78);
      box-shadow: 0 10px 22px rgba(0,0,0,0.24);
      z-index: 3;
      pointer-events: none;
    }
    .video-play::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-38%, -50%);
      width: 0;
      height: 0;
      border-left: 18px solid #fff;
      border-top: 11px solid transparent;
      border-bottom: 11px solid transparent;
    }

    @media (max-width: 767px) {
      .video-grid { grid-template-columns: 1fr; gap: 1.2rem; }
      .video-card { min-height: 240px; }
      .video-play { width: 72px; height: 50px; border-radius: 12px; }
    }
    .video-modal {
      position: fixed;
      inset: 0;
      background: rgba(15, 15, 15, 0.78);
      display: grid;
      place-items: center;
      z-index: 1200;
      padding: 1.5rem;
    }
    .video-modal-card {
      width: min(1100px, 96vw);
      aspect-ratio: 16 / 9;
      background: #000;
      border-radius: .6rem;
      position: relative;
      overflow: hidden;
      box-shadow: 0 22px 40px rgba(0,0,0,0.55);
      border: 1px solid rgba(255,255,255,0.08);
    }
    .video-modal-card iframe {
      width: 100%;
      height: 100%;
      border: 0;
    }
    .video-close {
      position: absolute;
      top: 10px;
      right: 12px;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 0;
      background: rgba(0, 0, 0, 0.45);
      color: #fff;
      font-size: 22px;
      cursor: pointer;
      z-index: 2;
    }
    .products-layout { display: block; padding: 0 2.2rem 2.5rem; }
    .product-list-layout {
      display: grid;
      grid-template-columns: 270px minmax(0, 1fr);
      gap: .9rem;
      align-items: start;
      padding: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      box-shadow: none;
    }
    .sidebar {
      border: 0;
      border-radius: 0;
      padding: 0;
      display: grid;
      gap: .65rem;
      position: sticky;
      top: .8rem;
      background: transparent;
    }
    .sidebar-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .7rem;
    }
    .sidebar h3 { margin: 0; color: #173e4a; font-size: 1rem; }
    .content-area { min-width: 0; display: flex; flex-direction: column; }
    #category-overview { order: 1; }
    #product-list { order: 2; }
    #what-we-offer { order: 3; }
    #tools { order: 4; }
    #watch-video { order: 5; }
    #download { order: 6; }
    #software { order: 7; }
    #contact-sales { order: 8; }
    #related-links { order: 9; }
    .video-modal { order: 10; }
    .product-list-area { min-width: 0; }
    .all-products-title {
      position: sticky;
      top: var(--sticky-title-top, calc(var(--header-offset, 0rem) + var(--header-height, 5.3rem)));
      z-index: 2500;
      margin: 0 0 1rem;
      padding: .9rem 0 .8rem;
      background: #fff;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08);
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
      color: #173e4a;
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: 0;
    }
    .top-controls {
      display: grid;
      grid-template-columns: minmax(260px, 1.4fr) minmax(200px, 1fr) auto;
      gap: .65rem;
      margin-bottom: .7rem;
      align-items: end;
      border: 0;
      border-radius: 0;
      padding: 0;
      background: transparent;
      box-shadow: none;
    }
    .top-controls label, .sidebar label { display: grid; gap: .3rem; color: #214652; font-weight: 600; font-size: .9rem; min-width: 0; }
    .filter-group { border: 1px solid #e1edf2; border-radius: .6rem; padding: .55rem; background: #fcfeff; }
    .filter-title { margin: 0 0 .45rem; color: #214652; font-weight: 700; font-size: .92rem; }
    .filter-title-row { display: flex; align-items: baseline; justify-content: space-between; gap: .7rem; }
    .filter-title-row small { color: #3f6672; font-weight: 600; font-size: .76rem; }
    .price-range-card {
      border-radius: .6rem;
      padding: .7rem .7rem .65rem;
      background: #fff;
      border: 1px solid #d7e6ed;
      box-shadow: 0 10px 24px rgba(18, 70, 90, .08);
    }
    .price-range-title {
      margin: 0 0 .65rem;
      color: #173e4a;
      font-size: .82rem;
      font-weight: 900;
      letter-spacing: .14em;
    }
    .price-range-input {
      width: 100%;
      background: transparent;
      -webkit-appearance: none;
    }
    .price-range-input::-webkit-slider-runnable-track {
      height: 14px;
      background: #f3f7fa;
      border: 1px solid #d7e6ed;
      border-radius: 999px;
    }
    .price-range-input::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #ff0000;
      margin-top: -3px;
      cursor: pointer;
      box-shadow: 0 0 0 4px rgba(255, 0, 0, 0.16);
    }
    .price-range-labels {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: .5rem;
      color: #3f6672;
      font-weight: 800;
      font-size: .78rem;
    }
    .price-range-selected {
      margin-top: .4rem;
      color: #173e4a;
      font-weight: 700;
      font-size: .78rem;
    }
    .check-list { display: grid; gap: .7rem; max-height: 170px; overflow: auto; padding: .2rem .35rem .25rem 0; }
    .sidebar .check-item {
      display: flex;
      align-items: flex-start;
      justify-content: flex-start;
      gap: .45rem;
      padding: .12rem 0;
      color: #274b57;
      font-size: .88rem;
      font-weight: 500;
      grid-template-columns: none;
    }
    .sidebar .check-item span {
      display: inline-block;
      line-height: 1.3;
      word-break: break-word;
      flex: 1;
    }
    .check-item input { margin: .15rem 0 0; accent-color: #1e6f86; width: 1rem; height: 1rem; }
    .top-controls select,
    .top-controls input:not([type='checkbox']):not([type='radio']),
    .sidebar select,
    .sidebar input:not([type='checkbox']):not([type='radio']) {
      border: 1px solid #bfd3dd;
      border-radius: .45rem;
      padding: .42rem;
      background: #fff;
      color: #173e4a;
      width: 100%;
      box-sizing: border-box;
    }
    .pill {
      min-width: 1.4rem;
      height: 1.4rem;
      border-radius: 999px;
      background: #0f6f83;
      color: #fff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: .78rem;
      font-weight: 900;
      padding: 0 .35rem;
      white-space: nowrap;
    }
    .top-controls .compare-switch {
      height: 2.2rem;
      border: 1px solid #bfd3dd;
      border-radius: .55rem;
      padding: 0 .6rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .55rem;
      font-weight: 800;
      color: #1f4855;
      background: #fff;
      user-select: none;
      white-space: nowrap;
    }
    .switch-wrap {
      position: relative;
      width: 42px;
      height: 22px;
      display: inline-flex;
      align-items: center;
    }
    .switch-wrap input {
      position: absolute;
      inset: 0;
      opacity: 0;
      cursor: pointer;
      z-index: 2;
      margin: 0;
    }
    .switch-slider {
      width: 42px;
      height: 22px;
      background: #d9e7ed;
      border-radius: 999px;
      position: relative;
      transition: background-color .2s ease;
    }
    .switch-slider::after {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 2px rgba(0, 0, 0, .25);
      transition: transform .2s ease;
    }
    .switch-wrap input:checked + .switch-slider {
      background: #195e73;
    }
    .switch-wrap input:checked + .switch-slider::after {
      transform: translateX(20px);
    }
    .switch-text {
      min-width: 2.3rem;
      text-align: right;
      color: #195e73;
      white-space: nowrap;
    }
    .compare-bar {
      margin: 0 0 .7rem;
      border: 1px dashed #8eb7c6;
      background: #f3fbff;
      border-radius: .55rem;
      padding: .5rem .6rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .6rem;
      flex-wrap: wrap;
      position: sticky;
      top: calc(var(--header-offset, 0px) + var(--header-height, 0px) + .75rem);
      z-index: 50;
      box-shadow: 0 10px 22px rgba(18, 70, 90, .10);
    }
    .compare-bar p {
      margin: 0;
      color: #1f4855;
      font-weight: 700;
      font-size: .88rem;
    }
    .compare-bar button {
      background: #0f6f83;
      color: #fff;
      border: 1px solid #0f6f83;
      border-radius: .45rem;
      padding: .35rem .65rem;
      cursor: pointer;
      font-weight: 700;
      width: auto !important;
    }
    .compare-bar button:disabled { opacity: .55; cursor: not-allowed; }
    .selected-filters {
      display: flex;
      align-items: flex-start;
      gap: .55rem;
      margin-bottom: .7rem;
      flex-wrap: wrap;
    }
    .selected-head {
      display: inline-flex;
      align-items: center;
      gap: .45rem;
      line-height: 2rem;
    }
    .selected-label {
      font-weight: 700;
      color: #1f4855;
      line-height: 2rem;
    }
    .clear-filters-btn {
      border: 1px solid #9fc2cf;
      background: #fff;
      color: #1f5f73;
      border-radius: .45rem;
      padding: .25rem .55rem;
      font-size: .8rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .clear-filters-btn:hover {
      background: #eef7fb;
      border-color: #7fb5c7;
    }
    .chip-list { display: flex; flex-wrap: wrap; gap: .45rem; }
    .chip {
      border: 1px solid #b8d3de;
      background: #f4fafc;
      color: #1f4855;
      border-radius: 999px;
      padding: .35rem .6rem;
      font-size: .84rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .chip:hover { border-color: #7fb5c7; background: #eaf6fb; }
    .reset-btn {
      height: 2.2rem;
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .55rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
      padding: 0 .7rem;
      white-space: nowrap;
      width: auto !important;
    }
    .reset-btn:hover { background-color: #111827; color: #fff; }
    .product-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; align-items: stretch; }
    .product-card { position: relative; overflow: hidden; border: 2px solid #dce5eb; border-radius: 1rem; padding: 1rem; display: grid; grid-template-rows: auto minmax(2.8rem, auto) auto; gap: .75rem; cursor: pointer; transition: transform .15s ease, box-shadow .15s ease, border-color .15s ease; align-content: start; height: 100%; min-width: 0; box-sizing: border-box; background: #fff; box-shadow: 0 12px 28px rgba(15, 37, 48, .2), 0 3px 8px rgba(15, 37, 48, .12); }
    .product-card:hover { border-color: #b5cbd5; box-shadow: 0 20px 42px rgba(15, 37, 48, .25), 0 5px 12px rgba(15, 37, 48, .12); transform: translateY(-2px); }
    .product-card.compare-on { border-style: dashed; }
    .product-card.compare-selected {
      border-color: #0f6f83;
      box-shadow: 0 0 0 1px #0f6f83 inset;
      background: #f6fcff;
    }
    .product-card:focus-visible { outline: 2px solid #2b7f97; outline-offset: 2px; }
    .card-wishlist-btn {
      position: absolute;
      top: 1rem;
      right: 1rem;
      width: 42px;
      height: 42px;
      border-radius: .65rem;
      border: 1px solid #d7e6ed;
      background: #fff;
      color: #b1362d;
      font-size: 1.15rem;
      font-weight: 800;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 22px rgba(18, 70, 90, .08);
      cursor: pointer;
      transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease, color .15s ease, border-color .15s ease;
      z-index: 2;
    }
    .card-wishlist-btn svg { width: 21px; height: 21px; fill: transparent; stroke: currentColor; stroke-width: 1.9; transition: fill .15s ease; }
    .card-wishlist-btn:hover { transform: translateY(-1px); border-color: #c7685e; box-shadow: 0 14px 26px rgba(18, 70, 90, .12); }
    .card-wishlist-btn.active { background: #c0392b; border-color: #c0392b; color: #fff; box-shadow: 0 14px 26px rgba(192, 57, 43, .24); }
    .card-wishlist-btn.active svg { fill: currentColor; }
    .compare-check {
      display: inline-flex;
      align-items: center;
      gap: .35rem;
      width: fit-content;
      font-size: .8rem;
      color: #1f4855;
      font-weight: 700;
      margin-bottom: .1rem;
    }
    .compare-check input {
      margin: 0;
      accent-color: #0f6f83;
    }
    .product-logo { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: .55rem; border: 1px solid #d7e6ed; }
    .product-card h3 {
      margin: 0;
      color: #193f4a;
      font-size: 1.15rem;
      line-height: 1.35;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      min-height: 2.8rem;
    }
    .card-footer { display: flex; align-items: center; justify-content: space-between; gap: .75rem; margin-top: auto; min-width: 0; padding-top: .15rem; }
    .price { font-weight: 700; color: #1c414d; }
    .card-footer button {
      background-color: #fff;
      color: #111827;
      border: 1px solid #111827;
      border-radius: .55rem;
      padding: .45rem .7rem;
      cursor: pointer;
      transition: background-color .2s ease, color .2s ease;
      width: auto !important;
    }
    .card-footer button:hover { background-color: #111827; color: #fff; }
    .pagination { display: flex; align-items: center; justify-content: center; gap: .55rem; margin: 1.25rem 0 0; flex-wrap: wrap; }
    .page-btn {
      width: 52px;
      height: 52px;
      border-radius: 16px;
      border: 2px solid #d7dbe1;
      background: #fff;
      color: #1f242d;
      font-weight: 800;
      font-size: 1.15rem;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all .18s ease;
    }
    .page-btn:hover:not(:disabled) { border-color: #f88a45; color: #f88a45; }
    .page-btn.active {
      background: #f88a45;
      color: #fff;
      border-color: #f88a45;
      box-shadow: 0 8px 20px rgba(248, 138, 69, .35);
    }
    .page-btn:disabled {
      opacity: .45;
      cursor: not-allowed;
    }
    .page-btn.icon { font-size: 1.25rem; }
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
    .message { color: #0f5563; font-weight: 600; margin: 0 0 .7rem; }
    .empty-note { color: #335865; margin: .2rem 0; }
    .mobile-menu-button, .products-mobile-drawer, .products-mobile-drawer-overlay { display: none; }
    .mobile-filter-sort, .category-mobile-card-content { display: none; }
    .mobile-menu-button {
      appearance: none;
      -webkit-appearance: none;
      background-color: #fff !important;
      border: 1px solid #111827;
      border-radius: .8rem;
      color: #111827;
      padding: .5rem;
      cursor: pointer;
      box-shadow: 0 12px 22px rgba(18, 70, 90, .16);
      align-items: center;
      gap: .45rem;
      width: auto !important;
      position: relative;
      flex: 0 0 auto;
    }
    .hamburger {
      width: 1.35rem;
      height: 1.05rem;
      display: grid;
      align-content: center;
      gap: 4px;
    }
    .hamburger .bar {
      height: 2px;
      background: currentColor;
      border-radius: 999px;
    }
    .menu-pill {
      position: absolute;
      top: -8px;
      right: -8px;
      min-width: 1.25rem;
      height: 1.25rem;
      font-size: .72rem;
      box-shadow: 0 10px 20px rgba(18, 70, 90, .14);
    }
    .products-mobile-drawer-overlay {
      position: fixed;
      inset: 0;
      z-index: 140;
      background: rgba(17, 24, 39, .38);
      opacity: 0;
      pointer-events: none;
      transition: opacity .18s ease;
      touch-action: none;
    }
    .products-mobile-drawer-overlay.open { opacity: 1; pointer-events: auto; }
    .products-mobile-drawer {
      position: fixed;
      inset: 0 auto 0 0;
      height: 100vh;
      height: 100dvh;
      max-height: 100vh;
      max-height: 100dvh;
      width: min(82vw, 320px);
      z-index: 141;
      background: #fff;
      border-right: 1px solid rgba(96, 126, 151, 0.24);
      box-shadow: 18px 0 40px rgba(18, 70, 90, .22);
      transform: translateX(-110%);
      transition: transform .2s ease;
      padding: .85rem;
      box-sizing: border-box;
      display: grid;
      grid-template-rows: auto minmax(0, 1fr);
      gap: .85rem;
      overscroll-behavior: contain;
      touch-action: pan-y;
    }
    .products-mobile-drawer.open { transform: translateX(0); }
    .drawer-head { display: flex; align-items: center; justify-content: space-between; gap: .75rem; }
    .drawer-title { font-weight: 900; color: #173e4a; font-size: 1.15rem; }
    .drawer-close {
      width: 2.25rem;
      height: 2.25rem;
      border-radius: .75rem;
      border: 1px solid #111827;
      background: #fff;
      color: #111827;
      cursor: pointer;
      font-size: 1.25rem;
      line-height: 1;
      font-weight: 900;
    }
    .drawer-body {
      overflow: auto;
      padding-right: .15rem;
      padding-bottom: calc(5.5rem + env(safe-area-inset-bottom));
      min-height: 0;
      -webkit-overflow-scrolling: touch;
      touch-action: pan-y;
    }
    .drawer-actions { display: grid; gap: .75rem; align-content: start; }
    .drawer-compare {
      border: 1px solid #111827;
      border-radius: .9rem;
      background: #fff;
      color: #111827;
      padding: .65rem .75rem;
      font-weight: 900;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .6rem;
      width: 100%;
      box-sizing: border-box;
      user-select: none;
    }
    .drawer-compare-title { color: #d10000; font-weight: 900; }
    .drawer-compare-state { color: #0f6f83; font-weight: 900; min-width: 2.3rem; text-align: right; }
    .drawer-action {
      border: 1px solid #111827;
      border-radius: .9rem;
      background: #fff;
      color: #111827;
      padding: .65rem .75rem;
      font-weight: 900;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .6rem;
      width: 100%;
      box-sizing: border-box;
      white-space: nowrap;
    }
    .drawer-value { color: #0f6f83; font-weight: 900; }
    .drawer-field { display: grid; gap: .35rem; }
    .drawer-label { font-weight: 900; color: #214652; font-size: .92rem; }
    .drawer-field select {
      border: 1px solid #bfd3dd;
      border-radius: .9rem;
      padding: .6rem .7rem;
      background: #fff;
      color: #173e4a;
      width: 100%;
      box-sizing: border-box;
      font-weight: 800;
    }
    .drawer-pill { margin-left: .35rem; }
    .drawer-filters { display: grid; gap: .65rem; align-content: start; margin-top: .85rem; padding-bottom: 2.5rem; }
    .drawer-filters-head { position: sticky; top: 0; background: #fff; padding: .15rem 0 .35rem; z-index: 2; }
    .drawer-filters .check-list { max-height: none !important; overflow: visible !important; padding-right: 0; }
    .drawer-filters .check-item {
      display: flex;
      align-items: flex-start;
      justify-content: flex-start;
      gap: .45rem;
      padding: .12rem 0;
      color: #274b57;
      font-size: .88rem;
      font-weight: 500;
      grid-template-columns: none;
    }
    .drawer-filters .check-item span {
      display: inline-block;
      line-height: 1.3;
      word-break: break-word;
      flex: 1;
    }
    @media (max-width: 1000px) {
      .product-list-layout { grid-template-columns: 1fr; }
      .sidebar { position: static; display: grid; }
      .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .top-controls { grid-template-columns: 1fr 1fr auto; }
      .top-controls .compare-switch { grid-column: 1 / -1; justify-content: flex-start; }
    }
    @media (max-width: 680px) {
      .products-shell { padding: 0; }
      .products-hero { margin: 0 0 1rem; padding: 1rem .85rem 0; }
      .hero-card { padding: 0; }
      .hero-breadcrumb { display: none; }
      .products-head { margin-bottom: .6rem; }
      .products-layout { padding: 0 .85rem 1.5rem; }
      .product-list-layout { padding: 0; }
      .product-grid { grid-template-columns: 1fr; }
      .product-card { padding: .9rem; }
      .card-wishlist-btn { top: .75rem; right: .75rem; }
      .card-footer button { flex: 0 0 auto; }
      .top-controls { grid-template-columns: 1fr; }
      .top-controls .compare-switch { display: none; }
      .sort-control { display: none; }
      .mobile-menu-button { display: flex; }
      .products-mobile-drawer { display: grid; }
      .products-mobile-drawer-overlay { display: block; }
      .sidebar { display: none !important; }
      .compare-switch { width: 100%; }
      .top-controls .compare-switch { white-space: normal; height: auto; padding: .5rem .6rem; }
      .check-list { max-height: 220px; }

      .products-shell.category-mode {
        background: #f7f9fa;
        color: #180d0c;
      }
      .products-shell.category-mode .products-hero {
        position: relative;
        top: auto;
        padding: 1.8rem 1rem 0;
        margin: 0 -.75rem;
        background: #f7f9fa;
        border-bottom: 0;
        box-shadow: none;
      }
      .products-shell.category-mode .hero-card { gap: 1.2rem; }
      .products-shell.category-mode .products-head { margin: 0; }
      .products-shell.category-mode .products-head-text { min-width: 0; }
      .products-shell.category-mode .products-head h2 {
        color: #090909;
        font-size: 1.9rem;
        line-height: 1.1;
        letter-spacing: .01em;
      }
      .products-shell.category-mode .mobile-menu-button,
      .products-shell.category-mode .mobile-sort-button { display: none; }
      .products-shell.category-mode .products-subnav {
        gap: 0;
        padding: 0 0 .75rem;
        border-bottom-color: #efb8b4;
        overflow: visible;
        justify-content: space-between;
      }
      .products-shell.category-mode .products-subnav .subnav-link {
        display: none;
        padding: .15rem .25rem .7rem;
        color: #3b1b18 !important;
        font-size: .82rem;
        letter-spacing: .08em;
      }
      .products-shell.category-mode .products-subnav .subnav-link[data-section="category-overview"],
      .products-shell.category-mode .products-subnav .subnav-link[data-section="combo-offers"],
      .products-shell.category-mode .products-subnav .subnav-link[data-section="product-list"],
      .products-shell.category-mode .products-subnav .subnav-link[data-section="contact-sales"] { display: block; }
      .products-shell.category-mode .products-subnav .subnav-link.active {
        color: #bd0000 !important;
        font-weight: 800;
        border-bottom-width: 2px;
      }
      .products-shell.category-mode .products-layout {
        padding: 0 1rem 2rem;
        margin-left: -.75rem;
        margin-right: -.75rem;
      }
      .products-shell.category-mode #what-we-offer,
      .products-shell.category-mode #tools,
      .products-shell.category-mode #watch-video,
      .products-shell.category-mode #download,
      .products-shell.category-mode #software { display: none; }
      .products-shell.category-mode #category-overview {
        display: block;
        margin: 1.2rem 0 1.4rem;
      }
      .products-shell.category-mode #category-overview .overview-card {
        display: grid;
        grid-template-columns: 1fr;
        gap: .85rem;
        width: 100%;
        max-width: none;
        padding: .8rem;
        border: 1px solid #efbbb6;
        border-radius: .65rem;
        background: #fff;
        box-shadow: 0 5px 14px rgba(74, 31, 27, .06);
      }
      .products-shell.category-mode #category-overview .overview-media {
        min-height: 150px;
        padding: .35rem;
        border: 1px solid #f0d7d3;
        border-radius: .45rem;
        background: #f7f9fa;
      }
      .products-shell.category-mode #category-overview .overview-media img {
        width: 100%;
        max-width: none;
        height: 150px;
        object-fit: contain;
      }
      .products-shell.category-mode #category-overview .overview-body h3 {
        margin: 0 0 .45rem;
        color: #090909;
        font-size: 1.35rem;
        line-height: 1.2;
        text-align: left;
      }
      .products-shell.category-mode #category-overview .overview-copy {
        margin: 0 0 .6rem;
        color: #4a2925;
        font-size: .8rem;
        line-height: 1.5;
      }
      .products-shell.category-mode #category-overview .overview-subcats-list {
        gap: .35rem;
        padding-top: .55rem;
        border-top-color: #f0d7d3;
      }
      .products-shell.category-mode #category-overview .overview-sub-link {
        color: #bd0000 !important;
        font-size: .78rem;
      }
      .products-shell.category-mode #product-list {
        margin-top: 1.4rem;
        display: flex;
        flex-direction: column;
      }
      .products-shell.category-mode #product-list > h3 {
        order: 1;
        margin: 1.3rem 0 1.3rem;
        color: #090909;
        font-size: 1.55rem;
        letter-spacing: .01em;
      }
      .products-shell.category-mode .product-list-layout {
        display: block;
        order: 2;
      }
      .products-shell.category-mode .product-list-area { width: 100%; }
      .products-shell.category-mode .top-controls { display: block; margin: 0; }
      .products-shell.category-mode .product-search-control { display: block; }
      .products-shell.category-mode .sort-control { display: none !important; }
      .products-shell.category-mode .product-search-control input {
        height: 3.15rem;
        padding: 0 1rem 0 2.55rem;
        border: 1px solid #efbbb6;
        border-radius: .35rem;
        color: #5d6475;
        background: #f1f2f4;
        font-size: .95rem;
        box-shadow: none;
        background-image: radial-gradient(circle at 1.05rem 1.5rem, transparent 5px, #8a8f99 6px, #8a8f99 7px, transparent 8px), linear-gradient(45deg, transparent 46%, #8a8f99 47%, #8a8f99 54%, transparent 55%);
        background-size: 1rem 1rem, .45rem .45rem;
        background-position: .3rem 1rem, 1.15rem 1.72rem;
        background-repeat: no-repeat;
      }
      .products-shell.category-mode .mobile-filter-sort {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: .8rem;
        margin: 1rem 0 1.65rem;
      }
      .mobile-filter-button {
        min-height: 2.7rem;
        padding: 0 1.1rem;
        border: 1px solid #efbbb6;
        border-radius: .35rem;
        background: #fff;
        color: #160c0a !important;
        font-size: .86rem;
        font-weight: 700;
        letter-spacing: .08em;
      }
      .mobile-filter-button span { margin-right: .45rem; font-size: 1.25rem; }
      .mobile-sort-control {
        display: inline-flex;
        align-items: center;
        gap: .2rem;
        color: #351916;
        font-size: .72rem;
        white-space: nowrap;
      }
      .mobile-sort-control select {
        width: auto;
        height: 32px !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 1.25rem 0 .5rem !important;
        border: 0 !important;
        border-radius: 0 !important;
        outline: 0 !important;
        background: transparent !important;
        box-shadow: none !important;
        color: #351916;
        font-size: .72rem;
      }
      .products-shell.category-mode .selected-filters,
      .products-shell.category-mode .compare-bar { display: none; }
      .products-shell.category-mode .product-grid { display: grid; gap: 1rem; order: 3; }
      .products-shell.category-mode .product-card {
        min-height: 0;
        height: auto;
        padding: 1rem;
        grid-template-columns: 98px minmax(0, 1fr);
        grid-template-rows: auto;
        gap: 0 1rem;
        align-items: center;
        border-color: #efbbb6;
        border-radius: .55rem;
        background: #fff;
        box-shadow: 0 10px 24px rgba(18, 70, 90, .12);
      }
      .products-shell.category-mode .product-card > .product-logo {
        grid-row: 1;
        width: 98px;
        height: 98px;
        aspect-ratio: 1;
        border: 0;
        border-radius: .25rem;
      }
      .products-shell.category-mode .product-card > h3 { display: none; }
      .products-shell.category-mode .product-card > .card-footer {
        display: flex;
        grid-column: 2;
        margin-top: .7rem;
      }
      .products-shell.category-mode .category-mobile-card-content { display: block; min-width: 0; }
      .products-shell.category-mode .category-mobile-card-copy { padding-right: 2.35rem; }
      .products-shell.category-mode .category-mobile-card-copy h3 {
        display: block;
        min-height: 0;
        margin: 0 0 .35rem;
        color: #080808;
        font-size: .86rem;
        line-height: 1.25;
        letter-spacing: .08em;
      }
      .products-shell.category-mode .category-mobile-card-copy p {
        margin: 0 0 .55rem;
        color: #4a2925;
        font-size: .75rem;
        line-height: 1.35;
      }
      .category-mobile-card-actions { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
      .category-mobile-compare { display: inline-flex; align-items: center; gap: .45rem; color: #4a2925; font-size: .73rem; }
      .category-mobile-compare .switch-wrap { transform: scale(.82); transform-origin: left center; margin-right: -.4rem; }
      .category-mobile-compare .switch-slider { background: #dfe3e5; }
      .category-mobile-compare .switch-wrap input:checked + .switch-slider { background: #d40000; }
      .category-mobile-details {
        border: 0;
        padding: 0;
        background: transparent;
        color: #c40000 !important;
        font-size: .75rem;
        font-weight: 800;
        letter-spacing: .08em;
      }
      .products-shell.category-mode .pagination { margin-top: 1.3rem; }

      /* Category filters use a contained sheet so the page header and mobile nav stay usable. */
      .products-shell.category-mode .products-mobile-drawer {
        top: var(--header-height, 3.8rem);
        bottom: 3.65rem;
        left: 0;
        width: min(88vw, 350px);
        height: auto;
        max-height: none;
        padding: 0;
        border: 0;
        border-right: 1px solid #efc7c3;
        border-radius: 0 .85rem .85rem 0;
        background: #f7f9fa;
        box-shadow: 12px 0 30px rgba(74, 31, 27, .16);
        grid-template-rows: auto minmax(0, 1fr);
        gap: 0;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-head {
        min-height: 3.4rem;
        padding: .7rem .9rem .65rem 1rem;
        border-bottom: 1px solid #efc7c3;
        background: #fff;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-title {
        color: #17100f;
        font-size: 1.1rem;
        letter-spacing: .03em;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-close {
        width: 2rem;
        height: 2rem;
        border: 1px solid #efbbb6;
        border-radius: .45rem;
        color: #bd0000;
        background: #fff;
        font-size: 1.2rem;
        box-shadow: none;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-body {
        padding: .8rem .8rem 1rem;
        overflow-x: hidden;
        scrollbar-width: thin;
        scrollbar-color: #d7a29c transparent;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-actions { display: none; }
      .products-shell.category-mode .products-mobile-drawer .drawer-filters {
        gap: .7rem;
        margin: 0;
        padding: 0 0 1rem;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-filters-head {
        position: static;
        min-height: 2rem;
        padding: 0 0 .25rem;
        background: transparent;
        justify-content: flex-end;
      }
      .products-shell.category-mode .products-mobile-drawer .drawer-filters-head h3 {
        display: none;
      }
      .products-shell.category-mode .products-mobile-drawer .reset-btn {
        height: 2rem;
        padding: 0 .75rem;
        border: 1px solid #efbbb6;
        border-radius: .4rem;
        color: #bd0000;
        background: #fff;
        font-size: .75rem;
        box-shadow: none;
      }
      .products-shell.category-mode .products-mobile-drawer .filter-group,
      .products-shell.category-mode .products-mobile-drawer .price-range-card {
        border: 1px solid #efd6d2;
        border-radius: .6rem;
        background: #fff;
        box-shadow: 0 3px 10px rgba(74, 31, 27, .05);
      }
      .products-shell.category-mode .products-mobile-drawer .filter-group { padding: .75rem; }
      .products-shell.category-mode .products-mobile-drawer .price-range-card { padding: .75rem; }
      .products-shell.category-mode .products-mobile-drawer .price-range-title,
      .products-shell.category-mode .products-mobile-drawer .filter-title {
        margin: 0 0 .65rem;
        color: #3f1e1a;
        font-size: .72rem;
        letter-spacing: .12em;
      }
      .products-shell.category-mode .products-mobile-drawer .check-list {
        display: grid;
        gap: .5rem;
        max-height: none;
        padding: 0;
      }
      .products-shell.category-mode .products-mobile-drawer .check-item {
        align-items: center;
        padding: .08rem 0;
        color: #4a2925;
        font-size: .78rem;
      }
      .products-shell.category-mode .products-mobile-drawer .check-item input {
        width: 1rem;
        height: 1rem;
        accent-color: #bd0000;
      }
    }

    /* Premium catalogue treatment shared by hardware, software and category views. */
    .products-shell { background:#f6f8fb; color:#111827; }
    .products-hero { padding:1.25rem 2.2rem 0; margin:0; background:#f6f8fb; box-shadow:none!important; }
    .hero-card { padding:1.45rem 1.8rem 0; border:1px solid #dbe3ed; border-radius:16px; background:#fff; box-shadow:none!important; }
    .catalog-breadcrumb { display:flex;align-items:center;gap:.1rem;margin:0 0 1rem;color:#60718a;font-size:.75rem; }
    .catalog-breadcrumb a { width:auto!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;color:#60718a!important;font:inherit;text-decoration:none;cursor:pointer; }
    .catalog-breadcrumb a:hover { color:#34445d!important;text-decoration:underline; }
    .catalog-breadcrumb b { color:#ff513b;font-weight:800; }
    .catalog-breadcrumb span { margin:0 .42rem; color:#a2afbf; }
    .catalog-title-line { display:flex; align-items:center; gap:.75rem; }
    .catalog-title-line h2 { margin:0; color:#0b101b; font-size:1.65rem; letter-spacing:-.025em; }
    .catalog-count { padding:.28rem .6rem; border:1px solid #ffc8bf; border-radius:999px; background:#fff1ef; color:#ef412f; font-size:.7rem; font-weight:800; }
    .products-subnav { margin-top:1.3rem; }
    .products-subnav .subnav-link { padding-left:0!important;padding-right:0!important;margin-right:2rem!important;border:0!important;border-bottom:2px solid #ff513b!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;filter:none!important;text-shadow:none!important;text-decoration:none!important; }
    .products-subnav .subnav-link b { display:inline-grid; min-width:22px; height:22px; margin-left:.25rem; place-items:center; border-radius:999px; background:#ffebe7; color:#f0442f; font-size:.68rem; }
    .products-layout { padding:1.25rem 2.2rem 2.5rem; }
    .products-section { margin:0 0 1.3rem; }
    .category-overview { display:block; }
    #product-list>.section-title { display:block!important;width:100%;max-width:1240px;margin:0 auto 1rem!important;padding:0!important;color:#101827!important;font-size:1.35rem!important;font-weight:800!important;line-height:1.25;text-align:left!important; }
    #product-list,#contact-sales,#category-overview,#what-we-offer,#tools,#watch-video,#download,#software,#related-links { scroll-margin-top:calc(var(--header-height,5rem) + 1.25rem); }
    .products-section>.section-title { display:block!important;margin:0 0 1rem!important;padding:0!important;color:#101827!important;font-size:1.35rem!important;font-weight:800!important;line-height:1.25;text-align:left!important; }
    .product-list-layout { position:relative;grid-template-columns:1fr;gap:1.25rem; }
    .sidebar { position:absolute;z-index:850;top:68px;left:0;width:min(310px,calc(100vw - 2rem));max-height:min(680px,calc(100vh - var(--header-height,5rem) - 2rem));padding:1rem;overflow:auto;border:1px solid #dbe3ed;border-radius:14px;background:#fff;box-shadow:12px 8px 30px rgba(15,23,42,.16);transform:translateX(0);opacity:1;transition:transform .28s ease,opacity .22s ease; }
    .sidebar.collapsed { width:min(310px,calc(100vw - 2rem));padding:1rem;transform:translateX(calc(-100% - 2rem));opacity:0;pointer-events:none; }
    .product-list-layout:has(.sidebar.collapsed) { grid-template-columns:1fr; }
    .sidebar h3 { color:#111827; }
    .filter-toggle,.desktop-filter-menu { display:flex!important;align-items:center;justify-content:center;gap:.55rem;width:auto!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;filter:none!important;text-shadow:none!important;color:#111827!important;font-size:1rem;font-weight:800;text-decoration:none!important;cursor:pointer;white-space:nowrap; }
    .filter-toggle b,.desktop-filter-menu b { padding:0!important;background:transparent!important;box-shadow:none!important;filter:none!important;text-shadow:none!important;font:inherit; }
    .filter-menu-icon { display:grid!important;width:20px;gap:4px;flex:0 0 20px; }
    .filter-menu-icon i { display:block;width:20px;height:2px;border-radius:2px;background:#111827; }
    .sidebar.collapsed .reset-btn { display:none; }
    .filter-group { padding:.8rem 0; border:0; border-top:1px solid #edf1f5; border-radius:0; background:transparent; }
    .price-range-card { padding:.25rem 0; border:0; box-shadow:none; }
    .top-controls { position:relative;grid-template-columns:minmax(280px,1fr) 190px 180px;align-items:center;padding:.8rem .8rem .8rem 165px!important;column-gap:1rem!important;border:1px solid #dbe3ed;border-radius:14px;background:#fff;box-shadow:0 2px 5px rgba(15,23,42,.04); }
    .desktop-filter-menu { position:absolute;left:12px;top:12px;bottom:12px;width:135px!important;border:1px solid #ff513b!important;border-radius:9px!important;background:#fff!important; }
    .product-search-control { height:42px!important;padding:0 0 0 2.55rem!important;border:1px solid #d5deea!important;border-radius:9px!important;background:#f8fafc!important;box-shadow:none!important;overflow:hidden;background-image:radial-gradient(circle at 1rem 1.15rem,transparent 5px,#71839c 6px,#71839c 7px,transparent 8px),linear-gradient(45deg,transparent 45%,#71839c 46%,#71839c 55%,transparent 56%)!important;background-size:1rem 1rem,.45rem .45rem!important;background-position:.25rem .55rem,1.15rem 1.33rem!important;background-repeat:no-repeat!important; }
    .product-search-control input { height:40px!important;min-height:0!important;margin:0!important;padding:0 .8rem!important;border:0!important;border-radius:0!important;outline:0!important;background:transparent!important;box-shadow:none!important; }
    .product-search-control input:focus { border:0!important;outline:0!important;box-shadow:none!important; }
    .sort-control { height:42px;padding:0 0 0 .75rem!important;border:1px solid #d5deea!important;border-radius:9px!important;display:flex!important;align-items:center;gap:.2rem!important;background:#f8fafc!important;box-shadow:none!important;overflow:hidden; }
    .sort-control select { height:40px!important;min-height:0!important;margin:0!important;padding:.2rem 1.8rem .2rem .65rem!important;border:0!important;border-radius:0!important;outline:0!important;background-color:transparent!important;box-shadow:none!important; }
    .sort-control select option,.mobile-sort-control select option{padding:8px 12px!important;text-indent:7px!important}
    .top-controls .compare-switch { height:42px!important;padding:0 .65rem!important;border-color:#d5deea!important;background:#f8fafc!important;box-shadow:none!important;overflow:hidden; }
    .top-controls .compare-switch .switch-wrap { flex:0 0 42px; }
    .top-controls .compare-switch .switch-text { min-width:24px;font-size:.7rem; }
    .product-grid { gap:1.25rem; }
    .product-card { position:relative;grid-template-rows:260px auto auto auto auto!important;align-content:start;gap:.55rem;padding:0;overflow:hidden;border:1px solid #dbe3ed;border-radius:15px;box-shadow:0 3px 8px rgba(15,23,42,.06); }
    .product-card:hover { border-color:#cbd6e3; box-shadow:0 13px 28px rgba(15,23,42,.11); }
    .product-kicker { position:absolute; z-index:3; top:.75rem; left:.75rem; max-width:65%; padding:.25rem .5rem; overflow:hidden; border-radius:4px; background:#172033; color:#fff; font-size:.62rem; font-weight:900; text-overflow:ellipsis; text-transform:uppercase; white-space:nowrap; }
    .product-card .product-logo { width:100%;height:260px;padding:0;border:0;border-radius:0;background:#f1f4f7;object-fit:cover; }
    .product-card>h3,.product-summary,.product-tags { margin-left:1rem; margin-right:1rem; }
    .product-card>h3 { min-height:auto; color:#101522; font-size:1rem; line-height:1.3; }
    .product-summary { display:-webkit-box; margin-top:0; margin-bottom:0; overflow:hidden; color:#60718a; font-size:.72rem; line-height:1.45; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
    .product-tags { display:flex; flex-wrap:wrap; align-content:start; gap:.3rem; }
    .product-tags span { padding:.2rem .38rem; border-radius:4px; background:#f0f4f8; color:#34445d; font-size:.62rem; }
    .product-card .card-footer { display:grid; grid-template-columns:1fr auto; gap:.6rem; margin:0 1rem 1rem; padding-top:.8rem; border-top:1px solid #edf1f5; }
    .price-block { display:flex; align-items:baseline; flex-wrap:wrap; gap:.25rem; }
    .price-block>small { flex-basis:100%; color:#8292a9; font-size:.62rem; }
    .price-block .price { color:#0a101c; font-size:1.1rem; font-weight:900; }
    .price-block em { color:#8292a9; font-size:.58rem; font-style:normal; }
    .stock { align-self:center; padding:.25rem .45rem; border:1px solid #bcebd4; border-radius:4px; background:#ecfdf5; color:#008a55; font-size:.58rem; }
    .card-actions { display:grid;grid-column:1/-1;grid-template-columns:1fr;gap:.55rem; }
    .product-card .card-actions button { min-height:38px; border-radius:9px; font-size:.72rem; font-weight:800; }
    .product-card .details-action { border:1px solid #cad5e4; background:#fff; color:#172033; }
    .product-card .cart-action { border:1px solid #f0442f; background:#ff513b; color:#fff; }
    .product-card .card-wishlist-btn { top:.7rem; right:.7rem; width:32px; height:32px; border-radius:50%; color:#8192aa; box-shadow:none; }
    .product-card.compare-on { border-style:solid; }
    .product-card .compare-check { position:absolute;z-index:4;top:2.9rem;left:.75rem;margin:0;padding:.25rem .45rem;border-radius:5px;background:rgba(255,255,255,.94);box-shadow:0 2px 7px rgba(15,23,42,.08); }
    .pagination { justify-content:flex-end; padding:.8rem; border:1px solid #dbe3ed; border-radius:13px; background:#fff; }
    .page-btn { width:34px; height:34px; border:1px solid #dbe3ed; border-radius:8px; font-size:.75rem; }
    .page-btn.active { border-color:#ff513b; background:#ff513b; box-shadow:none; }
    #contact-sales { padding:2rem; border-radius:16px; background:#101a2c; color:#fff; }
    #contact-sales>h3 { color:#fff; }
    #contact-sales .contact-sales-button { border:0; background:#ff513b; color:#fff; }

    .mobile-compare-control { display: none; }

    @media(max-width:680px){
      .products-hero{padding:.65rem .6rem 0!important}.hero-card{padding:.4rem 0 0;border:0;border-radius:0;background:transparent;box-shadow:none!important}.catalog-breadcrumb{margin:0 0 .55rem;font-size:.58rem}.catalog-title-line{gap:.5rem}.catalog-title-line h2,.products-shell.category-mode .products-head h2{font-size:1.35rem}.catalog-count{padding:.2rem .45rem;font-size:.58rem}.products-shell.category-mode .products-subnav{margin-top:.75rem;padding-bottom:.4rem;border:0;border-radius:9px;background:#fff;box-shadow:none!important}.products-shell.category-mode .products-subnav .subnav-link{padding:.7rem 0 .55rem!important;margin:0 1.25rem 0 0!important;font-size:.58rem;letter-spacing:0;border-bottom:2px solid #ff513b!important}.products-layout,.products-shell.category-mode .products-layout{margin:0!important;padding:.75rem .6rem 1.5rem!important}.product-list-layout{display:block}.sidebar,.desktop-filter-menu{display:none!important}.top-controls,.products-shell.category-mode .top-controls{display:block;padding:0!important;border:0;background:transparent;box-shadow:none}.products-section>h3,#product-list>h3{margin:.3rem 0 .75rem;font-size:1rem}.product-search-control,.products-shell.category-mode .product-search-control{height:38px!important;padding-left:2.2rem!important;border:1px solid #dbe3ed!important;border-radius:9px!important;background-color:#fff!important}.product-search-control input,.products-shell.category-mode .product-search-control input{height:36px!important;padding:0 .7rem!important;border:0!important;border-radius:0!important;background:transparent!important;font-size:.7rem!important}.products-shell.category-mode .mobile-filter-sort{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);margin:.55rem 0;gap:.45rem}.mobile-filter-button{min-height:34px;padding:0 .75rem;border-color:#dbe3ed;border-radius:8px;font-size:.65rem;letter-spacing:0}.mobile-sort-control{min-height:34px;padding:0 .5rem;border:1px solid #dbe3ed;border-radius:8px;background:#fff}.mobile-compare-control{display:flex;grid-column:1/-1;align-items:center;justify-content:space-between;min-height:36px;padding:0 .65rem;border:1px solid #dbe3ed;border-radius:8px;background:#fff;color:#172033;font-size:.65rem;font-weight:800}.mobile-compare-control .switch-wrap{width:36px;height:20px}.mobile-compare-control .switch-slider{width:36px;height:20px}.mobile-compare-control .switch-slider::after{top:2px;left:2px;width:16px;height:16px}.mobile-compare-control .switch-wrap input:checked+.switch-slider::after{transform:translateX(16px)}.mobile-compare-control b{min-width:22px;color:#526580;font-size:.58rem;text-align:right}.products-shell.category-mode .compare-bar{display:flex!important;position:static;margin:.55rem 0;padding:.5rem .65rem;border-radius:8px;box-shadow:none}.products-shell.category-mode .compare-bar p{font-size:.62rem}.products-shell.category-mode .compare-bar button{font-size:.62rem}.product-grid,.products-shell.category-mode .product-grid{gap:.65rem}.product-card,.products-shell.category-mode .product-card{display:grid;grid-template-columns:1fr!important;grid-template-rows:auto!important;gap:.4rem;padding:0!important;border:1px solid #dbe3ed!important;border-radius:12px!important;box-shadow:0 3px 9px rgba(15,23,42,.07)!important}.product-card .product-logo,.products-shell.category-mode .product-card>.product-logo{grid-row:auto;width:100%;height:240px;padding:0;border-radius:0;background:#eef2f5;object-fit:cover}.product-card>h3{display:-webkit-box!important;margin:.35rem .75rem 0;min-height:auto;font-size:.78rem}.product-summary{margin:0 .75rem;font-size:.62rem}.product-tags{margin:0 .75rem}.product-tags span{font-size:.52rem}.category-mobile-card-content{display:none!important}.product-card .card-footer,.products-shell.category-mode .product-card>.card-footer{display:grid;grid-column:auto;grid-template-columns:1fr auto;margin:.15rem .75rem .75rem;padding-top:.55rem}.price-block .price{font-size:.92rem}.card-actions{grid-template-columns:1fr;gap:.4rem}.product-card .card-actions button{min-height:34px;font-size:.62rem}.product-kicker{top:.5rem;left:.5rem;font-size:.5rem}.product-card .card-wishlist-btn{top:.5rem;right:.5rem;width:28px;height:28px}.product-card .compare-check{top:2.5rem;left:.5rem;font-size:.6rem}.pagination{justify-content:center;margin-top:.75rem;padding:.6rem}.page-btn{width:30px;height:30px}.trust{}#contact-sales{padding:1rem;margin-top:.75rem}#contact-sales>h3{font-size:.9rem}}
  `
})
export class ProductsPageComponent implements OnInit, OnDestroy {
  @ViewChild('advertisementTrack') advertisementTrack?: ElementRef<HTMLElement>;
  private offerClock?: ReturnType<typeof setInterval>;
  readonly now = signal(Date.now());
  readonly activeSectionId = signal<ProductSectionId>('category-overview');
  private readonly sectionIds: ProductSectionId[] = [
    'combo-offers',
    'category-overview',
    'product-list',
    'what-we-offer',
    'tools',
    'watch-video',
    'download',
    'software',
    'contact-sales',
    'related-links'
  ] as const;
  private scrollHandler: (() => void) | null = null;
  private sectionObserver: IntersectionObserver | null = null;
  private resizeHandler: (() => void) | null = null;
  private scrollTicking = false;
  readonly sortMenuOpen = signal(false);
  readonly categoryFilterFromRoute = signal(false);
  readonly selectedFilterChips = computed(() => {
    if (!this.showProductAttributeFilters()) {
      return [];
    }

    const sensorChips = this.selectedSensorTypes()
      .map((value) => ({
        key: `sensor-${value}`,
        type: 'sensor' as const,
        value,
        label: `Sensor: ${value}`
      }));

    const interfaceChips = this.selectedInterfaceTypes()
      .map((value) => ({
        key: `interface-${value}`,
        type: 'interface' as const,
        value,
        label: `Interface: ${value}`
      }));

    return [...sensorChips, ...interfaceChips];
  });

  readonly sortOptions = [
    { value: 'title-asc', label: 'Name (A-Z)' },
    { value: 'title-desc', label: 'Name (Z-A)' },
    { value: 'price-asc', label: 'Price (Low to High)' },
    { value: 'price-desc', label: 'Price (High to Low)' }
  ] as const;

  toggleSortMenu(): void {
    this.sortMenuOpen.update((v) => !v);
  }

  closeSortMenu(): void {
    this.sortMenuOpen.set(false);
  }

  setSort(rawValue: string): void {
    const nextSort = this.sortOptions.find((o) => o.value === rawValue)?.value ?? 'title-asc';
    this.selectedSort.set(nextSort);
    this.resetPagination();
  }

  setSortAndClose(rawValue: string): void {
    this.setSort(rawValue);
    this.closeSortMenu();
  }

  toggleMobileMenu(): void {
    const next = !this.mobileMenuOpen();
    this.mobileMenuOpen.set(next);
    if (next) {
      this.closeSortMenu();
    }
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  resetFilters(): void {
    this.selectedCategoryIds.set([]);
    this.selectedSensorTypes.set([]);
    this.selectedInterfaceTypes.set([]);
    this.selectedMaxPrice.set(null);
    this.searchText.set('');
    this.selectedSort.set('title-asc');
    this.categoryFilterFromRoute.set(false);
    this.resetPagination();
  }

  private resetNonCategoryFilters(): void {
    this.selectedSensorTypes.set([]);
    this.selectedInterfaceTypes.set([]);
    this.selectedMaxPrice.set(null);
    this.searchText.set('');
    this.selectedSort.set('title-asc');
    this.compareEnabled.set(false);
    this.compareSelectedIds.set([]);
    this.resetPagination();
  }

  onSearchChange(value: string): void {
    this.searchText.set(value);
    this.resetPagination();
  }

  scrollToSection(sectionId: ProductSectionId): void {
    const target = typeof document === 'undefined' ? null : document.getElementById(sectionId);
    if (target) {
      this.setActiveSection(sectionId, true);
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  ngOnInit(): void {
    this.offerClock = setInterval(() => this.now.set(Date.now()), 1000);
    const win = this.getWindow();
    if (!win) {
      return;
    }
    this.scrollHandler = () => {
      if (this.scrollTicking) {
        return;
      }
      this.scrollTicking = true;
      win.requestAnimationFrame(() => {
        this.scrollTicking = false;
        this.updateActiveSection();
        this.positionActiveIndicator();
      });
    };
    win.addEventListener('scroll', this.scrollHandler, { passive: true });
    setTimeout(() => {
      this.updateActiveSection();
      this.positionActiveIndicator();
    }, 0);
    this.resizeHandler = () => this.positionActiveIndicator();
    win.addEventListener('resize', this.resizeHandler, { passive: true });
  }

  ngOnDestroy(): void {
    const win = this.getWindow();
    if (win && this.scrollHandler) {
      win.removeEventListener('scroll', this.scrollHandler);
    }
    if (win && this.resizeHandler) {
      win.removeEventListener('resize', this.resizeHandler);
    }
    this.sectionObserver?.disconnect();
    if (this.offerClock) clearInterval(this.offerClock);
    this.subscriptions.unsubscribe();
  }

  private updateActiveSection(): void {
    if (typeof document === 'undefined') {
      return;
    }
    const offset = 140;
    let current = this.sectionIds[0];
    for (const id of this.sectionIds) {
      const section = document.getElementById(id);
      if (!section || section.offsetParent === null) {
        continue;
      }
      const top = section.getBoundingClientRect().top - offset;
      if (top <= 0) {
        current = id;
      }
    }
    this.setActiveSection(current);
  }

  private setupSectionObserver(): void {
    if (typeof document === 'undefined') {
      return;
    }
    if (this.sectionObserver) {
      this.sectionObserver.disconnect();
    }

    const sections = this.sectionIds
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => !!section && section.offsetParent !== null);

    if (sections.length === 0) {
      return;
    }

    this.sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length === 0) {
          return;
        }

        const id = visible[0].target.id as ProductSectionId;
        this.setActiveSection(id);
      },
      {
        root: null,
        rootMargin: '-120px 0px -60% 0px',
        threshold: [0.1, 0.25, 0.5, 0.75, 1]
      }
    );

    sections.forEach((section) => this.sectionObserver?.observe(section));
    setTimeout(() => {
      this.updateActiveSection();
      this.positionActiveIndicator();
    }, 0);
  }

  private setActiveSection(sectionId: ProductSectionId, fromClick = false): void {
    if (this.activeSectionId() === sectionId) {
      return;
    }
    this.activeSectionId.set(sectionId);
    this.positionActiveIndicator();
    if (!fromClick) {
      this.ensureActiveTabVisible(sectionId);
    }
  }

  private ensureActiveTabVisible(sectionId: ProductSectionId): void {
    if (typeof document === 'undefined') {
      return;
    }
    const nav = document.querySelector('.products-subnav');
    const button = nav?.querySelector(`[data-section="${sectionId}"]`) as HTMLElement | null;
    button?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  private getVideoThumbnail(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) {
      return this.placeholderImage;
    }
    const lower = trimmed.toLowerCase();
    const youtubeId = this.extractYoutubeId(trimmed);
    if (youtubeId) {
      return `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
    }
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.webp')) {
      return trimmed;
    }
    return this.placeholderImage;
  }

  private extractYoutubeId(url: string): string | null {
    try {
      const parsed = new URL(url);
      if (parsed.hostname.includes('youtu.be')) {
        return parsed.pathname.replace('/', '');
      }
      if (parsed.hostname.includes('youtube.com')) {
        const v = parsed.searchParams.get('v');
        if (v) return v;
        const parts = parsed.pathname.split('/');
        const embedIndex = parts.findIndex((part) => part === 'embed');
        if (embedIndex >= 0 && parts[embedIndex + 1]) {
          return parts[embedIndex + 1];
        }
      }
    } catch {
      // ignore
    }
    return null;
  }

  openVideo(url: string): void {
    const embedUrl = this.toEmbedUrl(url);
    const safe = this.sanitizer.bypassSecurityTrustResourceUrl(embedUrl);
    this.activeVideoUrl.set(safe);
  }

  closeVideo(): void {
    this.activeVideoUrl.set(null);
  }

  goToContact(): void {
    void this.router.navigate(['/contact']);
  }

  private toEmbedUrl(url: string): string {
    const trimmed = url.trim();
    const youtubeId = this.extractYoutubeId(trimmed);
    if (youtubeId) {
      return `https://www.youtube.com/embed/${youtubeId}?autoplay=1&rel=0`;
    }
    return trimmed;
  }

  private positionActiveIndicator(): void {
    if (typeof document === 'undefined') {
      return;
    }
    const nav = document.querySelector('.products-subnav') as HTMLElement | null;
    if (!nav) {
      return;
    }
    const activeButton = nav.querySelector(`[data-section="${this.activeSectionId()}"]`) as HTMLElement | null;
    const indicator = nav.querySelector('.subnav-indicator') as HTMLElement | null;
    if (!activeButton || !indicator) {
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const btnRect = activeButton.getBoundingClientRect();
    const left = btnRect.left - navRect.left + nav.scrollLeft;
    indicator.style.width = `${btnRect.width}px`;
    indicator.style.transform = `translateX(${left}px)`;
  }

  private getWindow(): Window | null {
    const win = (typeof globalThis !== 'undefined'
      ? (globalThis as unknown as Window)
      : null);
    if (!win || typeof win.addEventListener !== 'function') {
      return null;
    }
    return win;
  }

  subcategoriesForCategory(categoryId: number): ProductSubcategory[] {
    return this.subcategoriesByCategory().get(categoryId) ?? [];
  }

  categoryImageSrc(category: ProductCategory): string {
    return toImageDataUrl(category.imageBase64, this.placeholderImage);
  }

  categoryCardSummary(category: ProductCategory): string {
    const text = (category.whatWeOffer || '').trim();
    if (text) {
      return text.length > 68 ? `${text.slice(0, 65).trim()}...` : text;
    }
    return 'Explore options and pick what fits your requirements.';
  }

  onCategoryJump(categoryId: number): void {
    this.selectedCategoryIds.set([categoryId]);
    this.categoryFilterFromRoute.set(false);
    this.resetPagination();
    if (this.categoryOnly()) {
      this.scrollToSection('category-overview');
      return;
    }
    const win = this.getWindow();
    if (win) {
      win.requestAnimationFrame(() => {
        document.getElementById('product-categories')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  onProductCardClick(event: Event, product: Product): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, label')) {
      return;
    }
    void this.router.navigate(['/products', product.productId], {
      queryParams: this.productDetailQueryParams()
    });
  }

  onProductCardKeyboard(event: Event, product: Product): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, label')) {
      return;
    }
    if ('preventDefault' in event) {
      event.preventDefault();
    }
    void this.router.navigate(['/products', product.productId], {
      queryParams: this.productDetailQueryParams()
    });
  }

  private productDetailQueryParams(): { categoryId: number; view?: 'category' } | undefined {
    const selected = this.selectedCategoryIds();
    if (selected.length !== 1) {
      return undefined;
    }

    return this.categoryOnly()
      ? { categoryId: selected[0], view: 'category' }
      : { categoryId: selected[0] };
  }

  isInWishlist(productId: number): boolean {
    return this.wishlist.items().some((item) => item.productId === productId);
  }

  toggleWishlist(event: Event, product: Product): void {
    event.stopPropagation();
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login to add items to wishlist.');
      void this.router.navigateByUrl('/login');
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

  logoSrc(product: Product): string {
    return toImageDataUrl(product.logoFileNameBase64, this.placeholderImage);
  }

  hasText(value: string | null | undefined): value is string {
    return typeof value === 'string' && value.trim().length > 0;
  }

  externalUrl(url: string): string {
    const value = (url || '').trim();
    if (!value) {
      return '#';
    }
    if (/^https?:\/\//i.test(value)) {
      return value;
    }
    return `https://${value}`;
  }

  addToCart(event: Event, product: Product): void {
    event.stopPropagation();
    this.cart.addItem(
      {
        productId: product.productId,
        isSoftware: product.isApp === true,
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
  }

  categoryDescription(title: string): string {
    const name = title.toLowerCase();
    if (name.includes('camera')) return 'Designed for diverse needs from video security to business intelligence.';
    if (name.includes('record') || name.includes('nvr')) return 'Centralize data management with secure video streams.';
    if (name.includes('ptz')) return 'Get wide coverage and close-up views with smooth pan-tilt-zoom control.';
    if (name.includes('sensor')) return 'Precision sensing built for reliable, real-time insights.';
    if (name.includes('display')) return 'High-clarity displays for smarter communication.';
    if (name.includes('network')) return 'Reliable connectivity built for high performance.';
    return 'Explore solutions crafted for performance, reliability, and scale.';
  }

  setPage(page: number): void {
    const total = this.totalPages();
    const clamped = Math.min(Math.max(Math.floor(page), 1), total);
    this.currentPage.set(clamped);
  }

  nextPage(): void {
    this.setPage(this.currentPageSafe() + 1);
  }

  prevPage(): void {
    this.setPage(this.currentPageSafe() - 1);
  }

  private resetPagination(): void {
    this.currentPage.set(1);
  }

  readonly sensorFilterOptions = [
    'Temperature',
    'Vibration',
    'Multi Sensors',
    'Custom (Make Your Own Solution)'
  ] as const;

  readonly interfaceFilterOptions = [
    'LORA',
    'RS485',
    'WIFI',
    'Cellular IOT (GSM)',
    'Bluetooth',
    'Multi Interface',
    'Custom (Make Your Own Solution)'
  ] as const;

  readonly products = signal<Product[]>([]);
  readonly advertisedProducts = computed(() => this.products().filter((product) => product.isApp !== true && product.isActive !== false && product.isAdvertisement));

  openProduct(product: Product): void { void this.router.navigate(['/products', product.productId]); }

  scrollAdvertisements(direction: -1 | 1): void {
    const track = this.advertisementTrack?.nativeElement;
    track?.scrollBy({ left: direction * Math.max(320, track.clientWidth * .85), behavior: 'smooth' });
  }

  normalPrice(product: Product): number {
    return Number(product.productPlans.find((plan) => plan.planType === 'Individual' && plan.durationInMonths === 0)?.price ?? product.productPlans[0]?.price ?? product.price);
  }

  hasVisibleOffer(product: Product): boolean {
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && item.durationInMonths === 0) ?? product.productPlans[0];
    const end = new Date(product.offerEndUtc || '').getTime();
    return product.isAdvertisement && plan?.offerPrice != null && Number.isFinite(end) && this.now() < end;
  }

  displayedOfferPrice(product: Product): number {
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && item.durationInMonths === 0) ?? product.productPlans[0];
    return Number(product.isOfferActive ? product.price : plan?.offerPrice ?? product.price);
  }

  offerTimeLabel(product: Product): string {
    const start = new Date(product.offerStartUtc || '').getTime();
    return this.now() < start ? `Offer starts in ${this.durationUntil(start)}` : `Offer ends in ${this.durationUntil(new Date(product.offerEndUtc || '').getTime())}`;
  }

  offerTimeRemaining(product: Product): string {
    return this.durationUntil(new Date(product.offerEndUtc || '').getTime());
  }

  private durationUntil(target: number): string {
    const remaining = Math.max(0, target - this.now());
    const seconds = Math.floor(remaining / 1000);
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return days > 0 ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m ${seconds % 60}s`;
  }
  readonly categories = signal<ProductCategory[]>([]);
  readonly productSubcategories = signal<ProductSubcategory[]>([]);
  readonly searchText = signal('');
  readonly selectedCategoryIds = signal<number[]>([]);
  readonly selectedSensorTypes = signal<string[]>([]);
  readonly selectedInterfaceTypes = signal<string[]>([]);
  readonly selectedMaxPrice = signal<number | null>(null);
  readonly selectedSort = signal<(typeof this.sortOptions)[number]['value']>('title-asc');
  readonly categoryTypeFilter = signal<'all' | 'product' | 'software'>('all');
  readonly openedFromCategories = signal(false);
  readonly filterPanelOpen = signal(false);
  readonly selectedCatalogType = computed(() => this.categoryTypeFilter());
  readonly filtersOpen = signal(false);
  readonly compareEnabled = signal(false);
  readonly compareSelectedIds = signal<number[]>([]);
  readonly categoryOnly = signal(false);
  readonly hasComboOffers = signal(false);
  readonly mobileMenuOpen = signal(false);
  readonly message = signal('');
  readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';
  readonly pageSize = 12;
  readonly currentPage = signal(1);
  readonly activeVideoUrl = signal<SafeResourceUrl | null>(null);
  readonly whatWeOfferText = computed(() => this.selectedCategory()?.whatWeOffer?.trim() || '');
  readonly hasWhatWeOffer = computed(() => !!this.whatWeOfferText());
  readonly visibleCategories = computed(() => {
    const typeFilter = this.categoryTypeFilter();
    const typeFilteredCategories = this.categories().filter((category) => {
      if (typeFilter === 'all') {
        return true;
      }
      return (category.type || 'Product').trim().toLowerCase() === typeFilter;
    });
    const selected = this.selectedCategoryIds();
    if (selected.length === 1) {
      return typeFilteredCategories.filter((category) => category.productCategoryId === selected[0]);
    }
    return typeFilteredCategories;
  });
  readonly selectedCategory = computed(() => {
    const selected = this.selectedCategoryIds();
    if (selected.length !== 1) {
      return null;
    }
    return this.categories().find((category) => category.productCategoryId === selected[0]) ?? null;
  });
  readonly selectedCategoryType = computed<'product' | 'software'>(() => {
    const selectedCategory = this.selectedCategory();
    if (selectedCategory) {
      return (selectedCategory.type || 'Product').trim().toLowerCase() === 'software'
        ? 'software'
        : 'product';
    }

    // Keep the correct filter set visible while category data is loading. The
    // menu supplies the type, and the product is a final fallback for older
    // category links that do not include it.
    if (this.categoryTypeFilter() === 'software') {
      return 'software';
    }

    const selectedCategoryId = this.selectedCategoryIds().length === 1
      ? this.selectedCategoryIds()[0]
      : null;
    const categoryProduct = selectedCategoryId === null
      ? undefined
      : this.products().find((product) => product.productCategoryId === selectedCategoryId);
    return categoryProduct?.isApp === true ? 'software' : 'product';
  });
  readonly categoryTools = computed(() =>
    this.selectedCategoryType() === 'product'
      ? (this.selectedCategory()?.tools ?? []).map((value) => value.trim()).filter(Boolean)
      : []
  );
  readonly categoryWatchVideos = computed(() =>
    this.selectedCategoryType() === 'product'
      ? (this.selectedCategory()?.watchVideoLinks ?? []).map((value) => value.trim()).filter(Boolean)
      : []
  );
  readonly categoryDownloads = computed(() =>
    this.selectedCategoryType() === 'product'
      ? (this.selectedCategory()?.downloadFiles ?? []).map((value) => value.trim()).filter(Boolean)
      : []
  );
  readonly categorySoftware = computed(() =>
    this.selectedCategoryType() === 'software'
      ? (this.selectedCategory()?.softwareFiles ?? []).map((value) => value.trim()).filter(Boolean)
      : []
  );
  readonly hasTools = computed(() => this.categoryTools().length > 0);
  readonly hasWatchVideos = computed(() => this.categoryWatchVideos().length > 0);
  readonly hasDownloads = computed(() => this.categoryDownloads().length > 0);
  readonly hasSoftware = computed(() => this.categorySoftware().length > 0);
  readonly categoryProducts = computed(() => {
    const categoryId = this.selectedCategory()?.productCategoryId;
    if (!categoryId) {
      return [];
    }
    return this.filteredProducts().filter((item) => item.productCategoryId === categoryId);
  });
  readonly hasCategoryProducts = computed(() => this.categoryProducts().length > 0);
  readonly relatedLinks = computed(() => {
    const items: Array<{ label: string; url: string }> = [];

    for (const url of this.categoryDownloads()) {
      items.push({ label: 'Download Brochure Links', url });
    }

    const deduped = new Map<string, { key: string; label: string; url: string }>();
    for (const item of items) {
      const url = item.url.trim();
      if (!url) {
        continue;
      }
      const key = `${item.label}::${url}`;
      if (!deduped.has(key)) {
        deduped.set(key, { key, label: item.label, url });
      }
    }

    return Array.from(deduped.values());
  });
  readonly hasRelatedLinks = computed(() => this.relatedLinks().length > 0);
  readonly watchVideoCards = computed(() => {
    return this.categoryWatchVideos().map((url) => ({
      url,
      title: '',
      thumbnail: this.getVideoThumbnail(url)
    }));
  });
  readonly subcategoriesByCategory = computed(() => {
    const map = new Map<number, ProductSubcategory[]>();
    for (const item of this.productSubcategories()) {
      if (item.isActive === false) {
        continue;
      }
      const list = map.get(item.productCategoryId) ?? [];
      list.push(item);
      map.set(item.productCategoryId, list);
    }
    for (const [key, list] of map.entries()) {
      list.sort((a, b) => a.title.localeCompare(b.title));
      map.set(key, list);
    }
    return map;
  });

  private pageContainerStyleRestore: { el: HTMLElement; transform: string; animation: string } | null = null;

  readonly sensorTypeOptions = computed(() => [...this.sensorFilterOptions]);
  readonly interfaceTypeOptions = computed(() => [...this.interfaceFilterOptions]);
  readonly headerTitle = computed(() => {
    const selected = this.selectedCategoryIds();
    if (selected.length === 1) {
      const categoryMatch = this.categories().find((category) => category.productCategoryId === selected[0]);
      const productMatch = this.products().find((product) => product.productCategoryId === selected[0]);
      return categoryMatch?.title ?? productMatch?.productCategoryName ?? 'Category';
    }
    if (selected.length > 1) {
      return 'Categories';
    }
    return 'Products';
  });
  readonly headerQuote = computed(() => {
    const selected = this.selectedCategoryIds();
    const categoryId = selected.length === 1 ? selected[0] : null;
    const categoryMatch = categoryId !== null
      ? this.categories().find((category) => category.productCategoryId === categoryId)
      : undefined;
    const productMatch = categoryId !== null
      ? this.products().find((product) => product.productCategoryId === categoryId)
      : undefined;
    const categoryName = categoryMatch?.title ?? productMatch?.productCategoryName ?? '';

    if (categoryName) {
      const normalized = categoryName.toLowerCase();
      const presets: Array<{ match: (name: string) => boolean; quote: string }> = [
        { match: (name) => name.includes('access'), quote: 'Secure, seamless access control built for safer spaces.' },
        { match: (name) => name.includes('traffic') || name.includes('its'), quote: 'Safer, smarter, and greener urban mobility for connected cities.' },
        { match: (name) => name.includes('surveillance') || name.includes('cctv'), quote: 'High-clarity surveillance that keeps every detail in view.' },
        { match: (name) => name.includes('automation') || name.includes('industrial'), quote: 'Automation that simplifies operations and scales with ease.' },
        { match: (name) => name.includes('sensor'), quote: 'Precision sensors delivering insight where it matters most.' },
        { match: (name) => name.includes('energy') || name.includes('power'), quote: 'Trusted energy solutions crafted for performance and reliability.' },
        { match: (name) => name.includes('network') || name.includes('connect'), quote: 'Reliable connectivity designed for fast, secure data flow.' },
        { match: (name) => name.includes('audio') || name.includes('video'), quote: 'Immersive audio-video systems built for clear communication.' }
      ];
      const preset = presets.find((entry) => entry.match(normalized));
      if (preset) {
        return preset.quote;
      }
      return `Trusted ${categoryName} solutions crafted for performance and reliability.`;
    }
    return 'Explore our complete product list curated for modern IoT deployments.';
  });
  readonly productsInFilterContext = computed(() => {
    const selectedCategoryIds = this.selectedCategoryIds();
    if (selectedCategoryIds.length > 0) {
      const selectedIds = new Set(selectedCategoryIds);
      return this.products().filter((product) => selectedIds.has(product.productCategoryId));
    }

    const typeFilter = this.categoryTypeFilter();
    if (typeFilter === 'all') {
      return this.products();
    }

    const categoryTypeById = new Map(
      this.categories().map((category) => [
        category.productCategoryId,
        (category.type || 'Product').trim().toLowerCase()
      ])
    );
    return this.products().filter((product) => {
      const categoryType = categoryTypeById.get(product.productCategoryId);
      return categoryType ? categoryType === typeFilter : (product.isApp === true) === (typeFilter === 'software');
    });
  });
  readonly categoryProductIds = computed(() => this.productsInFilterContext().map(product => product.productId));

  onComboVisibility(visible: boolean): void {
    this.hasComboOffers.set(visible);
    setTimeout(() => this.setupSectionObserver());
  }
  readonly priceBounds = computed(() => {
    const prices = this.productsInFilterContext()
      .map((product) => product.price)
      .filter((value) => Number.isFinite(value));

    if (prices.length === 0) {
      return { min: null as number | null, max: null as number | null };
    }

    return {
      min: Math.min(...prices),
      max: Math.max(...prices)
    };
  });
  readonly priceStep = computed(() => {
    const bounds = this.priceBounds();
    if (bounds.min === null || bounds.max === null) {
      return 1;
    }

    const span = bounds.max - bounds.min;
    if (span <= 100) return 1;
    if (span <= 500) return 5;
    if (span <= 2000) return 10;
    if (span <= 10000) return 50;
    return 100;
  });
  readonly priceSliderValue = computed(() => {
    const bounds = this.priceBounds();
    if (bounds.min === null || bounds.max === null) {
      return 0;
    }

    const value = this.selectedMaxPrice() ?? bounds.max;
    return Math.min(bounds.max, Math.max(bounds.min, value));
  });
  readonly hasPriceMaxFilter = computed(() => {
    const bounds = this.priceBounds();
    if (bounds.max === null) {
      return false;
    }
    const value = this.selectedMaxPrice();
    return value !== null && value < bounds.max;
  });
  readonly isAllProductsMode = computed(() => !this.categoryOnly() && this.categoryTypeFilter() === 'product');
  readonly showProductAttributeFilters = computed(() => this.selectedCategoryType() === 'product');
  readonly filteredProducts = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const selectedCategoryIds = this.selectedCategoryIds();
    const showProductAttributeFilters = this.showProductAttributeFilters();
    const selectedSensorTypes = showProductAttributeFilters ? this.selectedSensorTypes() : [];
    const selectedInterfaceTypes = showProductAttributeFilters ? this.selectedInterfaceTypes() : [];
    const bounds = this.priceBounds();
    const selectedMaxPrice = this.selectedMaxPrice();
    const effectiveMaxPrice = bounds.min !== null && bounds.max !== null && selectedMaxPrice !== null
      ? Math.min(bounds.max, Math.max(bounds.min, selectedMaxPrice))
      : null;
    const selectedSort = this.selectedSort();
    const typeFilter = this.categoryTypeFilter();
    const categoryTypeById = new Map(
      this.categories().map((category) => [category.productCategoryId, (category.type || 'Product').trim().toLowerCase()])
    );

    const filtered = this.products().filter((product) => {
      const productText = `${product.title} ${product.whatisit} ${product.keyFeatures}`.toLowerCase();
      const productMatch = !query || productText.includes(query);
      const categoryMatch = selectedCategoryIds.length === 0 || selectedCategoryIds.includes(product.productCategoryId);
      const productType = categoryTypeById.get(product.productCategoryId);
      const typeMatch = typeFilter === 'all' || productType === typeFilter;
      const sensorMatch = this.matchesAnySensorFilter(product, selectedSensorTypes);
      const interfaceMatch = this.matchesAnyInterfaceFilter(product, selectedInterfaceTypes);
      const priceMatch = effectiveMaxPrice === null || product.price <= effectiveMaxPrice;
      return productMatch && categoryMatch && typeMatch && sensorMatch && interfaceMatch && priceMatch;
    });

    return [...filtered].sort((a, b) => this.compareProducts(a, b, selectedSort));
  });
  readonly totalPages = computed(() => {
    const count = this.filteredProducts().length;
    return Math.max(1, Math.ceil(count / this.pageSize));
  });
  readonly currentPageSafe = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    return Math.min(Math.max(current, 1), total);
  });
  readonly visibleProducts = computed(() => {
    const page = this.currentPageSafe();
    const start = (page - 1) * this.pageSize;
    return this.filteredProducts().slice(start, start + this.pageSize);
  });
  readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    return Array.from({ length: total }, (_, i) => i + 1);
  });
  private readonly subscriptions = new Subscription();

  constructor(
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly wishlist: WishlistService,
    private readonly auth: AuthService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    private readonly toast: ToastService,
    private readonly sanitizer: DomSanitizer
  ) {
    this.subscriptions.add(
      this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
        const url = this.router.url;
        if (url.startsWith('/products') && !url.includes('categoryId=')) {
          this.selectedCategoryIds.set([]);
          this.categoryFilterFromRoute.set(false);
        }
      })
    );

    this.subscriptions.add(
      this.route.queryParamMap.subscribe((params) => {
        // Keep category filters closed until the user explicitly opens them.
        // Reset both variants when this component is reused for another route.
        this.filterPanelOpen.set(false);
        this.closeMobileMenu();
        const raw = params.get('categoryId');
        const type = (params.get('type') || '').trim().toLowerCase();
        const view = (params.get('view') || '').toLowerCase();
        this.openedFromCategories.set((params.get('from') || '').toLowerCase() === 'categories');
        const viewAll = view === 'all';
        const categoryOnly = view === 'category';
        this.categoryTypeFilter.set(type === 'product' || type === 'software' ? type : 'all');
        const next = raw ? Number(raw) : NaN;
        if (raw && !Number.isNaN(next)) {
          this.selectedCategoryIds.set([next]);
          this.categoryFilterFromRoute.set(true);
        } else {
          this.selectedCategoryIds.set([]);
          this.categoryFilterFromRoute.set(false);
        }
        if (viewAll) {
          this.selectedCategoryIds.set([]);
          this.categoryFilterFromRoute.set(false);
        }
        this.categoryOnly.set(!!raw && !Number.isNaN(next) && categoryOnly);
        if (raw && !Number.isNaN(next) && categoryOnly) {
          this.resetNonCategoryFilters();
        }
        this.resetPagination();
      })
    );

    this.subscriptions.add(
      this.api.getProductCategories(true).subscribe({
        next: (items) => this.categories.set(items ?? []),
        error: () => this.categories.set([])
      })
    );

    this.subscriptions.add(
      this.api.getProductSubcategories(undefined, true).subscribe({
        next: (items) => this.productSubcategories.set(items ?? []),
        error: () => this.productSubcategories.set([])
      })
    );

    this.loadProducts();
  }

  openFiltersFromMenu(): void {
    const win = this.getWindow();
    if (win) {
      win.requestAnimationFrame(() => {
        document.getElementById('drawer-filters')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  goHome(): void { void this.router.navigateByUrl('/'); }

  goToCategories(): void {
    void this.router.navigate(['/categories'], { queryParams: { type: this.categoryTypeFilter() === 'software' ? 'software' : 'product' } });
  }

  setCompareEnabled(enabled: boolean): void {
    this.compareEnabled.set(enabled);
    if (!enabled) {
      this.compareSelectedIds.set([]);
    }
  }

  isProductSelectedForCompare(productId: number): boolean {
    return this.compareSelectedIds().includes(productId);
  }

  isCompareSelectionLocked(productId: number): boolean {
    return this.compareEnabled() && this.compareSelectedIds().length >= 4 && !this.isProductSelectedForCompare(productId);
  }

  toggleCompareProduct(productId: number): void {
    this.compareSelectedIds.update((selected) => {
      if (selected.includes(productId)) {
        return selected.filter((id) => id !== productId);
      }

      if (selected.length >= 4) {
        return selected;
      }

      return [...selected, productId];
    });
  }

  goToComparePage(): void {
    const selected = this.compareSelectedIds();
    if (selected.length !== 4) {
      this.toast.show('Please select exactly 4 products.');
      return;
    }

    void this.router.navigate(['/products/compare'], {
      queryParams: { ids: selected.join(',') }
    });
  }

  toggleSensorFilter(sensorType: string): void {
    this.selectedSensorTypes.update((selected) =>
      selected.includes(sensorType)
        ? selected.filter((item) => item !== sensorType)
        : [...selected, sensorType]
    );
    this.resetPagination();
  }

  toggleInterfaceFilter(interfaceType: string): void {
    this.selectedInterfaceTypes.update((selected) =>
      selected.includes(interfaceType)
        ? selected.filter((item) => item !== interfaceType)
        : [...selected, interfaceType]
    );
    this.resetPagination();
  }

  onPriceMaxInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const next = input ? Number(input.value) : NaN;
    const bounds = this.priceBounds();

    if (bounds.min === null || bounds.max === null || Number.isNaN(next)) {
      this.selectedMaxPrice.set(null);
      return;
    }

    const clamped = Math.min(bounds.max, Math.max(bounds.min, next));
    this.selectedMaxPrice.set(clamped >= bounds.max ? null : clamped);
    this.resetPagination();
  }

  removeFilterChip(chip: { type: 'category' | 'sensor' | 'interface' | 'price'; value: number | string }): void {
    if (chip.type === 'category') {
      this.selectedCategoryIds.set([]);
      return;
    }

    if (chip.type === 'sensor') {
      this.toggleSensorFilter(String(chip.value));
      return;
    }

    if (chip.type === 'price') {
      this.selectedMaxPrice.set(null);
      return;
    }

    this.toggleInterfaceFilter(String(chip.value));
  }

  private matchesAnySensorFilter(product: Product, selected: string[]): boolean {
    if (selected.length === 0) {
      return true;
    }

    return selected.some((sensorType) => this.matchesSensorFilter(product, sensorType));
  }

  private matchesAnyInterfaceFilter(product: Product, selected: string[]): boolean {
    if (selected.length === 0) {
      return true;
    }

    return selected.some((interfaceType) => this.matchesInterfaceFilter(product, interfaceType));
  }

  private matchesSensorFilter(product: Product, selectedSensorType: string): boolean {
    if (!selectedSensorType) {
      return true;
    }

    const selectedKey = this.toCanonicalSensorKey(selectedSensorType);
    if (!selectedKey) {
      return true;
    }

    const productKeys = new Set((product.sensorTypes || []).map((value) => this.toCanonicalSensorKey(value)).filter(Boolean));
    return productKeys.has(selectedKey);
  }

  private matchesInterfaceFilter(product: Product, selectedInterfaceType: string): boolean {
    if (!selectedInterfaceType) {
      return true;
    }

    const selectedKey = this.toCanonicalInterfaceKey(selectedInterfaceType);
    if (!selectedKey) {
      return true;
    }

    const productKeys = new Set((product.interfaceTypes || []).map((value) => this.toCanonicalInterfaceKey(value)).filter(Boolean));
    return productKeys.has(selectedKey);
  }

  private compareProducts(
    left: Product,
    right: Product,
    sortBy: (typeof this.sortOptions)[number]['value']
  ): number {
    switch (sortBy) {
      case 'title-desc':
        return right.title.localeCompare(left.title);
      case 'price-asc':
        return left.price - right.price;
      case 'price-desc':
        return right.price - left.price;
      case 'title-asc':
      default:
        return left.title.localeCompare(right.title);
    }
  }

  private normalizeFilterKey(value: string): string {
    return (value || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '');
  }

  private toCanonicalSensorKey(value: string): string {
    const key = this.normalizeFilterKey(value);
    if (!key) {
      return '';
    }

    if (key.includes('TEMP')) {
      return 'TEMPERATURE';
    }
    if (key.includes('VIBRATION')) {
      return 'VIBRATION';
    }
    if (key.includes('MULTI') && key.includes('SENSOR')) {
      return 'MULTISENSORS';
    }
    if (key.includes('CUSTOM')) {
      return 'CUSTOMMAKEYOUROWNSOLUTION';
    }
    return key;
  }

  private toCanonicalInterfaceKey(value: string): string {
    const key = this.normalizeFilterKey(value);
    if (!key) {
      return '';
    }

    if (key.includes('LORA')) {
      return 'LORA';
    }
    if (key.includes('RS485')) {
      return 'RS485';
    }
    if (key.includes('WIFI')) {
      return 'WIFI';
    }
    if (key.includes('CELLULAR') || key.includes('GSM')) {
      return 'CELLULARIOTGSM';
    }
    if (key.includes('BLUETOOTH')) {
      return 'BLUETOOTH';
    }
    if (key.includes('MULTI') && key.includes('INTERFACE')) {
      return 'MULTIINTERFACE';
    }
    if (key.includes('CUSTOM')) {
      return 'CUSTOMMAKEYOUROWNSOLUTION';
    }
    return key;
  }

  private loadProducts(): void {
    this.api.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.message.set('');
        this.resetPagination();
      },
      error: () => {
        this.message.set('Unable to load products.');
      }
    });
  }

  private formatInr(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  }
}


































