import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, combineLatest, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { CmsPage } from '../core/models';
import { CmsBlockRendererComponent } from '../shared/cms-block-renderer.component';

@Component({ selector: 'app-site-content-page', imports: [CmsBlockRendererComponent], templateUrl: './site-content.page.html', styleUrl: './site-content.page.css', changeDetection: ChangeDetectionStrategy.OnPush })
export class SiteContentPageComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly page = signal<CmsPage | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  constructor() {
    combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(
      map(([params, query]) => ({ section: String(this.route.snapshot.data['section'] || 'solutions'), slug: params.get('slug')?.trim() || '', legacyTopic: query.get('topic')?.trim() || '', refresh: query.get('refresh') })),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      tap(({ section, legacyTopic }) => {
        if (legacyTopic) void this.router.navigateByUrl(`/${section}/${this.slug(legacyTopic)}`, { replaceUrl: true });
        this.loading.set(true); this.error.set('');
      }),
      switchMap(({ section, slug, legacyTopic }) => legacyTopic ? of(null) : this.api.getCmsPageByKey(`content:${section}${slug ? ':' + this.slug(slug) : ''}`).pipe(
        catchError(() => slug ? this.api.getCmsPageByPath(`/${section}/${this.slug(slug)}`).pipe(catchError(() => { this.error.set('This page is unavailable or has not been published.'); return of(null); })) : of(null))
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((page) => { if (page) this.page.set(page); this.loading.set(false); });
  }

  retry(): void { void this.router.navigate([], { relativeTo: this.route, queryParams: { refresh: Date.now() }, queryParamsHandling: 'merge', replaceUrl: true }); }
  private slug(value: string): string { return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
}
