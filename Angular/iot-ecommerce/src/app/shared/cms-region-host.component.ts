import { Component, DestroyRef, Input, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { catchError, filter, map, of, startWith, switchMap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CmsBlock, CmsBlockRegion } from '../core/models';
import { cmsRouteKey } from '../core/cms-route-key';
import { CmsBlockRendererComponent } from './cms-block-renderer.component';

@Component({ selector: 'app-cms-region-host', imports: [CmsBlockRendererComponent], template: `<app-cms-block-renderer [blocks]="blocks()" [region]="region" />` })
export class CmsRegionHostComponent {
  private readonly api = inject(ApiService); private readonly router = inject(Router); private readonly destroyRef = inject(DestroyRef);
  @Input({ required: true }) region: CmsBlockRegion = 'before-main';
  readonly blocks = signal<CmsBlock[]>([]);
  constructor() {
    this.router.events.pipe(filter((x): x is NavigationEnd => x instanceof NavigationEnd), map((x) => x.urlAfterRedirects), startWith(this.router.url), map(cmsRouteKey), switchMap((key) => key ? this.api.getCmsPageByKey(key).pipe(catchError(() => of(null))) : of(null)), takeUntilDestroyed(this.destroyRef)).subscribe((page) => this.blocks.set(page?.revision?.blocks ?? []));
  }
}
