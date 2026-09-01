import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SiteContentEntry, SiteContentPage, SiteContentSectionKey, SiteContentTrack } from '../core/models';

@Component({
  selector: 'app-site-content-page',
  imports: [RouterLink],
  templateUrl: './site-content.page.html',
  styleUrl: './site-content.page.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SiteContentPageComponent {
  private readonly api = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly sectionKey = (this.route.snapshot.data['section'] || 'solutions') as SiteContentSectionKey;
  readonly page = signal<SiteContentPage | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly selectedTrack = signal<SiteContentTrack | null>(null);
  readonly pickerOpen = signal(true);
  readonly activeEntry = computed<SiteContentEntry | null>(() => {
    const track = this.selectedTrack();
    return track ? this.page()?.entries.find((entry) => entry.track === track) ?? null : null;
  });
  readonly pageTitle = computed(() => this.page()?.topic?.title || this.page()?.section.displayName || this.sectionKey);

  constructor() {
    this.route.queryParamMap.pipe(
      map((params) => ({
        topic: params.get('topic')?.trim() || undefined,
        track: this.validTrack(params.get('track')),
        refresh: params.get('refresh')
      })),
      distinctUntilChanged((a, b) => a.topic === b.topic && a.track === b.track && a.refresh === b.refresh),
      tap(({ track }) => {
        this.loading.set(true); this.error.set(''); this.page.set(null);
        this.selectedTrack.set(track); this.pickerOpen.set(track === null);
      }),
      switchMap(({ topic }) => this.api.getSiteContentPage(this.sectionKey, topic).pipe(
        catchError((error) => {
          this.error.set(error?.status === 404 ? 'This topic is no longer available.' : 'We could not load this content. Please try again.');
          return of(null);
        })
      )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((page) => {
      this.page.set(page);
      this.loading.set(false);
    });
  }

  selectTrack(track: SiteContentTrack): void {
    this.selectedTrack.set(track);
    this.pickerOpen.set(false);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { track }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  showPicker(): void { this.pickerOpen.set(true); }

  retry(): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: { refresh: Date.now() }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  imageSrc(entry: SiteContentEntry): string {
    if (!entry.heroImageBase64) return '';
    if (entry.heroImageBase64.startsWith('data:')) return entry.heroImageBase64;
    return `data:${entry.heroImageContentType || 'image/png'};base64,${entry.heroImageBase64}`;
  }

  private validTrack(value: string | null): SiteContentTrack | null {
    return value === 'hardware' || value === 'software' ? value : null;
  }
}
