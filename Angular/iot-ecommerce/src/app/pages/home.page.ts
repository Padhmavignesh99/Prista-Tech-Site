import { CurrencyPipe } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, QueryList, ViewChild, ViewChildren, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { HomeCarouselSlide, NewsItem, Product, ProductCategory } from '../core/models';
import { toImageDataUrl } from '../core/image-data-url';
import { ComboOfferBannerComponent } from '../shared/combo-offer-banner.component';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [CurrencyPipe, ComboOfferBannerComponent],
  template: `
    <section class="ai-video-hero" aria-label="Featured products and software">
      @if (currentHeroSlide(); as slide) {
        <article
          class="ai-video-frame carousel-frame"
          [class.dragging]="heroDragging()"
          role="link"
          tabindex="0"
          [attr.aria-label]="slide.title + '. Open ' + slide.productTitle"
          (click)="onHeroClick($event, slide)"
          (keydown)="onHeroKeydown($event, slide)"
          (mouseenter)="pauseHero()"
          (mouseleave)="onHeroMouseLeave()"
          (pointerdown)="onHeroPointerDown($event)"
          (pointermove)="onHeroPointerMove($event)"
          (pointerup)="onHeroPointerUp($event)"
          (pointercancel)="onHeroPointerCancel($event)">
          <div class="hero-slide-content" [style.transform]="'translateX(' + heroDragOffsetX() + 'px)'">
            @if (isHeroVideo(slide)) {
              <video
                #aiHeroVideo
                [src]="slide.mediaUrl"
                autoplay
                muted
                playsinline
                preload="auto"
                controlsList="nofullscreen nodownload noplaybackrate noremoteplayback"
                disablePictureInPicture
                draggable="false"
                (loadedmetadata)="tryPlayHeroVideo()"
                (ended)="nextHero()"></video>
            } @else {
              <img [src]="slide.mediaUrl" [alt]="slide.title" draggable="false" />
            }
            <div class="ai-video-overlay">
              <div class="hero-copy">
                <span>{{ slide.isSoftware ? 'Featured software' : 'Featured product' }}</span>
                <h1>{{ slide.title }}</h1>
                @if (slide.subtitle) { <p>{{ slide.subtitle }}</p> }
                <button type="button" (click)="openHeroSlide(slide); $event.stopPropagation()">{{ slide.buttonLabel }}</button>
              </div>
            </div>
          </div>
          @if (homeCarouselSlides().length > 1) {
            <div class="hero-status" (click)="$event.stopPropagation()">
              <div class="hero-timer" role="timer" aria-live="off" [attr.aria-label]="heroTimerAriaLabel()">
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <circle class="hero-timer-track" cx="32" cy="32" r="26"></circle>
                  <circle
                    class="hero-timer-progress"
                    cx="32"
                    cy="32"
                    r="26"
                    stroke-dasharray="163.36"
                    [attr.stroke-dashoffset]="heroTimerDashOffset()"></circle>
                </svg>
              </div>
              <div class="hero-dots" aria-label="Carousel slides">
                @for (item of homeCarouselSlides(); track item.homeCarouselSlideId; let index = $index) {
                  <button type="button" [class.active]="index === activeHeroIndex()" (click)="goToHero(index)" [attr.aria-label]="'Show slide ' + (index + 1)"></button>
                }
              </div>
            </div>
          }
        </article>
      } @else {
        <div class="ai-video-frame fallback-hero">
          <video #aiHeroVideo autoplay muted loop playsinline preload="auto" controlsList="nofullscreen nodownload noplaybackrate noremoteplayback" disablePictureInPicture (loadedmetadata)="tryPlayHeroVideo()">
            <source src="/home-page-video.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
          <div class="ai-video-overlay"><div class="hero-copy"><h1>We convert your products into smart products using the IOT platform</h1><button type="button" (click)="openAllProductCategories()">Discover more</button></div></div>
        </div>
      }
    </section>

    @if (homeCategories().length > 0) {
      <section class="category-carousel product-category-carousel">
        <div class="category-carousel-head">
          <h3>Product categories</h3>
          <button type="button" class="view-all-btn" (click)="openAllProductCategories()">
            <span aria-hidden="true">←</span>
            <span>View All</span>
          </button>
        </div>
        <div class="category-viewport" #categoryViewport>
          <div
            class="category-track"
            #categoryTrack
            [style.transform]="categoryTranslate()">
            @for (category of homeCategories(); track category.productCategoryId) {
              <article
                class="category-tile"
                role="link"
                tabindex="0"
                (click)="openCategory(category.productCategoryId)"
                (keydown.enter)="openCategory(category.productCategoryId)"
                (keydown.space)="openCategory(category.productCategoryId); $event.preventDefault()">
                <img [src]="categoryImageSrc(category)" [alt]="category.title" loading="lazy" (load)="updateCategoryScrollBounds()" />
                <div class="category-tile-label">{{ category.title }}</div>
              </article>
            }
          </div>
        </div>
      </section>
    }
    @if (softwareHomeCategories().length > 0) {
      <section class="category-carousel software-category-carousel">
        <div class="category-carousel-head">
          <h3>Software categories</h3>
          <button type="button" class="view-all-btn" (click)="openAllSoftwareCategories()">
            <span aria-hidden="true">←</span>
            <span>View All</span>
          </button>
        </div>
        <div class="category-viewport">
          <div class="category-track">
            @for (category of softwareHomeCategories(); track category.productCategoryId) {
              <article
                class="category-tile"
                role="link"
                tabindex="0"
                (click)="openCategory(category.productCategoryId)"
                (keydown.enter)="openCategory(category.productCategoryId)"
                (keydown.space)="openCategory(category.productCategoryId); $event.preventDefault()">
                <img [src]="categoryImageSrc(category)" [alt]="category.title" loading="lazy" />
                <div class="category-tile-label">{{ category.title }}</div>
              </article>
            }
          </div>
        </div>
      </section>
    }
    <div class="home-content">
      <section class="tech-render special-offers-section">
        @if (hasComboOffers()) { <p class="banner-label">special offer</p> }
        <app-combo-offer-banner returnFrom="home" (visibleChange)="hasComboOffers.set($event)" />
        @if (smallBannerProduct(); as smallBanner) {
          <figure
            class="small-banner-card"
            role="link"
            tabindex="0"
            (click)="openAdProduct(smallBanner.productId)"
            (keydown.enter)="openAdProduct(smallBanner.productId)"
            (keydown.space)="openAdProduct(smallBanner.productId); $event.preventDefault()">
            <img
              #scrollBanner
              class="scroll-banner"
              [src]="adImageSrcFor(smallBanner, true)"
              [alt]="smallBanner.title"
              loading="lazy" />
            <figcaption>
              <strong>{{ smallBanner.title }}</strong>
              <span class="price-row">
                @if (strikePriceFor(smallBanner); as strike) {
                  <span class="strike">{{ strike | currency: 'INR' }}</span>
                }
                <span class="special">{{ offerPriceFor(smallBanner) | currency: 'INR' }}</span>
              </span>
              <span class="sub-label">Product</span>
            </figcaption>
          </figure>
        }
      </section>

      @if (adProducts().length > 0) {
        <section class="ad-banner">
          <p class="banner-label">Product offer</p>
          <div class="ad-slider">
            <div
              class="ad-row"
              [style.transform]="'translateX(' + adDragOffsetX() + 'px)'"
              [class.dragging]="adDragging()"
              (pointerdown)="onAdPointerDown($event)"
              (pointermove)="onAdPointerMove($event)"
              (pointerup)="onAdPointerUp($event)"
              (pointerleave)="onAdPointerLeave($event)"
              (pointercancel)="onAdPointerCancel($event)">
              @for (ad of visibleAdProducts(); track ad.productId; let i = $index) {
                <article
                  class="ad-card"
                  role="link"
                  tabindex="0"
                  (click)="onAdCardClick($event, ad.productId)"
                  (keydown.enter)="openAdProduct(ad.productId)"
                  (keydown.space)="openAdProduct(ad.productId); $event.preventDefault()"
                  [attr.aria-label]="'Advertisement ' + (i + 1)">
                  <div class="ad-card-box">
                    <img #scrollBanner class="scroll-banner" [src]="adImageSrcFor(ad)" [alt]="ad.title" loading="lazy" draggable="false" />
                  <div class="ad-card-content">
                    <h3>{{ ad.title }}</h3>
                    <p>Product</p>
                    <div class="ad-card-foot">
                      <div class="price-stack">
                        @if (strikePriceFor(ad); as strike) {
                          <span class="strike">{{ strike | currency: 'INR' }}</span>
                        }
                        <strong class="special">{{ offerPriceFor(ad) | currency: 'INR' }}</strong>
                      </div>
                      <button type="button" class="view-btn" (click)="onViewProductClick($event, ad.productId)">
                        View Product
                      </button>
                    </div>
                  </div>
                  </div>
                </article>
              }
            </div>
            <button type="button" class="ad-nav prev" (click)="prevAd()" aria-label="Previous banner"><span class="material-symbols-outlined" aria-hidden="true">chevron_left</span></button>
            <button type="button" class="ad-nav next" (click)="nextAd()" aria-label="Next banner"><span class="material-symbols-outlined" aria-hidden="true">chevron_right</span></button>
          </div>
          <div class="ad-dots">
            @for (item of adProducts(); track item.productId; let i = $index) {
              <button
                type="button"
                class="ad-dot"
                [class.active]="i === activeAdIndex()"
                (click)="goToAd(i)"
                [attr.aria-label]="'Show advertisement ' + (i + 1)"></button>
            }
          </div>
        </section>
      }

      <section id="home-news" class="news-slider">
        <div class="news-head">
          <h3>AI and Technology World News</h3>
          <p>Auto-refreshing headlines in slider view.</p>
        </div>

        @if (currentNews(); as item) {
          <div
            class="news-track"
            [style.transform]="'translateX(' + newsDragOffsetX() + 'px)'"
            [class.dragging]="newsDragging()">
            <article
              class="news-card"
              (pointerdown)="onNewsPointerDown($event)"
              (pointermove)="onNewsPointerMove($event)"
              (pointerup)="onNewsPointerUp($event)"
              (pointercancel)="onNewsPointerCancel($event)"
              (click)="onNewsCardClick($event, item.url)">
              <img class="news-image" [src]="currentNewsImage()" [alt]="item.title" loading="lazy" draggable="false" />
              <div class="news-content">
                <p class="news-source">{{ item.source }} | {{ formatNewsDate(item.publishedAtUtc) }}</p>
                <h4>{{ item.title }}</h4>
                @if (item.summary) { <p class="news-summary">{{ item.summary }}</p> }
                <a class="news-link" [href]="item.url" target="_blank" rel="noopener noreferrer">Read full news</a>
              </div>
            </article>
          </div>
        } @else {
          <p class="news-empty">{{ newsMessage() || 'Loading latest AI and technology news...' }}</p>
        }
      </section>
    </div>
  `,
  styles: `
    .ai-video-hero {
      margin: calc(-1 * (var(--header-offset, 0rem) + var(--header-height, 0rem))) calc(50% - 50vw) 1rem;
      width: 100vw;
      border: none;
      border-radius: 0;
      padding: 0;
      background: transparent;
      height: 100vh;
      height: 100svh;
      min-height: 420px;
    }
    .ai-video-frame {
      position: relative;
      border-radius: 0;
      overflow: hidden;
      border: 0;
      box-shadow: none;
      background: #09141a;
      width: 100%;
      height: 100%;
    }
    .ai-video-frame video,
    .ai-video-frame img {
      width: 100%;
      height: 100%;
      min-height: 420px;
      display: block;
      object-fit: cover;
    }
    .carousel-frame {
      cursor: grab;
      touch-action: pan-y;
      user-select: none;
    }
    .carousel-frame.dragging { cursor: grabbing; }
    .carousel-frame:focus-visible { outline: 3px solid #4de2f0; outline-offset: -3px; }
    .hero-slide-content {
      position: absolute;
      inset: 0;
      transition: transform .28s cubic-bezier(.22, .61, .36, 1);
      will-change: transform;
    }
    .carousel-frame.dragging .hero-slide-content { transition: none; }
    .home-content {
      padding: clamp(0.85rem, 2.4vw, 1.25rem);
    }
    .category-carousel {
      margin: 1.1rem 1rem 1.2rem;
    }
    .category-carousel-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      margin-bottom: .75rem;
    }
    .category-carousel-head h3 {
      margin: 0;
      font-size: clamp(1.4rem, 2.5vw, 2rem);
      color: #1b2b34;
    }
    .category-viewport {
      overflow: hidden;
      padding-bottom: .2rem;
    }
    .category-track {
      display: flex;
      gap: 1.1rem;
      transition: transform .18s ease-out;
      will-change: transform;
    }
    .category-tile {
      position: relative;
      width: 280px;
      min-width: 280px;
      border-radius: 1.2rem;
      overflow: hidden;
      background: #ffffff;
      box-shadow: 0 18px 30px rgba(15, 23, 42, 0.16);
      cursor: pointer;
      display: grid;
      align-items: stretch;
    }
    .category-tile img {
      width: 100%;
      height: 220px;
      object-fit: cover;
      display: block;
    }
    .category-tile-label {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 1.1rem 1.1rem 1.3rem;
      color: #fff;
      font-weight: 700;
      font-size: 1.1rem;
      text-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
      background: linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.55) 100%);
    }
    .category-tile:focus-visible {
      outline: 2px solid #ff0000;
      outline-offset: 3px;
    }
    .view-all-btn {
      display: inline-flex;
      align-items: center;
      gap: .45rem;
      border: 1px solid #0d7288;
      background: #fff;
      color: #0d7288;
      font-weight: 700;
      border-radius: .7rem;
      padding: .5rem .95rem;
      cursor: pointer;
    }
    .view-all-btn:hover {
      background: #0d7288;
      color: #fff;
    }
    @media (max-width: 900px) {
      .category-tile {
        width: 220px;
        min-width: 220px;
      }
      .category-tile img {
        height: 180px;
      }
    }
    .ai-video-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      padding: clamp(.8rem, 2.2vw, 2rem);
      pointer-events: none;
      background: linear-gradient(270deg, rgba(4, 16, 24, .62) 0%, rgba(4, 16, 24, .22) 52%, rgba(4, 16, 24, 0) 100%);
    }
    .hero-copy {
      width:min(760px, 54%);
      display:flex;
      flex-direction:column;
      align-items:flex-end;
      text-align:right;
      color:#fff;
    }
    .hero-copy > span { margin-bottom:.55rem; padding:.35rem .62rem; border:1px solid rgba(255,255,255,.48); border-radius:999px; background:rgba(8,28,36,.42); text-transform:uppercase; letter-spacing:.1em; font-size:.74rem; font-weight:800; }
    .hero-copy h1 {
      margin: 0;
      color: #ffffff;
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: .01em;
      font-size: clamp(2rem, 4.6vw, 4.8rem);
      text-shadow: 0 4px 18px rgba(0, 0, 0, .5);
    }
    .hero-copy p { margin:.8rem 0 0; max-width:54ch; color:rgba(255,255,255,.9); font-size:clamp(.95rem,1.4vw,1.2rem); line-height:1.55; text-shadow:0 3px 12px rgba(0,0,0,.55); }
    .hero-copy button { margin-top:1.1rem; border:1px solid rgba(255,255,255,.8); border-radius:999px; padding:.72rem 1.15rem; background:#fff; color:#113946; font-weight:800; cursor:pointer; pointer-events:auto; }
    .hero-status { position:absolute; z-index:3; left:50%; bottom:1.1rem; transform:translateX(-50%); display:flex; align-items:center; gap:.65rem; padding:.36rem .6rem .36rem .36rem; border:1px solid rgba(255,255,255,.22); border-radius:999px; background:rgba(4,18,24,.52); backdrop-filter:blur(8px); }
    .hero-timer { position:relative; width:46px; height:46px; flex:0 0 46px; display:grid; place-items:center; color:#fff; }
    .hero-timer svg { position:absolute; inset:0; width:100%; height:100%; transform:rotate(-90deg); overflow:visible; }
    .hero-timer circle { fill:none; stroke-width:4; }
    .hero-timer-track { stroke:rgba(255,255,255,.24); }
    .hero-timer-progress { stroke:#46d9e8; stroke-linecap:round; transition:stroke-dashoffset .12s linear; filter:drop-shadow(0 0 3px rgba(70,217,232,.55)); }
    .hero-dots { display:flex; align-items:center; gap:.45rem; }
    .hero-dots button { width:9px; height:9px; padding:0; border:0; border-radius:999px; background:rgba(255,255,255,.55); cursor:pointer; transition:width .2s ease,background .2s ease; }
    .hero-dots button.active { width:28px; background:#fff; }
    .hero-dots button:focus-visible { outline:2px solid #46d9e8; outline-offset:3px; }
    .scroll-banner {
      opacity: 0;
      transform: translateX(-36px) scale(.98);
      filter: saturate(.9);
      transition: opacity .7s ease-in-out, transform .7s ease-in-out, filter .7s ease-in-out;
      will-change: opacity, transform;
    }
    .scroll-banner.in-view {
      opacity: 1;
      transform: translateX(0) scale(1);
      filter: saturate(1);
    }
    .news-slider { margin-top: 1.1rem; padding: 0.8rem 1rem 1rem; border-top: 1px solid rgba(96, 126, 151, 0.28); }
    .ad-banner { margin: .35rem 1rem 1rem; width: auto; }
    .banner-label {
      margin: 0 0 .45rem;
      color: #0d7288;
      font-size: .78rem;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .price-row { display: flex; align-items: baseline; gap: .5rem; flex-wrap: wrap; color: #0b3946; }
    .strike { text-decoration: line-through; color: #7c98a4; font-weight: 600; }
    .special { color: #0d7288; font-weight: 800; }
    .ad-slider { position: relative; overflow: hidden; border-radius: 1rem; }
    .ad-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .6rem; transition: transform .22s ease; }
    .ad-row { touch-action: pan-y; cursor: grab; user-select: none; }
    .ad-row.dragging { transition: none; }
    .ad-card {
      display: grid;
      text-decoration: none;
      color: inherit;
      border-radius: .95rem;
      padding: .45rem;
      background: transparent;
      transition: transform .15s ease;
      cursor: pointer;
      align-items: center;
      justify-items: center;
    }
    .ad-card:focus-visible { outline: 2px solid #0d7288; outline-offset: 2px; }
    .ad-card:hover { transform: translateY(-2px); }
    .ad-card-box {
      width: 100%;
      border: 1px solid rgba(96, 126, 151, 0.24);
      border-radius: .95rem;
      padding: .55rem;
      background: rgba(255, 255, 255, .68);
      box-shadow: 0 10px 24px rgba(18, 70, 90, .1);
      display: grid;
      gap: .48rem;
    }
    .ad-card img {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: .6rem;
      border: 1px solid rgba(255, 255, 255, .75);
    }
    .ad-card-content { display: grid; gap: .28rem; }
    .ad-card h3 {
      margin: 0;
      color: #10303a;
      font-size: 1rem;
      line-height: 1.3;
      text-align: left;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .ad-card-content p {
      margin: 0;
      color: #3a5c69;
      font-size: .86rem;
    }
    .ad-card-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: .45rem;
      color: #10303a;
      font-size: .9rem;
      font-weight: 700;
    }
    .price-stack { display: flex; align-items: baseline; gap: .35rem; }
    .ad-card-foot span {
      color: #0d7288;
      font-size: .86rem;
    }
    .view-btn {
      border: none;
      background: transparent;
      color: #0d7288;
      font-size: .96rem;
      font-weight: 700;
      cursor: pointer;
      padding: 0;
    }
    .view-btn:hover { text-decoration: underline; }
    .ad-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      width: 34px;
      height: 34px;
      border-radius: 999px;
      border: 1px solid #9ebfcb;
      background: rgba(255, 255, 255, .9);
      color: #0d7288;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      z-index: 2;
    }
    .ad-nav.prev { left: .45rem; }
    .ad-nav.next { right: .45rem; }
    .ad-dots { margin-top: .55rem; display: flex; justify-content: center; gap: .38rem; }
    .ad-dot {
      width: .58rem;
      height: .58rem;
      border-radius: 999px;
      border: 1px solid #95b6c4;
      background: #d5e7ee;
      cursor: pointer;
      padding: 0;
    }
    .ad-dot.active { background: #0d7288; border-color: #0d7288; }
    .tech-render { margin: .25rem 1rem 1rem; }
    .tech-render figure {
      margin: 0;
      border: 1px solid rgba(96, 126, 151, 0.24);
      border-radius: .95rem;
      padding: .7rem;
      background: rgba(255, 255, 255, .4);
    }
    .small-banner-card {
      cursor: pointer;
      transition: transform .15s ease;
    }
    .small-banner-card:hover {
      transform: translateY(-2px);
    }
    .small-banner-card:focus-visible {
      outline: 2px solid #0d7288;
      outline-offset: 2px;
    }
    .tech-render img {
      width: 100%;
      max-height: 300px;
      object-fit: cover;
      border-radius: .75rem;
      border: 1px solid rgba(255, 255, 255, .75);
      display: block;
    }
    .tech-render figcaption {
      margin-top: .55rem;
      color: #214654;
      font-size: .9rem;
      line-height: 1.45;
      font-weight: 600;
      display: grid;
      gap: .2rem;
    }
    .tech-render figcaption span {
      font-size: .82rem;
      font-weight: 500;
      color: #3c606f;
    }
    .news-head h3 { margin: 0; color: #12313b; }
    .news-head p { margin: .35rem 0 .8rem; color: #3f616e; font-size: .92rem; }
    .news-track { display: grid; grid-template-columns: 1fr; transition: transform .18s ease; }
    .news-track.dragging { transition: none; }
    .news-card { border: 1px solid rgba(96, 126, 151, 0.24); border-radius: .85rem; padding: .75rem; background: rgba(255, 255, 255, .4); min-height: 120px; display: grid; grid-template-columns: minmax(180px, 260px) 1fr; gap: .9rem; align-items: center; }
    .news-card { touch-action: pan-y; cursor: grab; user-select: none; }
    .news-image { width: 100%; aspect-ratio: 16/10; object-fit: cover; border-radius: .7rem; border: 1px solid rgba(255, 255, 255, .7); }
    .news-content { min-width: 0; }
    .news-source { margin: 0; font-size: .82rem; font-weight: 700; color: #335767; }
    .news-card h4 { margin: .42rem 0 .4rem; color: #10303a; line-height: 1.42; }
    .news-summary { margin: 0 0 .7rem; color: #49616c; font-size: .9rem; line-height: 1.45; }
    .news-link { text-decoration: none; font-weight: 700; color: #027a91; }
    .news-empty { margin: 0; color: #35515e; font-weight: 600; }
    @media (max-width: 980px) {
      .ai-video-hero {
        margin: 0 0 .7rem;
      }
      .ad-banner { margin: .2rem .5rem .8rem; width: auto; }
      .tech-render { margin: .2rem .5rem .8rem; }
      .ad-row { grid-template-columns: 1fr; }
      .ad-card-box { width: 100%; }
      .ad-card img { aspect-ratio: 4 / 3; }
      .news-track { grid-template-columns: 1fr; }
      .news-card { grid-template-columns: 1fr; }
      .hero-copy { width:min(680px, 72%); }
      .hero-copy h1 { font-size:clamp(2rem,6vw,3.7rem); }
    }
    @media (max-width: 767px) {
      :host { display: block; background: #fff; }
      .ai-video-hero {
        width: 100vw;
        height: min(70svh, 620px);
        min-height: 430px;
        margin: 0 calc(50% - 50vw);
        border-bottom: 5px solid #0f7780;
      }
      .ai-video-frame video,
      .ai-video-frame img { min-height: 430px; }
      .ai-video-overlay {
        align-items: flex-end;
        justify-content: center;
        align-content: center;
        flex-direction: column;
        gap: 1.35rem;
        padding: 4.5rem 1rem 1.5rem;
        background: linear-gradient(90deg, rgba(3,12,17,.76), rgba(3,12,17,.36) 72%, rgba(3,12,17,.2));
        pointer-events: none;
      }
      .hero-copy {
        width: 100%;
        align-items:flex-start;
        text-align:left;
      }
      .hero-copy h1 { font-size:clamp(1.9rem,9vw,3rem); line-height:1.02; }
      .hero-copy p { max-width:36ch; font-size:.92rem; }
      .hero-copy button {
        display: inline-flex;
        align-self: flex-start;
        min-width: 128px;
        min-height: 44px;
        margin-left: 0;
        border: 0;
        border-radius: 999px;
        background: #d90000;
        color: #fff;
        padding: 0 1rem;
        align-items: center;
        justify-content: center;
        text-transform: uppercase;
        font-size: .68rem;
        font-weight: 800;
        letter-spacing: .04em;
        cursor: pointer;
      }
      .hero-status { right:.85rem; left:auto; bottom:.85rem; transform:none; gap:.45rem; padding:.3rem .48rem .3rem .3rem; }
      .hero-timer { width:42px; height:42px; flex-basis:42px; }
      .hero-timer circle { stroke-width:4; }
      .category-carousel {
        margin: 0;
        padding: 1.75rem .75rem 1.25rem;
        background: #fff;
      }
      .software-category-carousel { padding-top: 1.2rem; }
      .category-carousel-head {
        align-items: center;
        margin-bottom: .8rem;
      }
      .category-carousel-head h3 {
        font-size: 1rem;
        font-weight: 600;
      }
      .view-all-btn {
        border: 0;
        background: transparent;
        color: #333;
        padding: .25rem 0;
        font-size: .68rem;
        font-weight: 500;
      }
      .view-all-btn span:first-child { display: none; }
      .view-all-btn span:last-child::after { content: "  →"; }
      .category-viewport { overflow: visible; padding: 0; }
      .category-track {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: .65rem;
        transform: none !important;
      }
      .category-tile {
        width: auto;
        min-width: 0;
        aspect-ratio: .76;
        border-radius: 6px;
        box-shadow: 0 5px 11px rgba(15,23,42,.2);
      }
      .category-tile img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .category-tile-label {
        padding: 2.2rem .55rem .55rem;
        font-size: .75rem;
        line-height: 1.15;
      }
      .product-category-carousel .category-tile:nth-child(n+5),
      .software-category-carousel .category-tile:nth-child(n+4) { display: none; }
      .home-content { padding: 0; }
      .ad-banner { display: none; }
      .tech-render { display:block; margin:1rem .5rem; }
      .special-offers-section .small-banner-card { display:none; }
      .news-slider {
        margin: 1rem 0 0;
        padding: 2rem .75rem 2.25rem;
        border: 0;
        background: #f1f3f5;
      }
      .news-head h3 { font-size: 1rem; font-weight: 600; }
      .news-head p {
        margin: .25rem 0 1rem;
        text-transform: uppercase;
        letter-spacing: .1em;
        font-size: .52rem;
      }
      .news-card {
        padding: 0;
        border: 1px solid #efb8b8;
        border-radius: 7px;
        background: #fff;
        box-shadow: 0 5px 14px rgba(15,23,42,.08);
        overflow: hidden;
        grid-template-columns: 1fr;
        gap: 0;
      }
      .news-image {
        border: 0;
        border-radius: 0;
        aspect-ratio: 16/9;
      }
      .news-content { padding: 1rem; }
      .news-source {
        color: #d60000;
        text-transform: uppercase;
        letter-spacing: .09em;
        font-size: .53rem;
      }
      .news-card h4 {
        margin: .65rem 0 .9rem;
        font-size: .9rem;
        line-height: 1.35;
      }
      .news-link {
        color: #075ec8;
        font-size: .66rem;
      }
      .news-link::after { content: "  ↗"; }
    }
  `
})
export class HomePageComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('aiHeroVideo') private readonly aiHeroVideo?: ElementRef<HTMLVideoElement>;
  @ViewChildren('scrollBanner') private readonly scrollBanners!: QueryList<ElementRef<HTMLElement>>;
  @ViewChild('categoryViewport') private readonly categoryViewport?: ElementRef<HTMLElement>;
  @ViewChild('categoryTrack') private readonly categoryTrack?: ElementRef<HTMLElement>;

  readonly news = signal<NewsItem[]>([]);
  private readonly defaultHomeVideoSlide: HomeCarouselSlide = {
    homeCarouselSlideId: 0,
    title: 'We convert your products into smart products using the IOT platform',
    subtitle: 'Build connected, intelligent products with PristaTech.',
    buttonLabel: 'Discover more',
    mediaFileName: 'home-page-video.mp4',
    mediaContentType: 'video/mp4',
    mediaUrl: '/home-page-video.mp4',
    productId: 0,
    productTitle: 'Product categories',
    isSoftware: false,
    sortOrder: 0,
    isActive: true,
    displayDurationValue: 60,
    displayDurationUnit: 'seconds',
    createdAtUtc: '',
    updatedAtUtc: ''
  };
  readonly homeCarouselSlides = signal<HomeCarouselSlide[]>([this.defaultHomeVideoSlide]);
  readonly activeHeroIndex = signal(0);
  readonly heroPaused = signal(false);
  readonly heroDragging = signal(false);
  readonly heroDragOffsetX = signal(0);
  readonly heroTimerTotalMs = signal(0);
  readonly heroTimerRemainingMs = signal(0);
  readonly currentHeroSlide = computed(() => {
    const slides = this.homeCarouselSlides();
    return slides.length === 0 ? null : slides[this.activeHeroIndex() % slides.length];
  });
  readonly heroTimerProgress = computed(() => {
    const total = this.heroTimerTotalMs();
    if (total <= 0) return 0;
    return Math.max(0, Math.min(100, (this.heroTimerRemainingMs() / total) * 100));
  });
  readonly heroTimerDashOffset = computed(() => 163.36 * (1 - this.heroTimerProgress() / 100));
  readonly heroTimerDisplay = computed(() => {
    if (this.currentHeroSlide()?.displayDurationUnit === 'minutes') {
      const minutes = Math.max(0, Math.ceil(this.heroTimerRemainingMs() / 60_000));
      return { value: String(minutes), unit: minutes === 1 ? 'MIN' : 'MINS' };
    }
    const totalSeconds = Math.max(0, Math.ceil(this.heroTimerRemainingMs() / 1000));
    return { value: String(totalSeconds), unit: totalSeconds === 1 ? 'SEC' : 'SECS' };
  });
  readonly heroTimerAriaLabel = computed(() => {
    const timer = this.heroTimerDisplay();
    return `${timer.value} ${timer.unit.toLowerCase()} until the next advertisement`;
  });
  readonly productCategories = signal<ProductCategory[]>([]);
  readonly softwareCategories = signal<ProductCategory[]>([]);
  readonly homeCategories = computed(() => this.productCategories().slice(0, 7));
  readonly softwareHomeCategories = computed(() => this.softwareCategories().slice(0, 7));
  readonly categoryScrollX = signal(0);
  readonly adProducts = signal<Product[]>([]);
  readonly smallBannerProducts = signal<Product[]>([]);
  readonly newsMessage = signal('');
  readonly activeAdIndex = signal(0);
  readonly adDragOffsetX = signal(0);
  readonly adDragging = signal(false);
  readonly adCardsPerView = signal(3);
  readonly visibleAdProducts = computed(() => {
    const products = this.adProducts();
    const total = products.length;
    if (total === 0) {
      return [];
    }

    const start = this.activeAdIndex() % total;
    const count = Math.max(1, Math.min(this.adCardsPerView(), total));
    return Array.from({ length: count }, (_, offset) => products[(start + offset) % total]);
  });
  readonly newsDragOffsetX = signal(0);
  readonly newsDragging = signal(false);
  readonly activeNewsIndex = signal(0);
  readonly currentNews = computed(() => {
    const items = this.news();
    if (items.length === 0) {
      return null;
    }

    const index = this.activeNewsIndex() % items.length;
    return items[index];
  });
  readonly newsImagePool = [
    'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=1200&q=80'
  ];
  readonly currentNewsImage = computed(() => {
    const index = this.activeNewsIndex();
    return this.newsImagePool[index % this.newsImagePool.length];
  });
  readonly smallBannerProduct = computed(() => this.smallBannerProducts()[0] ?? null);
  readonly hasComboOffers = signal(false);

  private autoSlideTimer: ReturnType<typeof setInterval> | null = null;
  private heroSlideTimer: ReturnType<typeof setTimeout> | null = null;
  private heroProgressTimer: ReturnType<typeof setInterval> | null = null;
  private heroTimerDeadline = 0;
  private heroPausedRemainingMs = 0;
  private newsRefreshTimer: ReturnType<typeof setInterval> | null = null;
  private adSlideTimer: ReturnType<typeof setInterval> | null = null;
  private bannerObserver: IntersectionObserver | null = null;
  private bannerQueryChangeSub: Subscription | null = null;
  private readonly swipeThresholdPx = 28;
  private heroPointerId: number | null = null;
  private heroStartX = 0;
  private heroDeltaX = 0;
  private heroSuppressClick = false;
  private adCardsMediaQuery: MediaQueryList | null = null;
  private adCardsMediaQueryHandler: ((event: MediaQueryListEvent) => void) | null = null;
  private adPointerId: number | null = null;
  private adStartX = 0;
  private adDeltaX = 0;
  private adSuppressClick = false;
  private newsPointerId: number | null = null;
  private newsStartX = 0;
  private newsDeltaX = 0;
  private newsSuppressClick = false;

  private categoryMaxScroll = 0;
  private lastScrollY = 0;
  private categoryScrollHandler: (() => void) | null = null;
  private categoryResizeHandler: (() => void) | null = null;
  private categoryWheelHandler: ((event: WheelEvent) => void) | null = null;

  constructor(
    private readonly api: ApiService,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.setupAdCardsPerView();
    this.loadHomeCarousel();
    this.loadAdProducts();
    this.loadSmallBannerProducts();
    this.loadHomeCategories();
    this.loadNews();
    this.autoSlideTimer = setInterval(() => this.nextNews(), 5000);
    this.newsRefreshTimer = setInterval(() => this.loadNews(), 24 * 60 * 60 * 1000);
    this.adSlideTimer = setInterval(() => this.nextAd(), 4500);
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.bannerObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
          } else {
            entry.target.classList.remove('in-view');
          }
        }
      },
      { threshold: 0.2 }
    );

    this.observeScrollBanners();
    this.bannerQueryChangeSub = this.scrollBanners.changes.subscribe(() => this.observeScrollBanners());
    this.tryPlayHeroVideo();
    this.setupCategoryScroll();
  }

  ngOnDestroy(): void {
    if (this.autoSlideTimer) {
      clearInterval(this.autoSlideTimer);
      this.autoSlideTimer = null;
    }
    this.clearHeroTimer(true);
    if (this.newsRefreshTimer) {
      clearInterval(this.newsRefreshTimer);
      this.newsRefreshTimer = null;
    }
    if (this.adSlideTimer) {
      clearInterval(this.adSlideTimer);
      this.adSlideTimer = null;
    }
    if (this.adCardsMediaQuery && this.adCardsMediaQueryHandler) {
      this.adCardsMediaQuery.removeEventListener('change', this.adCardsMediaQueryHandler);
      this.adCardsMediaQueryHandler = null;
    }
    this.adCardsMediaQuery = null;
    if (this.bannerQueryChangeSub) {
      this.bannerQueryChangeSub.unsubscribe();
      this.bannerQueryChangeSub = null;
    }
        if (this.categoryScrollHandler) {
      window.removeEventListener('scroll', this.categoryScrollHandler);
      this.categoryScrollHandler = null;
    }
    if (this.categoryResizeHandler) {
      window.removeEventListener('resize', this.categoryResizeHandler);
      this.categoryResizeHandler = null;
    }
    if (this.categoryWheelHandler) {
      this.categoryViewport?.nativeElement.removeEventListener('wheel', this.categoryWheelHandler);
      this.categoryWheelHandler = null;
    }
if (this.bannerObserver) {
      this.bannerObserver.disconnect();
      this.bannerObserver = null;
    }
  }

  private setupAdCardsPerView(): void {
    if (typeof window === 'undefined') {
      this.adCardsPerView.set(3);
      return;
    }

    const query = window.matchMedia('(max-width: 980px)');
    this.adCardsMediaQuery = query;

    const sync = () => this.adCardsPerView.set(query.matches ? 1 : 3);
    sync();

    this.adCardsMediaQueryHandler = () => sync();
    query.addEventListener('change', this.adCardsMediaQueryHandler);
  }

  private observeScrollBanners(): void {
    if (!this.bannerObserver) {
      return;
    }

    this.bannerObserver.disconnect();
    for (const item of this.scrollBanners.toArray()) {
      this.bannerObserver.observe(item.nativeElement);
    }
  }

  tryPlayHeroVideo(): void {
    if (typeof window === 'undefined') {
      return;
    }

    const video = this.aiHeroVideo?.nativeElement;
    if (!video) {
      return;
    }

    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.playsInline = true;

    const playPromise = video.play();
    if (playPromise) {
      playPromise.catch(() => {
        // Browser autoplay policies can block playback in some contexts.
      });
    }

    setTimeout(() => {
      if (video.paused) {
        void video.play().catch(() => {});
      }
    }, 300);
  }

  loadHomeCarousel(): void {
    this.api.getHomeCarouselSlides().subscribe({
      next: (slides) => {
        const uploadedSlides = (slides ?? []).filter((slide) => slide.homeCarouselSlideId !== this.defaultHomeVideoSlide.homeCarouselSlideId);
        this.homeCarouselSlides.set([this.defaultHomeVideoSlide, ...uploadedSlides]);
        this.activeHeroIndex.set(0);
        setTimeout(() => this.tryPlayHeroVideo());
        this.scheduleHeroAdvance();
      },
      error: () => {
        this.homeCarouselSlides.set([this.defaultHomeVideoSlide]);
        this.activeHeroIndex.set(0);
        this.clearHeroTimer(true);
        setTimeout(() => this.tryPlayHeroVideo());
      }
    });
  }

  isHeroVideo(slide: HomeCarouselSlide): boolean {
    return slide.mediaContentType.startsWith('video/');
  }

  nextHero(): void {
    const total = this.homeCarouselSlides().length;
    if (total < 2) return;
    this.activeHeroIndex.set((this.activeHeroIndex() + 1) % total);
    setTimeout(() => this.tryPlayHeroVideo());
    this.scheduleHeroAdvance();
  }

  previousHero(): void {
    const total = this.homeCarouselSlides().length;
    if (total < 2) return;
    this.activeHeroIndex.set((this.activeHeroIndex() - 1 + total) % total);
    setTimeout(() => this.tryPlayHeroVideo());
    this.scheduleHeroAdvance();
  }

  goToHero(index: number): void {
    if (index < 0 || index >= this.homeCarouselSlides().length) return;
    this.activeHeroIndex.set(index);
    setTimeout(() => this.tryPlayHeroVideo());
    this.scheduleHeroAdvance();
  }

  pauseHero(): void {
    if (this.heroPaused()) return;
    this.updateHeroCountdown();
    this.heroPausedRemainingMs = this.heroTimerRemainingMs();
    this.heroPaused.set(true);
    this.clearHeroTimer();
  }

  resumeHero(): void {
    if (!this.heroPaused()) return;
    this.heroPaused.set(false);
    this.scheduleHeroAdvance(false);
  }

  private scheduleHeroAdvance(resetCountdown = true): void {
    this.clearHeroTimer();
    const slide = this.currentHeroSlide();
    if (!slide || this.homeCarouselSlides().length < 2) {
      this.clearHeroTimer(true);
      return;
    }
    const multiplier = slide.displayDurationUnit === 'minutes' ? 60_000 : 1_000;
    const durationMs = Math.max(1, slide.displayDurationValue) * multiplier;
    const remainingMs = resetCountdown || this.heroPausedRemainingMs <= 0
      ? durationMs
      : Math.min(durationMs, this.heroPausedRemainingMs);

    this.heroTimerTotalMs.set(durationMs);
    this.heroTimerRemainingMs.set(remainingMs);
    this.heroPausedRemainingMs = remainingMs;

    if (typeof window === 'undefined' || this.heroPaused()) return;

    this.heroPausedRemainingMs = 0;
    this.heroTimerDeadline = Date.now() + remainingMs;
    this.heroSlideTimer = setTimeout(() => this.nextHero(), remainingMs);
    this.heroProgressTimer = setInterval(() => this.updateHeroCountdown(), 100);
  }

  private updateHeroCountdown(): void {
    if (this.heroTimerDeadline <= 0) return;
    this.heroTimerRemainingMs.set(Math.max(0, this.heroTimerDeadline - Date.now()));
  }

  private clearHeroTimer(resetCountdown = false): void {
    if (this.heroSlideTimer) {
      clearTimeout(this.heroSlideTimer);
      this.heroSlideTimer = null;
    }
    if (this.heroProgressTimer) {
      clearInterval(this.heroProgressTimer);
      this.heroProgressTimer = null;
    }
    this.heroTimerDeadline = 0;
    if (resetCountdown) {
      this.heroPausedRemainingMs = 0;
      this.heroTimerTotalMs.set(0);
      this.heroTimerRemainingMs.set(0);
    }
  }

  openHeroSlide(slide: HomeCarouselSlide): void {
    if (slide.homeCarouselSlideId === this.defaultHomeVideoSlide.homeCarouselSlideId) {
      this.openAllProductCategories();
      return;
    }
    void this.router.navigate(['/products', slide.productId], { queryParams: { from: 'home-carousel' } });
  }

  onHeroClick(event: MouseEvent, slide: HomeCarouselSlide): void {
    if (this.heroSuppressClick) {
      event.preventDefault();
      event.stopPropagation();
      this.heroSuppressClick = false;
      return;
    }
    this.openHeroSlide(slide);
  }

  onHeroKeydown(event: KeyboardEvent, slide: HomeCarouselSlide): void {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.previousHero();
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.nextHero();
      return;
    }
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.openHeroSlide(slide);
  }

  onHeroPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) return;

    this.heroPointerId = event.pointerId;
    this.heroStartX = event.clientX;
    this.heroDeltaX = 0;
    this.heroSuppressClick = false;
    this.heroDragging.set(true);
    this.heroDragOffsetX.set(0);
    this.pauseHero();
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  onHeroPointerMove(event: PointerEvent): void {
    if (this.heroPointerId !== event.pointerId) return;
    if (event.pointerType === 'mouse' && (event.buttons & 1) !== 1) return;

    this.heroDeltaX = event.clientX - this.heroStartX;
    if (Math.abs(this.heroDeltaX) > 6) event.preventDefault();
    this.heroDragOffsetX.set(Math.max(-240, Math.min(240, this.heroDeltaX)));
  }

  onHeroPointerUp(event: PointerEvent): void {
    if (this.heroPointerId !== event.pointerId) return;
    this.finishHeroSwipe();
    this.resetHeroSwipe(event);
  }

  onHeroPointerCancel(event: PointerEvent): void {
    if (this.heroPointerId !== event.pointerId) return;
    this.resetHeroSwipe(event);
  }

  onHeroMouseLeave(): void {
    if (this.heroPointerId === null) this.resumeHero();
  }

  private finishHeroSwipe(): void {
    if (this.heroDeltaX <= -this.swipeThresholdPx) {
      this.heroSuppressClick = true;
      this.nextHero();
    } else if (this.heroDeltaX >= this.swipeThresholdPx) {
      this.heroSuppressClick = true;
      this.previousHero();
    }
  }

  private resetHeroSwipe(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    target?.releasePointerCapture?.(event.pointerId);
    const shouldResume = event.pointerType !== 'mouse' || !target?.matches(':hover');
    this.heroPointerId = null;
    this.heroStartX = 0;
    this.heroDeltaX = 0;
    this.heroDragOffsetX.set(0);
    this.heroDragging.set(false);
    if (shouldResume) this.resumeHero();
  }

  adImageSrcFor(product: Product, preferSmallBanner = false): string {
    const smallBanner = product.smallBannerImageBase64?.trim();
    const logo = product.logoFileNameBase64?.trim();

    if (preferSmallBanner && smallBanner) {
      return toImageDataUrl(smallBanner, this.newsImagePool[0]);
    }

    return toImageDataUrl(logo, this.newsImagePool[0]);
  }
  loadHomeCategories(): void {
    this.api.getProductCategories(true).subscribe({
      next: (items) => {
        const categories = (items ?? []).filter((c) => c.isActive !== false);
        const productOnly = categories
          .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'product')
          .sort((a, b) => a.title.localeCompare(b.title));
        const softwareOnly = categories
          .filter((category) => (category.type || 'Product').trim().toLowerCase() === 'software')
          .sort((a, b) => a.title.localeCompare(b.title));
        this.productCategories.set(productOnly);
        this.softwareCategories.set(softwareOnly);
        setTimeout(() => this.ensureCategoryScrollHandlers());
      },
      error: () => {
        this.productCategories.set([]);
        this.softwareCategories.set([]);
      }
    });
  }

  categoryImageSrc(category: ProductCategory): string {
    return toImageDataUrl(category.imageBase64, this.newsImagePool[0]);
  }

  openCategory(categoryId: number): void {
    void this.router.navigate(['/products'], { queryParams: { categoryId, view: 'category' } });
  }

  openAllProductCategories(): void {
    void this.router.navigate(['/categories'], { queryParams: { type: 'product' } });
  }

  openAllSoftwareCategories(): void {
    void this.router.navigate(['/categories'], { queryParams: { type: 'software' } });
  }

  private ensureCategoryScrollHandlers(): void {
    if (typeof window === 'undefined') {
      return;
    }

    if (!this.categoryScrollHandler) {
      this.categoryScrollHandler = () => this.handleCategoryScroll();
      window.addEventListener('scroll', this.categoryScrollHandler, { passive: true });
    }

    if (!this.categoryResizeHandler) {
      this.categoryResizeHandler = () => this.updateCategoryScrollBounds();
      window.addEventListener('resize', this.categoryResizeHandler, { passive: true });
    }

    const viewport = this.categoryViewport?.nativeElement;
    if (viewport && !this.categoryWheelHandler) {
      this.categoryWheelHandler = (event: WheelEvent) => this.onCategoryWheel(event);
      viewport.addEventListener('wheel', this.categoryWheelHandler, { passive: false });
    }

    this.updateCategoryScrollBounds();
  }

  private setupCategoryScroll(): void {
    if (typeof window === 'undefined') {
      return;
    }

    this.lastScrollY = window.scrollY;
    this.ensureCategoryScrollHandlers();
  }

  updateCategoryScrollBounds(): void {
    const track = this.categoryTrack?.nativeElement;
    const viewport = this.categoryViewport?.nativeElement;
    if (!track || !viewport) {
      return;
    }

    this.categoryMaxScroll = Math.max(0, track.scrollWidth - viewport.clientWidth);
    const clamped = Math.max(0, Math.min(this.categoryMaxScroll, this.categoryScrollX()));
    if (clamped !== this.categoryScrollX()) {
      this.categoryScrollX.set(clamped);
    }
    this.handleCategoryScroll();
  }

  categoryTranslate(): string {
    return `translateX(${-this.categoryScrollX()}px)`;
  }

  private handleCategoryScroll(): void {
    const viewport = this.categoryViewport?.nativeElement;
    if (!viewport || this.categoryMaxScroll <= 0) {
      return;
    }

    const rect = viewport.getBoundingClientRect();
    const isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
    const currentY = window.scrollY;
    const deltaY = currentY - this.lastScrollY;
    this.lastScrollY = currentY;

    if (!isVisible || deltaY === 0) {
      return;
    }

    const speed = 0.65;
    const next = Math.max(0, Math.min(this.categoryMaxScroll, this.categoryScrollX() + deltaY * speed));
    this.categoryScrollX.set(next);
  }

  private onCategoryWheel(event: WheelEvent): void {
    if (this.categoryMaxScroll <= 0) {
      return;
    }

    const delta = event.deltaY || event.deltaX;
    if (delta === 0) {
      return;
    }

    const current = this.categoryScrollX();
    const next = Math.max(0, Math.min(this.categoryMaxScroll, current + delta));
    if (next !== current) {
      event.preventDefault();
      this.categoryScrollX.set(next);
    }
  }

  loadNews(): void {
    this.newsMessage.set('');
    this.api.getAiTechNews().subscribe({
      next: (items) => {
        this.news.set(items ?? []);
        this.activeNewsIndex.set(0);
      },
      error: () => {
        this.newsMessage.set('Unable to load live news right now.');
      }
    });
  }

  loadAdProducts(): void {
    this.api.getProducts(false, undefined, true, undefined).subscribe({
      next: (items) => {
        const products = items ?? [];
        this.adProducts.set(products);
        this.activeAdIndex.set(0);
      },
      error: () => {
        this.adProducts.set([]);
      }
    });
  }

  loadSmallBannerProducts(): void {
    this.api.getProducts(false, undefined, undefined, true).subscribe({
      next: (items) => {
        this.smallBannerProducts.set(items ?? []);
      },
      error: () => {
        this.smallBannerProducts.set([]);
      }
    });
  }

  nextAd(): void {
    const total = this.adProducts().length;
    if (total === 0) {
      return;
    }

    this.activeAdIndex.set((this.activeAdIndex() + 1) % total);
  }

  prevAd(): void {
    const total = this.adProducts().length;
    if (total === 0) {
      return;
    }

    this.activeAdIndex.set((this.activeAdIndex() - 1 + total) % total);
  }

  goToAd(index: number): void {
    const total = this.adProducts().length;
    if (total === 0 || index < 0 || index >= total) {
      return;
    }

    this.activeAdIndex.set(index);
  }

  nextNews(): void {
    const total = this.news().length;
    if (total === 0) {
      return;
    }

    this.activeNewsIndex.set((this.activeNewsIndex() + 1) % total);
  }

  prevNews(): void {
    const total = this.news().length;
    if (total === 0) {
      return;
    }

    this.activeNewsIndex.set((this.activeNewsIndex() - 1 + total) % total);
  }

  formatNewsDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return 'Recent';
    }

    return date.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  onAdPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea')) {
      return;
    }

    this.adPointerId = event.pointerId;
    this.adStartX = event.clientX;
    this.adDeltaX = 0;
    this.adSuppressClick = false;
    this.adDragging.set(true);
    this.adDragOffsetX.set(0);
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  onAdPointerMove(event: PointerEvent): void {
    if (this.adPointerId !== event.pointerId) {
      return;
    }

    if (event.pointerType === 'mouse' && (event.buttons & 1) !== 1) {
      return;
    }

    this.adDeltaX = event.clientX - this.adStartX;
    if (Math.abs(this.adDeltaX) > 6) {
      event.preventDefault();
    }
    this.adDragOffsetX.set(Math.max(-150, Math.min(150, this.adDeltaX)));
  }

  onAdPointerUp(event: PointerEvent): void {
    if (this.adPointerId !== event.pointerId) {
      return;
    }

    this.finishAdSwipe();
    this.resetAdSwipe(event);
  }

  onAdPointerCancel(event: PointerEvent): void {
    if (this.adPointerId !== event.pointerId) {
      return;
    }

    this.resetAdSwipe(event);
  }

  onAdPointerLeave(event: PointerEvent): void {
    if (this.adPointerId !== event.pointerId) {
      return;
    }

    this.finishAdSwipe();
    this.resetAdSwipe(event);
  }

  onAdCardClick(event: MouseEvent, productId: number): void {
    if (this.adSuppressClick) {
      event.preventDefault();
      event.stopPropagation();
      this.adSuppressClick = false;
      return;
    }

    this.openAdProduct(productId);
  }

  onViewProductClick(event: MouseEvent, productId: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.adSuppressClick = false;
    this.openAdProduct(productId);
  }

  offerPriceFor(product: Product): number {
    const base = Number(product.price);
    return Number.isFinite(base) ? base : 0;
  }

  strikePriceFor(product: Product): number | null {
    // Strikeout price removed; keep null to hide the crossed-out value.
    return null;
  }

  openAdProduct(productId: number): void {
    void this.router.navigate(['/products', productId], { queryParams: { from: 'home' } });
  }

  onNewsPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    this.newsPointerId = event.pointerId;
    this.newsStartX = event.clientX;
    this.newsDeltaX = 0;
    this.newsSuppressClick = false;
    this.newsDragging.set(true);
    this.newsDragOffsetX.set(0);
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  onNewsPointerMove(event: PointerEvent): void {
    if (this.newsPointerId !== event.pointerId) {
      return;
    }

    this.newsDeltaX = event.clientX - this.newsStartX;
    this.newsDragOffsetX.set(this.newsDeltaX);
  }

  onNewsPointerUp(event: PointerEvent): void {
    if (this.newsPointerId !== event.pointerId) {
      return;
    }

    this.finishNewsSwipe();
    this.resetNewsSwipe(event);
  }

  onNewsPointerCancel(event: PointerEvent): void {
    if (this.newsPointerId !== event.pointerId) {
      return;
    }

    this.resetNewsSwipe(event);
  }

  onNewsCardClick(event: MouseEvent, url: string): void {
    if (this.newsSuppressClick) {
      event.preventDefault();
      event.stopPropagation();
      this.newsSuppressClick = false;
      return;
    }
    if ((event.target as HTMLElement).closest('a')) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  private finishAdSwipe(): void {
    if (this.adDeltaX <= -this.swipeThresholdPx) {
      this.nextAd();
      this.adSuppressClick = true;
      return;
    }

    if (this.adDeltaX >= this.swipeThresholdPx) {
      this.prevAd();
      this.adSuppressClick = true;
    }
  }

  private finishNewsSwipe(): void {
    if (this.newsDeltaX <= -this.swipeThresholdPx) {
      this.nextNews();
      this.newsSuppressClick = true;
      return;
    }

    if (this.newsDeltaX >= this.swipeThresholdPx) {
      this.prevNews();
      this.newsSuppressClick = true;
    }
  }

  private resetAdSwipe(event: PointerEvent): void {
    (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
    this.adPointerId = null;
    this.adStartX = 0;
    this.adDeltaX = 0;
    this.adDragOffsetX.set(0);
    this.adDragging.set(false);
  }

  private resetNewsSwipe(event: PointerEvent): void {
    (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
    this.newsPointerId = null;
    this.newsStartX = 0;
    this.newsDeltaX = 0;
    this.newsDragOffsetX.set(0);
    this.newsDragging.set(false);
  }
}

























