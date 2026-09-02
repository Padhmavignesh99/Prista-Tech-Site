import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CmsPage } from '../core/models';
import { CmsBlockRendererComponent } from '../shared/cms-block-renderer.component';

@Component({ selector: 'app-cms-custom-page', imports: [CmsBlockRendererComponent], template: `<main class="custom-shell">@if(page()?.revision;as revision){<app-cms-block-renderer [blocks]="revision.blocks" region="main"/>}@else{<section><h1>Content unavailable</h1><p>This page does not exist or has not been published.</p></section>}</main>`, styles: `:host{display:block;background:#f3f7f9;min-height:70vh}.custom-shell{padding:clamp(18px,4vw,58px) clamp(12px,4vw,62px) 70px}.custom-shell>section{min-height:55vh;display:grid;place-content:center;text-align:center;color:#657984}` })
export class CmsCustomPageComponent {
  private readonly api = inject(ApiService); private readonly route = inject(ActivatedRoute); private readonly destroyRef = inject(DestroyRef);
  readonly page = signal<CmsPage | null>(null);
  constructor() { this.route.url.pipe(switchMap(() => this.api.getCmsPageByPath('/pages/' + (this.route.snapshot.paramMap.get('slug') || '')).pipe(catchError(() => of(null)))), takeUntilDestroyed(this.destroyRef)).subscribe((page) => this.page.set(page)); }
}
