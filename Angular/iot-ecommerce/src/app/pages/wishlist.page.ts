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
          <button type="button" class="ghost" routerLink="/products">Continue shopping</button>
        </div>
      </div>

      @if (wishlist.items().length === 0) {
        <div class="empty-state">
          <p>Your wishlist is empty.</p>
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
                <button type="button" class="ghost" (click)="remove(item.productId)">Remove</button>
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
    .actions .primary { background: #111827; color: #fff; }
    .actions .ghost { background: #fff; color: #111827; }
    .ghost { border: 1px solid #111827; background: #fff; color: #111827; border-radius: .65rem; padding: .5rem .9rem; cursor: pointer; }
    @media (max-width: 720px) {
      .wishlist-shell { padding: 1rem .85rem 1.4rem; }
      .wish-card { grid-template-columns: 1fr; grid-template-rows: auto auto auto; text-align: left; }
      .thumb { width: 100%; height: 180px; grid-row: 1; }
      .actions { width: 100%; justify-content: stretch; }
      .actions button { flex: 1 1 48%; text-align: center; }
      .head-actions { width: 100%; justify-content: space-between; }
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
