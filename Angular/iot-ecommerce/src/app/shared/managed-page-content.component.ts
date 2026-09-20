import { Component, OnChanges, OnDestroy, inject, input, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { PageContentDocument } from '../core/page-content.models';
import { PageContentService } from '../core/page-content.service';
import { PageContentDocumentComponent } from './page-content-document.component';

@Component({
  selector: 'app-managed-page-content', standalone: true, imports: [PageContentDocumentComponent],
  template: `
    @if (loading()) { <p class="state" role="status">Loading content…</p> }
    @else if (error()) { <div class="state" role="alert"><p>Page content could not be loaded.</p><button type="button" (click)="load()">Retry</button></div> }
    @else if (document(); as content) { <app-page-content-document [document]="content" /> }
    @else { <ng-content /> }
  `,
  styles: [':host{display:block;min-width:0}.state{padding:40px;text-align:center}button{min-height:44px;padding:10px 20px}']
})
export class ManagedPageContentComponent implements OnChanges, OnDestroy {
  private readonly service = inject(PageContentService);
  readonly path = input.required<string>();
  readonly document = signal<PageContentDocument | null>(null);
  readonly loading = signal(false);
  readonly error = signal(false);
  private subscription?: Subscription;
  ngOnChanges(): void { this.load(); }
  load(): void {
    this.subscription?.unsubscribe(); this.document.set(null); this.error.set(false);
    const path = this.path();
    if (!path || /^\/(solutions|support|technologies)$/.test(path)) { this.loading.set(false); return; }
    this.loading.set(true);
    this.subscription = this.service.published(path).subscribe({
      next: content => { this.document.set(content); this.loading.set(false); },
      error: error => { this.error.set(error.status !== 404); this.loading.set(false); }
    });
  }
  ngOnDestroy(): void { this.subscription?.unsubscribe(); }
}
