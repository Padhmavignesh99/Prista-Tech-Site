import { CommonModule, CurrencyPipe } from '@angular/common';
import { Component } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { WishlistService } from '../core/wishlist.service';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-wishlist-page',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, RouterLink],
  template: `
    <section class="wishlist-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">My Wishlists</span>
      </p>
      <div class="wishlist-head">
        <div class="head-text">
          <p class="eyebrow">Wishlist</p>
          <h2>My Wishlist</h2>
          <p class="sub">Save products to compare and buy later.</p>
        </div>
        <div class="head-actions">
          <span class="count" *ngIf="wishlist.totalItems() > 0">Items: {{ wishlist.totalItems() }}</span>
          <button type="button" class="ghost" routerLink="/">Continue shopping</button>
        </div>
      </div>

      @if (wishlist.items().length === 0) {
        <div class="empty-state">
          <div class="empty-icon" aria-hidden="true">
            <svg viewBox="0 0 64 64" fill="none"><path d="M32 55S9 41.5 9 24.5C9 16.5 14.8 11 22 11c4.3 0 8 2.1 10 5.5C34 13.1 37.7 11 42 11c7.2 0 13 5.5 13 13.5C55 41.5 32 55 32 55Z" /></svg>
          </div>
          <p>Your wishlist is empty.</p>
          <span class="empty-copy">Explore our catalog and add items you love to your wishlist to save them for later.</span>
          <button type="button" routerLink="/products">Browse products</button>
        </div>
      } @else {
        <div class="wish-list">
          @for (item of wishlist.items(); track item.productId) {
            <article class="wish-card">
              <img class="thumb" [src]="item.imageUrl || placeholderImage" [alt]="item.title" />
              <div class="meta">
                <div class="meta-top">
                  <h3>{{ item.title }}</h3>
                  <span class="badge">Saved</span>
                </div>
                <p class="price">{{ item.price | currency: 'INR' }}</p>
              </div>
              <div class="actions">
                <button type="button" class="primary" (click)="addToCart(item)">Add to Cart</button>
                <button type="button" class="ghost" (click)="remove(item.productId)">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" /></svg>
                  Remove
                </button>
              </div>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: `
    .wishlist-shell { max-width: 1200px; margin: 0 auto; padding: 1.2rem 1rem; }
    .breadcrumb {
      margin: 0 0 .9rem;
      font-size: 1.28rem;
      font-weight: 500;
      color: #2f2f2f;
      line-height: 1.2;
    }
    .breadcrumb a {
      color: inherit;
      text-decoration: none;
    }
    .breadcrumb .sep {
      padding: 0 .45rem;
      color: #444;
      font-weight: 400;
    }
    .breadcrumb .active {
      color: #e30000;
    }
    .wishlist-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
    .head-text { display: grid; gap: .2rem; }
    h2 { margin: 0; }
    .eyebrow { margin: 0; text-transform: uppercase; letter-spacing: .08em; color: #6b7280; font-weight: 800; font-size: .78rem; }
    .sub { margin: 0; color: #4b5563; }
    .head-actions { display: inline-flex; gap: .6rem; align-items: center; flex-wrap: wrap; }
    .count { font-weight: 800; color: #111827; background: #f3f4f6; border-radius: 999px; padding: .35rem .75rem; }
    .empty-state { text-align: center; padding: 3rem 1rem; display: grid; gap: 1rem; background: linear-gradient(180deg, #f9fafb, #eef2ff); border: 1px solid #e5e7eb; border-radius: 1rem; }
    .empty-icon { width: 8rem; height: 8rem; margin: 0 auto .2rem; border-radius: 50%; display: grid; place-items: center; background: #e4e4e4; color: #5d5d5d; }
    .empty-icon svg { width: 5rem; height: 5rem; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
    .empty-state p { margin: 0; font-size: 1.35rem; font-weight: 800; color: #101820; }
    .empty-copy { max-width: 34rem; margin: -.35rem auto 0; color: #6a4640; font-size: 1rem; }
    .empty-state button { align-self: center; padding: .65rem 1rem; border-radius: .65rem; border: 1px solid #111827; cursor: pointer; background: #111827; color: #fff; }
    .wish-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-top: 1rem; }
    .wish-card {
      display: grid;
      grid-template-columns: auto 1fr;
      grid-template-rows: auto auto;
      align-items: center;
      gap: .75rem;
      padding: 1rem;
      border: 1px solid #e5e7eb;
      border-radius: .95rem;
      box-shadow: 0 8px 18px rgba(0,0,0,.04);
      background: #fff;
    }
    .thumb { width: 88px; height: 88px; object-fit: cover; border-radius: .75rem; border: 1px solid #e5e7eb; grid-row: 1 / span 2; }
    .meta { display: grid; gap: .25rem; }
    .meta-top { display: flex; align-items: center; gap: .5rem; justify-content: space-between; }
    .meta h3 { margin: 0; font-size: 1rem; color: #111827; line-height: 1.3; }
    .badge { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; border-radius: 999px; padding: .18rem .6rem; font-weight: 700; font-size: .8rem; }
    .price { margin: 0; font-weight: 800; color: #1f2f3d; }
    .actions { display: inline-flex; gap: .55rem; flex-wrap: wrap; align-items: center; justify-content: flex-start; }
    .actions button {
      border-radius: .65rem;
      padding: .5rem .9rem;
      cursor: pointer;
      border: 1px solid #111827;
      font-weight: 700;
    }
    .actions button svg { width: 1.35rem; height: 1.35rem; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
    .actions .primary { background: #111827; color: #fff; }
    .actions .ghost { background: #fff; color: #111827; }
    .ghost { border: 1px solid #111827; background: #fff; color: #111827; border-radius: .65rem; padding: .5rem .9rem; cursor: pointer; }
    @media (max-width: 720px) {
      .wishlist-shell {
        max-width: none;
        min-height: calc(100dvh - 4rem);
        padding: 1.15rem .9rem calc(2.5rem + env(safe-area-inset-bottom));
        background: #f4f8fc;
      }
      .breadcrumb { margin: 0 .1rem 1.35rem; font-size: 1rem; font-weight: 700; letter-spacing: .03em; text-transform: uppercase; }
      .breadcrumb .sep { padding: 0 .55rem; color: #60656b; }
      .wishlist-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .25rem .6rem; align-items: start; }
      .head-text { display: block; grid-column: 1 / -1; min-width: 0; }
      .eyebrow, .sub { display: none; }
      h2 { width: auto; white-space: nowrap; font-size: 2rem; line-height: 1.05; color: #101820; }
      .head-actions { display: contents; }
      .count { grid-column: 1; grid-row: 2; align-self: center; padding: 0; background: transparent; color: #61656a; font-size: 1rem; font-weight: 500; }
      .head-actions .ghost { grid-column: 2; grid-row: 2; justify-self: end; white-space: nowrap; padding: .7rem .9rem; border: 1px solid #f0dddd !important; border-radius: 2rem; background: transparent !important; color: #bb0000 !important; box-shadow: none; font-size: .76rem; font-weight: 800; text-transform: uppercase; letter-spacing: .02em; }
      .wish-list { display: grid; grid-template-columns: 1fr; gap: 0; margin-top: 1.65rem; }
      .wish-card {
        display: grid;
        grid-template-columns: 7rem minmax(0, 1fr);
        grid-template-rows: auto auto;
        gap: .7rem .85rem;
        padding: .95rem;
        background: #eaf4ff;
        border: 1px solid #e2ebf4;
        border-radius: 1.1rem;
        box-shadow: 0 5px 10px rgba(24, 50, 78, .08);
      }
      .thumb { width: 7rem; height: 7.1rem; grid-row: 1 / span 2; object-fit: contain; background: #fff; border: 1px solid #f6e3e0; border-radius: .8rem; }
      .meta { min-width: 0; align-self: start; gap: .35rem; }
      .meta-top { align-items: start; gap: .4rem; }
      .meta h3 { min-width: 0; display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 2; font-size: 1rem; line-height: 1.35; }
      .badge { flex: 0 0 auto; margin-top: -.15rem; padding: .18rem .5rem; background: #f6dfe4; color: #bd0000; border: 0; font-size: .72rem; font-weight: 500; }
      .price { font-size: 1.35rem; color: #c90000; }
      .actions { grid-column: 2; display: grid; grid-template-columns: 1fr; gap: .45rem; align-self: end; width: 100%; }
      .actions button { width: 100%; min-height: 2.8rem; border-radius: 2rem; padding: .55rem .7rem; font-size: .9rem; }
      .actions .primary { background: #c90000 !important; color: #fff !important; border: 0 !important; box-shadow: 0 6px 12px rgba(201,0,0,.16); }
      .actions .ghost { grid-row: 2; justify-content: flex-end; border: 0 !important; background: transparent !important; color: #666 !important; box-shadow: none; font-size: .82rem; font-weight: 700; }
      .actions .ghost svg { width: 1.2rem; height: 1.2rem; }
      .empty-state { min-height: 32rem; margin-top: 1.5rem; padding: 4rem 1.25rem 3.5rem; gap: 1.1rem; border: 1px solid #f0dddd; border-radius: 1.2rem; background: #eaf4ff; box-shadow: 0 5px 10px rgba(24, 50, 78, .05); align-content: center; }
      .empty-icon { width: 8rem; height: 8rem; }
      .empty-state p { font-size: 1.35rem; }
      .empty-copy { font-size: 1rem; line-height: 1.5; }
      .empty-state button { width: min(100%, 18rem); min-height: 3.35rem; margin: .8rem auto 0; border: 1px solid #c90000 !important; border-radius: 2rem; background: transparent !important; color: #c90000 !important; font-size: 1rem; font-weight: 800; box-shadow: none; }
    }
  `
})
export class WishlistPageComponent {
  readonly placeholderImage =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=60';

  constructor(
    readonly wishlist: WishlistService,
    private readonly cart: CartService,
    private readonly auth: AuthService,
    private readonly toast: ToastService,
    private readonly router: Router
  ) {
    if (!this.auth.isAuthenticated()) {
      this.toast.show('Login to view your wishlist.');
      void this.router.navigateByUrl('/login');
    }
  }

  addToCart(item: { productId: number; title: string; price: number; imageUrl?: string }): void {
    this.cart.addItem(
      {
        productId: item.productId,
        name: item.title,
        price: item.price,
        imageUrl: item.imageUrl
      },
      1
    );
    void this.router.navigateByUrl('/cart');
  }

  remove(productId: number): void {
    this.wishlist.remove(productId);
  }
}
