import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { ConfirmDialogService } from '../core/confirm-dialog.service';
import { SiteItem } from '../core/models';

@Component({
  selector: 'app-account-sites-page',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <section class="sites-shell">
      <p class="breadcrumb">
        <a routerLink="/account">Account</a>
        <span class="sep">/</span>
        <span class="active">Sites</span>
      </p>

      <div class="sites-card">
        <div class="sites-head">
          <h2>Sites</h2>
          <div class="sites-actions">
            <div class="search-wrap">
              <input type="text" placeholder="Search" aria-label="Search sites" [(ngModel)]="search" />
              <button type="button" class="search-btn" aria-label="Search"><span class="material-symbols-outlined" aria-hidden="true">search</span></button>
            </div>
            <button type="button" class="add-btn" (click)="addSite()">Add</button>
          </div>
        </div>

        <div class="sites-body">
          @if (loading) {
            <p class="status">Loading sites...</p>
          } @else if (error) {
            <p class="status error">{{ error }}</p>
          } @else if (filtered.length === 0) {
            <p class="status">No sites found.</p>
          } @else {
            @for (site of filtered; track site.siteId) {
              <article class="site-item">
                <p>{{ site.name }}<span class="meta">{{ site.addressLine1 }}{{ site.city ? ' | ' + site.city : '' }}</span></p>
                <div class="site-item-actions">
                  <button type="button" class="icon-btn edit-btn" aria-label="Edit site" (click)="editSite(site)"><span class="material-symbols-outlined" aria-hidden="true">edit</span></button>
                  <button type="button" class="icon-btn delete-btn" aria-label="Delete site" (click)="deleteSite(site)"><span class="material-symbols-outlined" aria-hidden="true">delete</span></button>
                </div>
              </article>
            }
          }
        </div>
      </div>
    </section>
  `,
  styles: [`
    :host { display:block; }
    .sites-shell { max-width: 1680px; margin: 0 auto; padding: .9rem .75rem 1.2rem; color: #2f2f2f; }
    .breadcrumb { margin: 0 0 .75rem; font-size: 1.24rem; font-weight: 500; color: #2f2f2f; line-height: 1.2; }
    .breadcrumb a { color: inherit; text-decoration: none; }
    .breadcrumb .sep { padding: 0 .45rem; color: #444; font-weight: 400; }
    .breadcrumb .active { color: #e30000; }
    .sites-card { border: 1px solid #e5e8ec; border-radius: .45rem; background: #f7f8fa; min-height: 320px; display: grid; grid-template-rows: auto 1fr; overflow: hidden; }
    .sites-head { display: flex; justify-content: space-between; align-items: center; gap: .7rem; border-bottom: 1px solid #e5e8ec; padding: .62rem .8rem; background: #f5f6f8; }
    .sites-head h2 { margin: 0; font-size: 1.1rem; font-weight: 500; color: #1f2227; }
    .sites-actions { display: flex; align-items: center; gap: .75rem; width: min(700px, 100%); }
    .search-wrap { display: grid; grid-template-columns: 1fr 56px; border: 1px solid #d8dde3; background: #fff; border-radius: .3rem; overflow: hidden; flex: 1; }
    .search-wrap input { border: none; outline: none; font-size: .95rem; color: #3a3f45; padding: .45rem .65rem; background: #fff; }
    .search-btn { border: none; background: #fff; border-left: 1px solid #d8dde3; font-size: .95rem; color: #111; cursor: pointer; }
    .add-btn { border: none; border-radius: .3rem; min-width: 70px; padding: .38rem .65rem; background: #11a247; color: #fff; font-size: .95rem; font-weight: 500; cursor: pointer; }
    .sites-body { padding: .8rem; display:flex; flex-wrap: wrap; gap:.8rem; align-content:flex-start; }
    .site-item { width: min(380px, 100%); border: 1px solid #d8dde3; border-radius: .35rem; background: #f5f6f8; padding: .6rem .75rem; display: flex; justify-content: space-between; align-items: center; gap: .6rem; }
    .site-item p { margin: 0; font-size: .95rem; font-weight: 500; color: #2f353c; display:flex; flex-direction:column; }
    .meta { font-size:.8rem; font-weight:400; color:#556170; }
    .site-item-actions { display: flex; gap: .55rem; }
    .icon-btn { border: none; border-radius: .35rem; width: 30px; height: 30px; display: inline-flex; align-items: center; justify-content: center; font-size: .9rem; cursor: pointer; line-height: 1; }
    .edit-btn { background: #ececec; color: #111; }
    .delete-btn { background: #f9e7eb; color: #2f0d14; }
    .status { margin: .4rem; color:#2f353c; }
    .status.error { color: #b00020; }
  `]
})
export class AccountSitesPageComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmDialogService);
  sites: SiteItem[] = [];
  search = '';
  loading = false;
  error = '';

  get filtered(): SiteItem[] {
    const q = this.search.trim().toLowerCase();
    if (!q) return this.sites;
    return this.sites.filter((x) => (`${x.name} ${x.addressLine1} ${x.city ?? ''}`).toLowerCase().includes(q));
  }

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading = true;
    this.error = '';
    this.api.getSites().subscribe({
      next: (res) => { this.sites = res; this.loading = false; },
      error: () => { this.error = 'Failed to load sites.'; this.loading = false; }
    });
  }

  addSite(): void { this.router.navigateByUrl('/account/location/add'); }

  editSite(site: SiteItem): void { this.router.navigateByUrl(`/account/location/${site.siteId}/edit`); }

  async deleteSite(site: SiteItem): Promise<void> {
    const ok = await this.confirm.confirm({ title: 'Delete Site', message: `Delete site "${site.name}"?`, confirmText: 'Delete', cancelText: 'Cancel', destructive: true });
    if (!ok) return;
    this.api.deleteSite(site.siteId).subscribe({
      next: () => {
        this.sites = this.sites.filter((x) => x.siteId !== site.siteId);
      }
    });
  }
}
