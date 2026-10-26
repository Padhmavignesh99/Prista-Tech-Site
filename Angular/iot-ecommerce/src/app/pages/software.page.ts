import { CommonModule } from '@angular/common';
import { Component, computed, signal, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SoftwareAppsService } from '../core/software-apps.service';
import { ComboOffer, Product, SoftwareApp } from '../core/models';
import { CartService } from '../core/cart.service';
import { ToastService } from '../core/toast.service';
import { ApiService } from '../core/api.service';
import { productLogoImageSrc, toImageDataUrl } from '../core/image-data-url';
import { WishlistService } from '../core/wishlist.service';
import { AuthService } from '../core/auth.service';

type ReleaseSlide =
  | { key: string; kind: 'offer'; app: SoftwareApp; product: Product }
  | { key: string; kind: 'combo'; offer: ComboOffer; app?: SoftwareApp; product?: Product };

@Component({
  selector: 'app-software-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="apps-shell">
      <header class="apps-header">
        <h1>Prista Apps</h1>
      </header>

      @if (releaseSlides().length > 0) {
        <section class="release" aria-label="Software offers carousel">
          <div class="release-head">
            <h2>Offers</h2>
            <span class="release-count">{{ releaseIndex() + 1 }} / {{ releaseSlides().length }}</span>
            <div class="release-controls" aria-label="Offer carousel controls">
              <button type="button" class="circle" (click)="moveRelease(-1)" [disabled]="releaseSlides().length < 2" aria-label="Previous offer"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
              <button type="button" class="circle" (click)="moveRelease(1)" [disabled]="releaseSlides().length < 2" aria-label="Next offer"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
            </div>
          </div>

          <div class="release-viewport">
            <div class="release-track">
              @for (slide of releaseSlides(); track slide.key; let slideIndex = $index) {
                @if (slide.kind === 'offer') {
                  <article class="release-card offer-slide" [class.active-slide]="slideIndex === releaseIndex()" [style.--release-background]="slide.app.heroBackground || fallbackHero">
                    <span class="slide-badge">SOFTWARE OFFER</span>
                    <button type="button" class="software-wishlist release-wishlist" [class.active]="isInWishlist(slide.app.softwareAppId)" (click)="toggleWishlist($event, slide.app)" [attr.aria-label]="isInWishlist(slide.app.softwareAppId) ? 'Remove from wishlist' : 'Add to wishlist'">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
                    </button>
                    <div class="release-left">
                      <div class="release-kicker">{{ slide.app.heroKicker || 'Limited-time software offer' }}</div>
                      <div class="release-title">{{ slide.app.name }}</div>
                      <div class="offer-price"><del>{{ normalPrice(slide.product) | currency:'INR' }}</del><strong>{{ advertisedPrice(slide.product) | currency:'INR' }}</strong></div>
                      <div class="offer-time">{{ offerTimeLabel(slide.product) }}</div>
                      <button type="button" class="release-cta" (click)="openSoftwareDetails(slide.app)">View Offer</button>
                    </div>
                    <div class="release-right"><div class="release-mark"><img [src]="appLogoSrc(slide.app)" [alt]="slide.app.name + ' logo'" loading="lazy" /></div></div>
                  </article>
                } @else {
                  <article class="release-card combo-slide" [class.active-slide]="slideIndex === releaseIndex()">
                    <span class="slide-badge combo-badge">COMBO OFFER</span>
                    <button type="button" class="software-wishlist release-wishlist" [class.active]="isComboInWishlist(slide.offer.id)" (click)="toggleComboWishlist($event, slide.offer)" [attr.aria-label]="isComboInWishlist(slide.offer.id) ? 'Remove combo from wishlist' : 'Add combo to wishlist'">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
                    </button>
                    <div class="release-left">
                      <div class="release-kicker">Hardware + software bundle</div>
                      <div class="release-title combo-title"><span>{{ slide.offer.title || 'Combo Offer' }}</span></div>
                      <div class="combo-parts"><span>{{ slide.offer.hardwareItems?.length || 1 }} hardware</span><b>+</b><span>{{ comboSoftwareProductCount(slide.offer) }} software</span><span>{{ comboPlanCount(slide.offer) }} {{ comboPlanCount(slide.offer) === 1 ? 'plan' : 'plans' }} included</span></div>
                      <div class="offer-price"><del>{{ comboRegularPrice(slide.offer) | currency:'INR' }}</del><strong>{{ comboPrice(slide.offer) | currency:'INR' }}</strong></div>
                      @if (slide.offer.discountPercent) { <div class="combo-saving">Save {{ slide.offer.discountPercent }}%</div> }
                      <div class="offer-time">Ends in {{ comboTimeRemaining(slide.offer) }}</div>
                      <button type="button" class="release-cta" (click)="openComboDetails(slide.offer)">View Combo</button>
                    </div>
                    <div class="release-right combo-images">
                      <div class="release-mark"><img [src]="comboHardwareLogo(slide.offer)" [alt]="slide.offer.hardwareTitle" loading="lazy" /></div>
                      <div class="release-plus">+</div>
                      <div class="release-mark"><img [src]="slide.app ? appLogoSrc(slide.app) : placeholderImage" [alt]="slide.offer.softwareTitle" loading="lazy" /></div>
                    </div>
                  </article>
                }
              }
            </div>
          </div>
          <div class="release-dots" aria-label="Choose an offer">
            @for (slide of releaseSlides(); track slide.key; let index = $index) {
              <button type="button" [class.active]="index === releaseIndex()" (click)="goToRelease(index)" [attr.aria-label]="'Show offer ' + (index + 1)"></button>
            }
          </div>
        </section>
      }

      <section class="filters" aria-label="Filters">
        <div class="filter-left">
          <div class="filter-label">Category</div>
          <div class="select-wrap">
            <select [ngModel]="selectedCategory()" (ngModelChange)="setCategory(($event || '').toString())" aria-label="Category">
              @for (cat of categories(); track cat) {
                <option [value]="cat">{{ cat }}</option>
              }
            </select>
            @if (selectedCategory() !== 'All' || searchText().trim()) {
              <button type="button" class="clear" (click)="reset()" aria-label="Clear filters"><span class="material-symbols-outlined" aria-hidden="true">close</span></button>
            }
          </div>
        </div>

        <div class="filter-right">
          <label class="search">
            <span class="sr-only">Search Apps</span>
            <input
              type="text"
              placeholder="Search Apps"
              [ngModel]="searchText()"
              (ngModelChange)="setSearch(($event || '').toString())" />
          </label>
        </div>
      </section>

      @if (apps.error()) {
        <p class="page-error">{{ apps.error() }}</p>
      }

      <div class="product-sections" aria-label="Apps">
        @if (activeProducts().length > 0) {
          <section class="product-row-section" aria-label="Active products">
            <div class="product-row-head">
              <h2>Active Products</h2>
              <div class="row-controls" aria-label="Active product row controls">
                <button type="button" class="row-arrow" (click)="moveProductRow('active', -1)" [disabled]="!canMoveProductRow('active', -1)" aria-label="Previous active products"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
                <button type="button" class="row-arrow" (click)="moveProductRow('active', 1)" [disabled]="!canMoveProductRow('active', 1)" aria-label="Next active products"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
              </div>
            </div>
            <section class="apps-grid row-grid" aria-label="Active products row">
              @for (app of activeProductRow(); track app.softwareAppId) {
                <article
                  class="app-card"
                  role="link"
                  tabindex="0"
                  (click)="openSoftwareDetails(app)"
                  (keydown)="onSoftwareCardKeydown($event, app)">
                  <button
                    type="button"
                    class="software-wishlist"
                    [class.active]="isInWishlist(app.softwareAppId)"
                    (click)="toggleWishlist($event, app)"
                    [attr.aria-pressed]="isInWishlist(app.softwareAppId)"
                    [attr.aria-label]="isInWishlist(app.softwareAppId) ? 'Remove ' + app.name + ' from wishlist' : 'Add ' + app.name + ' to wishlist'">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
                  </button>
                  <div class="app-icon" aria-hidden="true">
                    <img [src]="appLogoSrc(app)" [alt]="app.name + ' logo'" loading="lazy" />
                  </div>
                  <h3>{{ app.name }}</h3>
                  @if (apps.isIndividualPlanSubscribed(app.softwareAppId)) {
                    <span class="subscribed-pill card-pill">Subscribed</span>
                  } @else if (apps.isGroupPlanSubscribed(app.softwareAppId)) {
                    <span class="subscribed-pill card-pill">Group Plan Subscribed</span>
                  }
                  <div class="app-actions">
                    <button type="button" class="btn" (click)="$event.stopPropagation(); addToCart(app)">Add to Cart</button>
                  </div>
                </article>
              }
            </section>
          </section>
        }

        @if (upcomingProducts().length > 0) {
          <section class="product-row-section" aria-label="Upcoming products">
            <div class="product-row-head">
              <h2>Upcoming Products</h2>
              <div class="row-controls" aria-label="Upcoming product row controls">
                <button type="button" class="row-arrow" (click)="moveProductRow('upcoming', -1)" [disabled]="!canMoveProductRow('upcoming', -1)" aria-label="Previous upcoming products"><span class="material-symbols-outlined" aria-hidden="true">arrow_back</span></button>
                <button type="button" class="row-arrow" (click)="moveProductRow('upcoming', 1)" [disabled]="!canMoveProductRow('upcoming', 1)" aria-label="Next upcoming products"><span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></button>
              </div>
            </div>
            <section class="apps-grid row-grid" aria-label="Upcoming products row">
              @for (app of upcomingProductRow(); track app.softwareAppId) {
                <article
                  class="app-card"
                  role="link"
                  tabindex="0"
                  (click)="openSoftwareDetails(app)"
                  (keydown)="onSoftwareCardKeydown($event, app)">
                  <button
                    type="button"
                    class="software-wishlist"
                    [class.active]="isInWishlist(app.softwareAppId)"
                    (click)="toggleWishlist($event, app)"
                    [attr.aria-pressed]="isInWishlist(app.softwareAppId)"
                    [attr.aria-label]="isInWishlist(app.softwareAppId) ? 'Remove ' + app.name + ' from wishlist' : 'Add ' + app.name + ' to wishlist'">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
                  </button>
                  <div class="app-icon" aria-hidden="true">
                    <img [src]="appLogoSrc(app)" [alt]="app.name + ' logo'" loading="lazy" />
                  </div>
                  <h3>{{ app.name }}</h3>
                  <span class="upcoming-pill card-pill">Upcoming</span>
                </article>
              }
            </section>
          </section>
        }

        @if (filtered().length === 0) {
          <p class="empty-row">No apps found.</p>
        }
      </div>
    </section>
  `,
  styles: `
    :host { display: block; }
    .apps-shell {
      padding: 1.5rem 2rem 2.5rem;
      font-family: 'Manrope', 'Segoe UI', sans-serif;
      background: #fff;
      overflow-x: hidden;
    }
    .apps-header {
      position: relative;
      z-index: 1;
      margin: -1.5rem -2rem 1.1rem;
      padding: 1rem 2rem .85rem;
      background: #fff;
      border-bottom: 1px solid rgba(0, 0, 0, 0.08);
    }
    .apps-header h1 { margin: 0; font-size: 2.05rem; letter-spacing: -0.02em; }

    .page-error { margin: 1rem 0 0; color: #b91c1c; font-weight: 700; }

    .release { margin-top: 1.1rem; }
    .release-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: .8rem;
    }
    .release-head h2 { margin: 0; font-size: 1.1rem; color: rgba(15, 23, 42, 0.85); }
    .release-count { margin-left: auto; color:#64748b; font-size:.82rem; font-weight:800; }
    .release-controls { display: flex; gap: .55rem; }
    .circle {
      width: 36px; height: 36px;
      border-radius: 999px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      background: #fff;
      box-shadow: 0 8px 16px rgba(15, 23, 42, 0.08);
      cursor: pointer;
    }
    .circle:hover { transform: translateY(-1px); box-shadow: 0 12px 20px rgba(15, 23, 42, 0.12); }
    .circle:disabled { opacity:.45; cursor:not-allowed; }

    .release-viewport { overflow:hidden; border-radius:1.05rem; }
    .release-track {
      padding: .4rem .25rem .9rem;
    }

    .release-card {
      scroll-snap-align: start;
      border-radius: 1.05rem;
      color: #fff;
      min-height: 180px;
      padding: 1.2rem 1.3rem;
      display: grid;
      grid-template-columns: 1.1fr .9fr;
      align-items: center;
      box-shadow: 0 18px 34px rgba(15, 23, 42, 0.18);
      overflow: hidden;
      position: relative;
      background: var(--release-background) !important;
    }
    .release-card:not(.active-slide) { display:none; }
    .release-card.active-slide { display:grid; animation:release-enter .38s ease both; }
    @keyframes release-enter { from { opacity:0; transform:translateX(22px); } to { opacity:1; transform:translateX(0); } }
    .combo-slide { --release-background: linear-gradient(125deg,#32144f 0%,#54207a 48%,#bd2148 135%); }
    .slide-badge { position:absolute; z-index:3; left:1.3rem; top:1rem; padding:.32rem .6rem; border-radius:999px; background:rgba(255,255,255,.94); color:#1646b5; font-size:.66rem; font-weight:900; letter-spacing:.07em; }
    .combo-badge { color:#a51d3d; }
    .software-wishlist {
      position: absolute;
      top: 1rem;
      right: 1rem;
      z-index: 3;
      width: 42px;
      height: 42px;
      padding: 0;
      display: inline-grid;
      place-items: center;
      border: 1px solid #d7e6ed;
      border-radius: .7rem;
      background: #fff;
      color: #c0392b;
      cursor: pointer;
      box-shadow: 0 10px 22px rgba(15, 23, 42, .1);
      transition: transform .15s ease, box-shadow .15s ease, background-color .15s ease, color .15s ease, border-color .15s ease;
    }
    .software-wishlist svg { width: 21px; height: 21px; fill: transparent; stroke: currentColor; stroke-width: 1.9; }
    .software-wishlist:hover { transform: translateY(-1px); border-color: #c7685e; box-shadow: 0 14px 26px rgba(15, 23, 42, .16); }
    .software-wishlist.active { background: #c0392b; border-color: #c0392b; color: #fff; }
    .software-wishlist.active svg { fill: currentColor; }
    .release-wishlist { background: rgba(255, 255, 255, .94); }
    .release-card::after {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(800px 260px at 10% 30%, rgba(255,255,255,.18), transparent 60%);
      pointer-events: none;
    }
    .release-left { position: relative; z-index: 1; padding-top:1.5rem; }
    .release-kicker { font-size: .95rem; line-height: 1.2; max-width: 26ch; opacity: .95; }
    .release-title { margin-top: .55rem; font-weight: 900; font-size: 1.6rem; letter-spacing: -0.02em; }
    .offer-price { display: flex; align-items: baseline; gap: .65rem; margin-top: .55rem; }
    .offer-price del { opacity: .75; }
    .offer-price strong { font-size: 1.25rem; }
    .offer-time { margin-top: .3rem; font-size: .82rem; font-weight: 800; }
    .combo-title { display:flex; align-items:center; gap:.55rem; flex-wrap:wrap; }
    .combo-title span:first-child { color:#ffd086; }
    .combo-title span:last-child { color:#91e8ff; }
    .combo-parts { display:flex; flex-wrap:wrap; gap:.4rem; margin-top:.65rem; }
    .combo-parts span { padding:.3rem .55rem; border:1px solid rgba(255,255,255,.22); border-radius:999px; background:rgba(255,255,255,.1); font-size:.75rem; }
    .combo-saving { display:inline-flex; margin-top:.4rem; padding:.25rem .5rem; border-radius:999px; background:#d9ffe6; color:#087443; font-size:.75rem; font-weight:900; }
    .subscribed-pill {
      margin-top: .5rem;
      display: inline-flex;
      align-items: center;
      width: fit-content;
      border-radius: 999px;
      padding: .22rem .55rem;
      font-size: .78rem;
      font-weight: 800;
      color: #065f46;
      background: rgba(236, 253, 243, 0.95);
      border: 1px solid #abefc6;
    }
    .card-pill {
      margin-top: .2rem;
    }
    .release-cta {
      margin-top: .75rem;
      border: 1px solid rgba(255,255,255,0.35);
      background: rgba(0,0,0,0.12);
      color: #fff;
      padding: .52rem 1rem;
      border-radius: 999px;
      cursor: pointer;
      font-weight: 700;
    }
    .release-cta:hover { background: rgba(255,255,255,0.14); }
    .release-right { position: relative; z-index: 1; display: grid; place-items: center; }
    .combo-images { grid-template-columns:auto auto auto; gap:.7rem; }
    .combo-images .release-mark { width:100px; height:100px; }
    .release-plus { display:grid; place-items:center; width:36px; height:36px; border-radius:50%; background:rgba(255,255,255,.94); color:#8c214e; font-size:1.35rem; font-weight:900; }
    .release-mark {
      width: 120px; height: 120px;
      border-radius: 28px;
      background: rgba(255,255,255,0.16);
      border: 1px solid rgba(255,255,255,0.22);
      display: grid; place-items: center;
      font-size: 3.2rem;
      font-weight: 900;
    }
    .release-mark img {
      width: 80%;
      height: 80%;
      object-fit: contain;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.9);
      padding: .35rem;
    }
    .release-dots { display:flex; justify-content:center; gap:.45rem; margin-top:.15rem; }
    .release-dots button { width:9px; height:9px; padding:0; border:0; border-radius:50%; background:#cbd5e1; cursor:pointer; transition:width .2s ease,background .2s ease; }
    .release-dots button.active { width:26px; border-radius:999px; background:#f04a2e; }

    .filters {
      margin-top: .9rem;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
      align-items: end;
    }
    .filter-label { font-weight: 700; color: rgba(15, 23, 42, 0.75); margin-bottom: .35rem; }
    .select-wrap {
      position: relative;
      display: block;
      border: 0 !important;
      border-radius: 0 !important;
      padding: 0 !important;
      background: transparent !important;
      box-shadow: none !important;
      height: auto !important;
      min-height: 0 !important;
    }
    select {
      width: 100%;
      min-height: 58px;
      outline: none;
      font-weight: 700;
      padding: 0 2.6rem 0 1rem;
    }
    .select-wrap select option { padding: 8px 12px; text-indent: 7px; }
    .clear {
      position: absolute;
      top: 50%;
      right: .55rem;
      transform: translateY(-50%);
      width: 34px; height: 34px;
      border-radius: 999px;
      border: 0;
      background: rgba(15, 23, 42, 0.06);
      cursor: pointer;
    }
    .clear:hover { background: rgba(15, 23, 42, 0.1); }

    .search input {
      width: 100%;
      border-radius: 999px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      padding: .85rem 1rem;
      outline: none;
      box-shadow: 0 8px 16px rgba(15, 23, 42, 0.06);
    }

    .apps-grid {
      margin-top: 1.2rem;
      display: grid;
      grid-template-columns: repeat(5, minmax(190px, 1fr));
      gap: 1.4rem;
    }
    .product-sections {
      margin-top: 1.2rem;
      display: grid;
      gap: 2rem;
    }
    .product-row-section {
      display: grid;
      gap: .85rem;
    }
    .product-row-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .product-row-head h2 {
      margin: 0;
      font-size: 1.2rem;
      color: #0f2530;
      font-weight: 900;
    }
    .row-controls {
      display: inline-flex;
      gap: .55rem;
    }
    .row-arrow {
      width: 38px;
      height: 38px;
      border-radius: 999px;
      border: 1px solid rgba(15, 23, 42, 0.16);
      background: #fff;
      color: #0f2530;
      font-weight: 900;
      cursor: pointer;
      box-shadow: 0 10px 18px rgba(15, 23, 42, 0.1);
    }
    .row-arrow:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 14px 22px rgba(15, 23, 42, 0.14);
    }
    .row-arrow:disabled {
      opacity: .38;
      cursor: default;
      box-shadow: none;
    }
    .row-grid {
      margin-top: 0;
      min-width: 0;
    }
    .app-card {
      position: relative;
      overflow: hidden;
      border: 2px solid #dce5eb;
      border-radius: 1.1rem;
      padding: 1.25rem;
      background: #fff;
      box-shadow: 0 12px 28px rgba(15, 37, 48, 0.2), 0 3px 8px rgba(15, 37, 48, 0.12);
      display: grid;
      gap: .55rem;
      min-height: 290px;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
      cursor: pointer;
      transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
    }
    .app-card:hover {
      transform: translateY(-2px);
      border-color: #b9cbd5;
      box-shadow: 0 20px 42px rgba(15, 37, 48, 0.25), 0 5px 12px rgba(15, 37, 48, 0.12);
    }
    .app-card:focus-visible { outline: 3px solid rgba(255, 0, 0, .35); outline-offset: 3px; }
    .app-icon {
      width: 108px;
      height: 108px;
      border-radius: 26px;
      display: grid;
      place-items: center;
    }
    .app-icon img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 18px;
      border: 1px solid #d7e6ed;
    }
    h3 { margin: .2rem 0 0; font-size: 1.15rem; }
    .app-actions { margin-top: auto; display: grid; gap: .65rem; }
    .btn {
      width: 100%;
      border-radius: .75rem;
      border: 0;
      background: #ff0000;
      color: #fff;
      font-weight: 800;
      padding: .75rem 1rem;
      cursor: pointer;
      box-shadow: 0 14px 20px rgba(255, 0, 0, 0.22);
      text-decoration: none;
      display: inline-flex;
      justify-content: center;
      align-items: center;
    }
    .btn:hover { filter: brightness(0.96); transform: translateY(-1px); }
    .btn.ghost {
      background: #fff;
      color: #ff0000;
      border: 1px solid rgba(255, 0, 0, 0.35);
      box-shadow: 0 12px 18px rgba(15, 23, 42, 0.06);
    }
    .upcoming-pill {
      margin-top: .2rem;
      display: inline-flex;
      align-items: center;
      width: fit-content;
      border-radius: 999px;
      padding: .22rem .55rem;
      font-size: .78rem;
      font-weight: 800;
      color: #92400e;
      background: #fffbeb;
      border: 1px solid #fcd34d;
    }
    .empty-row {
      margin: 0;
      color: rgba(15, 23, 42, 0.72);
      font-weight: 700;
    }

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

    @media (max-width: 1100px) {
      .apps-grid { grid-template-columns: repeat(3, minmax(200px, 1fr)); }
    }
    @media (max-width: 860px) {
      .filters { grid-template-columns: 1fr; }
      .apps-grid { grid-template-columns: repeat(2, minmax(180px, 1fr)); }
      .release-card { grid-template-columns: 1fr; gap: .9rem; }
      .release-right { justify-content: start; }
    }
    @media (max-width: 520px) {
      .apps-shell { padding: 1.1rem 1rem 2rem; }
      .apps-grid { grid-template-columns: minmax(0, 1fr); width: 100%; }
      .product-sections, .product-row-section { min-width: 0; width: 100%; }
      .product-row-head { align-items: flex-start; }
      .app-card { min-height: 270px; padding: 1.1rem; }
      .software-wishlist { top: .75rem; right: .75rem; }
    }
  `
})
export class SoftwarePageComponent implements OnInit, OnDestroy {
  readonly fallbackHero = 'linear-gradient(135deg, #0b5cff 0%, #0636c6 55%, #0b5cff 100%)';
  readonly placeholderImage = 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';
  private readonly productRowSize = 5;
  private offerClock?: ReturnType<typeof setInterval>;
  private releaseClock?: ReturnType<typeof setInterval>;
  readonly now = signal(Date.now());
  readonly releaseIndex = signal(0);

  readonly selectedCategory = signal('All');
  readonly searchText = signal('');
  readonly activeProductStart = signal(0);
  readonly upcomingProductStart = signal(0);
  readonly softwareCategoryOptions = signal<string[]>([]);
  readonly softwareProducts = signal<Product[]>([]);
  readonly comboOffers = signal<ComboOffer[]>([]);
  readonly softwareProductById = computed(() => new Map(this.softwareProducts().map((product) => [product.productId, product])));

  constructor(
    readonly apps: SoftwareAppsService,
    private readonly api: ApiService,
    private readonly cart: CartService,
    private readonly toast: ToastService,
    private readonly wishlist: WishlistService,
    private readonly auth: AuthService,
    private readonly router: Router
  ) {}

  readonly categories = computed(() => {
    return ['All', ...this.softwareCategoryOptions()];
  });

  ngOnInit(): void {
    this.offerClock = setInterval(() => {
      this.now.set(Date.now());
      if (this.releaseIndex() >= this.releaseSlides().length) this.releaseIndex.set(0);
    }, 1000);
    this.releaseClock = setInterval(() => this.moveRelease(1, false), 6000);
    this.api.getProducts(false, undefined, undefined, undefined, true).subscribe({
      next: (items) => {
        const softwareOnly = (items ?? []).filter((product) => product.isApp === true);
        this.softwareProducts.set(softwareOnly);
        const options = [...new Set(
          softwareOnly
            .map((product) => (product.productCategoryName || '').trim())
            .filter((name) => !!name)
        )].sort((a, b) => a.localeCompare(b));
        this.softwareCategoryOptions.set(options);
      },
      error: () => {
        this.softwareProducts.set([]);
        this.softwareCategoryOptions.set([]);
      }
    });

    this.api.getProductCategories(true).subscribe({
      next: (items) => {
        if (this.softwareCategoryOptions().length > 0) {
          return;
        }
        const options = [...new Set((items ?? [])
          .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'software')
          .map((category) => category.title.trim())
          .filter((title) => !!title))]
          .sort((a, b) => a.localeCompare(b));
        this.softwareCategoryOptions.set(options);
      },
      error: () => this.softwareCategoryOptions.set([])
    });

    this.api.getComboOffers().subscribe({
      next: offers => this.comboOffers.set(offers ?? []),
      error: () => this.comboOffers.set([])
    });
  }

  readonly visibleApps = computed(() => {
    const allowedIds = new Set(this.softwareProducts().map((p) => p.productId));
    if (allowedIds.size === 0) {
      return this.apps.apps();
    }
    return this.apps.apps().filter((app) => allowedIds.has(app.softwareAppId));
  });

  readonly releaseSlides = computed<ReleaseSlide[]>(() => {
    const productById = this.softwareProductById();
    const appById = new Map(this.visibleApps().map(app => [app.softwareAppId, app]));
    const softwareOffers: ReleaseSlide[] = this.softwareProducts()
      .filter(product => this.hasVisibleOffer(product))
      .map(product => ({ key: `offer-${product.productId}`, kind: 'offer',
        app: appById.get(product.productId) ?? this.releaseAppFromProduct(product), product }));
    const combos: ReleaseSlide[] = this.comboOffers()
      .filter(offer => offer.isActive && new Date(offer.offerStartUtc).getTime() <= this.now() &&
        this.now() < new Date(offer.offerEndUtc).getTime())
      .map(offer => ({
      key: `combo-${offer.id}`, kind: 'combo', offer,
      app: appById.get(offer.softwareProductId), product: productById.get(offer.softwareProductId)
      }));
    return [...softwareOffers, ...combos];
  });

  normalPrice(product: Product): number {
    return Number(product.productPlans.find((plan) => plan.planType === 'Individual' && plan.durationInMonths > 0)?.price ?? product.price);
  }

  hasVisibleOffer(product: Product): boolean {
    const end = new Date(product.offerEndUtc || '').getTime();
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && item.durationInMonths > 0);
    return product.isAdvertisement && plan?.offerPrice != null && Number.isFinite(end) && this.now() < end;
  }

  advertisedPrice(product: Product): number {
    const plan = product.productPlans.find((item) => item.planType === 'Individual' && item.durationInMonths > 0);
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

  readonly filtered = computed(() => {
    const query = this.searchText().trim().toLowerCase();
    const cat = this.selectedCategory();
    return this.visibleApps().filter((app) => {
      const productCategory = (this.softwareProductById().get(app.softwareAppId)?.productCategoryName || '').trim();
      const catMatch = cat === 'All' || app.category === cat || productCategory === cat;
      const text = `${app.name} ${app.subtitle} ${app.description}`.toLowerCase();
      const qMatch = !query || text.includes(query);
      return catMatch && qMatch;
    });
  });

  readonly activeProducts = computed(() => this.filtered().filter((app) => !this.isUpcomingProduct(app)));
  readonly upcomingProducts = computed(() => this.filtered().filter((app) => this.isUpcomingProduct(app)));
  readonly activeProductRow = computed(() => this.rowWindow(this.activeProducts(), this.activeProductStart()));
  readonly upcomingProductRow = computed(() => this.rowWindow(this.upcomingProducts(), this.upcomingProductStart()));

  setCategory(value: string): void {
    this.selectedCategory.set(value || 'All');
    this.resetProductRows();
  }

  setSearch(value: string): void {
    this.searchText.set(value);
    this.resetProductRows();
  }

  reset(): void {
    this.selectedCategory.set('All');
    this.searchText.set('');
    this.resetProductRows();
  }

  addToCart(app: SoftwareApp): void {
    const product = this.softwareProductById().get(app.softwareAppId);
    this.cart.addItem(
      {
        productId: app.softwareAppId,
        isSoftware: true,
        name: app.name,
        price: Number(product?.price ?? app.price),
        shippingPrice: 0,
        discountPrice: 0,
        gstTax: 0
      },
      1
    );
    this.toast.show(`${app.name} added to cart.`);
    void this.router.navigateByUrl('/cart');
  }

  openSoftwareDetails(app: SoftwareApp): void {
    void this.router.navigate(['/products', app.softwareAppId], {
      queryParams: { from: 'software' }
    });
  }

  appLogoSrc(app: SoftwareApp): string {
    const product = this.softwareProductById().get(app.softwareAppId);
    return productLogoImageSrc(product, this.placeholderImage);
  }

  ngOnDestroy(): void {
    if (this.offerClock) clearInterval(this.offerClock);
    if (this.releaseClock) clearInterval(this.releaseClock);
  }

  onSoftwareCardKeydown(event: KeyboardEvent, app: SoftwareApp): void {
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) {
      return;
    }
    event.preventDefault();
    this.openSoftwareDetails(app);
  }

  isInWishlist(productId: number): boolean {
    return this.wishlist.items().some((item) => item.productId === productId);
  }

  toggleWishlist(event: Event, app: SoftwareApp): void {
    event.stopPropagation();
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login to add items to wishlist.');
      void this.router.navigateByUrl('/login');
      return;
    }

    if (this.isInWishlist(app.softwareAppId)) {
      this.wishlist.remove(app.softwareAppId);
      this.toast.show('Removed from wishlist.');
      return;
    }

    const product = this.softwareProductById().get(app.softwareAppId);
    if (product) {
      this.wishlist.addItem(product);
    } else {
      this.wishlist.addItems([{
        productId: app.softwareAppId,
        title: app.name,
        price: Number(app.price) || 0,
        imageUrl: this.appLogoSrc(app)
      }]);
    }
    this.toast.show(`${app.name} saved to wishlist.`);
  }

  moveRelease(direction: -1 | 1, restart = true): void {
    const count = this.releaseSlides().length;
    if (count < 2) return;
    this.releaseIndex.set((this.releaseIndex() + direction + count) % count);
    if (restart) this.restartReleaseClock();
  }

  goToRelease(index: number): void {
    const count = this.releaseSlides().length;
    if (index < 0 || index >= count) return;
    this.releaseIndex.set(index);
    this.restartReleaseClock();
  }

  comboRegularPrice(offer: ComboOffer): number {
    return Number(offer.hardwarePrice) + Number(offer.softwarePrice);
  }

  comboSoftwareProductCount(offer: ComboOffer): number {
    return new Set((offer.softwareItems?.length ? offer.softwareItems.map(item => item.productId) : [offer.softwareProductId])).size;
  }

  comboPlanCount(offer: ComboOffer): number { return offer.softwareItems?.length || 1; }

  comboPrice(offer: ComboOffer): number {
    return this.comboRegularPrice(offer) * (1 - Number(offer.discountPercent || 0) / 100);
  }

  comboTimeRemaining(offer: ComboOffer): string {
    return this.durationUntil(new Date(offer.offerEndUtc).getTime());
  }

  comboHardwareLogo(offer: ComboOffer): string {
    return toImageDataUrl(offer.hardwareLogoFileNameBase64, this.placeholderImage);
  }

  openComboDetails(offer: ComboOffer): void {
    void this.router.navigate(['/combo-offers', offer.id], { queryParams: { from: 'software' } });
  }

  isComboInWishlist(offerId: number): boolean {
    return this.wishlist.items().some(item => item.comboOfferId === offerId);
  }

  toggleComboWishlist(event: Event, offer: ComboOffer): void {
    event.stopPropagation();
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

  canMoveProductRow(section: 'active' | 'upcoming', direction: -1 | 1): boolean {
    const items = section === 'active' ? this.activeProducts() : this.upcomingProducts();
    const start = section === 'active' ? this.activeProductStart() : this.upcomingProductStart();
    const next = start + (direction * this.productRowSize);
    return next >= 0 && next < items.length;
  }

  moveProductRow(section: 'active' | 'upcoming', direction: -1 | 1): void {
    const items = section === 'active' ? this.activeProducts() : this.upcomingProducts();
    const current = section === 'active' ? this.activeProductStart() : this.upcomingProductStart();
    const maxStart = Math.max(0, Math.floor((items.length - 1) / this.productRowSize) * this.productRowSize);
    const next = Math.min(maxStart, Math.max(0, current + (direction * this.productRowSize)));
    if (section === 'active') {
      this.activeProductStart.set(next);
      return;
    }
    this.upcomingProductStart.set(next);
  }

  private isUpcomingProduct(app: SoftwareApp): boolean {
    return this.softwareProductById().get(app.softwareAppId)?.isUpcoming === true;
  }

  private rowWindow(items: SoftwareApp[], start: number): SoftwareApp[] {
    const clampedStart = Math.min(Math.max(0, start), Math.max(0, items.length - 1));
    return items.slice(clampedStart, clampedStart + this.productRowSize);
  }

  private resetProductRows(): void {
    this.activeProductStart.set(0);
    this.upcomingProductStart.set(0);
  }

  private releaseAppFromProduct(product: Product): SoftwareApp {
    return {
      softwareAppId: product.productId,
      code: `APP-${product.productId}`,
      name: product.title,
      subtitle: product.shortDescription || product.productCategoryName,
      description: product.productDescription || product.whatisit || '',
      category: product.productCategoryName,
      price: Number(product.price),
      isNewRelease: true,
      isInstalled: false
    };
  }

  private restartReleaseClock(): void {
    if (this.releaseClock) clearInterval(this.releaseClock);
    this.releaseClock = setInterval(() => this.moveRelease(1, false), 6000);
  }
}
