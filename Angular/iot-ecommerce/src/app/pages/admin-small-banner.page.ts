import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { ApiService } from '../core/api.service';
import { Product } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-admin-small-banner-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="wrap">
      <header class="topbar">
        <div class="spacer"></div>
        <div class="top-actions">
          <button type="button" class="btn ghost" (click)="goBack()" [disabled]="busy()">Back</button>
          <button type="button" class="btn primary" (click)="save()" [disabled]="busy()">
            Save Banner
          </button>
        </div>
      </header>

      <div class="body">
        <p class="hint">Product image preview and upload are removed. Saving will only mark this product as the active small banner.</p>
      </div>
    </section>
  `,
  styles: `
    .wrap { max-width: 1100px; margin: 0 auto; padding: 1rem; background: #fff; border: 1px solid #d9e8ef; border-radius: 1.1rem; }
    .topbar { display: flex; justify-content: space-between; gap: 1rem; align-items: center; flex-wrap: wrap; }
    .spacer { flex: 1; }
    .top-actions { display: flex; gap: .75rem; flex-wrap: wrap; justify-content: flex-end; }
    .btn { border: 1px solid #d1dde3; border-radius: .75rem; padding: .6rem .95rem; font-weight: 900; cursor: pointer; background: #fff; color: #0b2c35; }
    .btn.primary { border-color: transparent; background: linear-gradient(135deg, #0f7589, #0a5161); color: #fff; }
    .btn.ghost { background: #fff; }
    .btn:disabled { opacity: .65; cursor: not-allowed; }
    .body { margin-top: 1rem; display: grid; gap: 1rem; }
    .upload { width: 54px; height: 44px; display: grid; place-items: center; border-radius: .9rem; border: 1px dashed #99c1cd; background: #f2fbff; color: #0f6f83; cursor: pointer; }
    .upload input { display: none; }
    .upload.disabled { opacity: .65; cursor: not-allowed; }
    .upload-icon { display: grid; place-items: center; }
    .preview { background: #fff; border: 1px solid #d9e8ef; border-radius: 1rem; padding: .9rem; min-height: 240px; display: grid; place-items: center; overflow: hidden; }
    .preview img { width: 100%; border-radius: .85rem; border: 1px solid #cfe3ea; object-fit: cover; aspect-ratio: 960 / 360; }
    .field { display: grid; gap: .35rem; font-weight: 700; color: #154351; }
    .field input { border: 1px solid #c6d9e2; border-radius: .5rem; padding: .4rem .5rem; font-size: .95rem; }
    .hint { color: #3a6877; font-weight: 500; font-size: .82rem; }

    @media (max-width: 767px) {
      .wrap { padding: .85rem; }
      .spacer { display: none; }
      .top-actions { width: 100%; justify-content: stretch; }
      .top-actions .btn { width: 100%; }
      .preview { padding: .65rem; min-height: 180px; }
    }
  `
})
export class AdminSmallBannerPageComponent implements OnInit {
  readonly busy = signal(false);
  readonly product = signal<Product | null>(null);

  private productId = 0;
  private returnUrl = '/admin?tab=home-ads';

  constructor(
    private readonly api: ApiService,
    private readonly toast: ToastService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl) {
      this.returnUrl = returnUrl;
    }
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.productId = Number.isFinite(id) ? id : 0;
    if (!this.productId) {
      this.toast.show('Invalid product id.');
      return;
    }
    this.busy.set(true);
    this.api.getProductById(this.productId, true).subscribe({
      next: (p) => {
        this.busy.set(false);
        this.product.set(p);
      },
      error: () => {
        this.busy.set(false);
        this.toast.show('Unable to load product.');
      }
    });
  }

  goBack(): void {
    void this.router.navigateByUrl(this.returnUrl);
  }

  save(): void {
    const p = this.product();
    if (!p || this.busy()) {
      return;
    }

    this.busy.set(true);

    const disableOthers$ = this.api.getProducts(true, undefined, undefined, true).pipe(
      switchMap((items) => {
        const disableIds = (items ?? []).map((x) => x.productId).filter((x) => x !== this.productId);
        if (disableIds.length === 0) {
          return of([]);
        }
        return forkJoin(disableIds.map((pid) => this.api.setProductSmallBanner(pid, false)));
      })
    );

    disableOthers$
      .pipe(
        switchMap(() => {
          const tasks: Array<ReturnType<ApiService['setProductSmallBanner']>> = [];
          tasks.push(this.api.setProductSmallBanner(this.productId, true));
          return tasks.length ? forkJoin(tasks) : of(null);
        })
      )
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.toast.show('Small banner updated.');
          this.goBack();
        },
        error: () => {
          this.busy.set(false);
          this.toast.show('Banner update failed. Try again.');
        }
      });
  }

}






